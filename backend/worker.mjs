const maximumImageBytes = 512 * 1024;
const maximumBodyBytes = maximumImageBytes + 16 * 1024;
const pageSize = 24;
const imageSignature = [137, 80, 78, 71, 13, 10, 26, 10];
const encoder = new TextEncoder();

function json(value, status = 200) {
  return Response.json(value, { status });
}

function error(message, status) {
  return json({ error: message }, status);
}

async function hasAdminAccess(request, token) {
  const header = request.headers.get("Authorization") || "";
  if (!token || !header.startsWith("Bearer ") || header.length > 512) return false;
  const [provided, expected] = await Promise.all(
    [header.slice(7), token].map(value => crypto.subtle.digest("SHA-256", encoder.encode(value)))
  );
  const actual = new Uint8Array(provided);
  let difference = 0;
  for (const [index, byte] of new Uint8Array(expected).entries()) difference |= byte ^ actual[index];
  return difference === 0;
}

async function boundedBody(request) {
  if (!request.body || Number(request.headers.get("Content-Length")) > maximumBodyBytes) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > maximumBodyBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  return new Blob(chunks);
}

function validPng(buffer) {
  const bytes = new Uint8Array(buffer);
  if (bytes.length < 45 || !imageSignature.every((byte, index) => byte === bytes[index])) return false;
  const data = new DataView(buffer);
  const width = data.getUint32(16);
  const height = data.getUint32(20);
  return data.getUint32(8) === 13 && data.getUint32(12) === 0x49484452
    && width > 0 && width <= 960 && height > 0 && height <= 600;
}

async function useSubmissionAllowance(request, db, secret) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const window = Math.floor(Date.now() / 600000);
  // Store a rotating fingerprint rather than a visitor's raw IP address.
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const fingerprint = await crypto.subtle.sign("HMAC", key, encoder.encode(window + ":" + ip));
  const client = Array.from(new Uint8Array(fingerprint), byte => byte.toString(16).padStart(2, "0")).join("");
  await db.prepare("DELETE FROM submission_limits WHERE window < ?").bind(window - 1).run();
  const result = await db.prepare(
    `INSERT INTO submission_limits (client, window, count) VALUES (?, ?, 1)
     ON CONFLICT (client, window) DO UPDATE SET count = count + 1 WHERE count < 3
     RETURNING count`
  ).bind(client, window).first();
  return Boolean(result);
}

async function submit(request, env) {
  const db = env.DB;
  if (!env.ADMIN_TOKEN) return error("Submissions are currently paused.", 503);
  if (!(await db.prepare("SELECT accepting FROM settings WHERE id = 1").first()).accepting) {
    return error("Submissions are currently paused.", 503);
  }
  if (!(await useSubmissionAllowance(request, db, env.ADMIN_TOKEN))) {
    return error("Too many submissions. Please try again in a few minutes.", 429);
  }
  const body = await boundedBody(request);
  if (!body) return error("The submission is too large.", 413);
  const data = await new Response(body, { headers: request.headers }).formData().catch(() => null);
  if (!data || data.get("_gotcha") !== "") return error("The submission could not be accepted.", 400);
  const rawMessage = data.get("message");
  const message = typeof rawMessage === "string" ? rawMessage.trim() : "";
  if (message.length > 1000) return error("Messages can contain up to 1,000 characters.", 400);
  const attachment = data.get("attachment");
  let png = null;
  if (attachment !== null) {
    if (!(attachment instanceof File) || attachment.type !== "image/png") return error("Please send a PNG drawing.", 400);
    if (attachment.size > maximumImageBytes) return error("The drawing must be 512 KB or smaller.", 413);
    png = await attachment.arrayBuffer();
    if (!validPng(png)) return error("The drawing is not a supported PNG.", 400);
  }
  if (!message && !png) return error("Add a drawing or a message before sending.", 400);

  const result = await db.prepare(
    `INSERT INTO doodles (id, message, png, created_at)
     SELECT ?, ?, ?, ? WHERE (SELECT accepting FROM settings WHERE id = 1) = 1
     AND (SELECT COUNT(*) FROM doodles WHERE approved = 0) < 400 RETURNING id`
  ).bind(crypto.randomUUID(), message, png, new Date().toISOString()).first();
  if (!result) return error("The review queue is currently closed or full. Please try again later.", 503);
  return json({ ok: true, id: result.id }, 201);
}

async function list(db, url, admin) {
  const cursor = Number(url.searchParams.get("before") || Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(cursor) || cursor < 1) return error("Invalid page cursor.", 400);
  const approved = admin && url.searchParams.get("view") !== "approved" ? 0 : 1;
  const { results } = await db.prepare(
    `SELECT sequence, id, message, png IS NOT NULL AS hasImage, created_at AS date
     FROM doodles WHERE approved = ? AND sequence < ? ORDER BY sequence DESC LIMIT ?`
  ).bind(approved, cursor, pageSize + 1).all();
  const next = results.length > pageSize ? results[pageSize - 1].sequence : null;
  const entries = results.slice(0, pageSize).map(({ sequence, ...entry }) => entry);
  const settings = await db.prepare("SELECT accepting FROM settings WHERE id = 1").first();
  return json({ entries, next, accepting: Boolean(settings.accepting) });
}

async function image(db, id, admin) {
  const entry = await db.prepare(
    "SELECT png FROM doodles WHERE id = ? AND (approved = 1 OR ? = 1)"
  ).bind(id, Number(admin)).first();
  if (!entry?.png) return error("Drawing not found.", 404);
  return new Response(new Uint8Array(entry.png), { headers: { "Content-Type": "image/png" } });
}

async function route(request, env, url) {
  const { pathname } = url;
  const method = request.method;
  const db = env.DB;
  const admin = pathname.startsWith("/admin/");
  if (admin && !(await hasAdminAccess(request, env.ADMIN_TOKEN))) return error("Incorrect moderation token.", 401);

  if (method === "GET" && pathname === "/gallery") return list(db, url, false);
  if (method === "GET" && pathname === "/admin/gallery") return list(db, url, true);
  if (method === "POST" && pathname === "/submissions") return submit(request, env);
  if (method === "PATCH" && pathname === "/admin/settings") {
    const body = await boundedBody(request);
    const settings = body && await new Response(body).json().catch(() => null);
    if (typeof settings?.accepting !== "boolean") return error("Choose whether to accept submissions.", 400);
    await db.prepare("UPDATE settings SET accepting = ? WHERE id = 1").bind(Number(settings.accepting)).run();
    return json({ ok: true });
  }

  const imageRoute = /^\/(?:admin\/)?image\/([a-f0-9-]{36})$/.exec(pathname);
  if (method === "GET" && imageRoute) return image(db, imageRoute[1], admin);
  const moderation = /^\/admin\/submissions\/([a-f0-9-]{36})$/.exec(pathname);
  if (moderation && ["PATCH", "DELETE"].includes(method)) {
    const sql = method === "DELETE"
      ? "DELETE FROM doodles WHERE id = ? RETURNING id"
      : "UPDATE doodles SET approved = 1 WHERE id = ? RETURNING id";
    const entry = await db.prepare(sql).bind(moderation[1]).first();
    return entry ? json({ ok: true }) : error("Submission not found.", 404);
  }
  return error("Page not found.", 404);
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    const origin = request.headers.get("Origin");
    const headers = {
      "Access-Control-Allow-Methods": "GET, POST, PATCH, DELETE, OPTIONS",
      "Access-Control-Allow-Headers": "Authorization, Content-Type",
      "Cache-Control": "no-store",
      "X-Content-Type-Options": "nosniff",
      "Vary": "Origin"
    };
    if (origin === env.SITE_ORIGIN) headers["Access-Control-Allow-Origin"] = origin;
    let response;
    try {
      if ((origin && origin !== env.SITE_ORIGIN)
          || (request.method !== "GET" && origin !== env.SITE_ORIGIN)) {
        response = error("This site is not allowed to use the doodle service.", 403);
      } else if (request.method === "OPTIONS") {
        response = new Response(null, { status: 204 });
      } else {
        response = await route(request, env, url);
      }
    } catch {
      response = error("The doodle service is temporarily unavailable.", 500);
    }
    for (const [key, value] of Object.entries(headers)) response.headers.set(key, value);
    return response;
  }
};
