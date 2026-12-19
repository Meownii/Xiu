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

async function boundedBody(request, limit = maximumBodyBytes) {
  if (!request.body || Number(request.headers.get("Content-Length")) > limit) return null;
  const reader = request.body.getReader();
  const chunks = [];
  let length = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    length += value.byteLength;
    if (length > limit) {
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
  if (data.getUint32(8) !== 13 || data.getUint32(12) !== 0x49484452
      || !width || width > 960 || !height || height > 600) return false;
  let hasImageData = false;
  for (let offset = 33; offset + 12 <= bytes.length;) {
    const size = data.getUint32(offset);
    const type = data.getUint32(offset + 4);
    const next = offset + 12 + size;
    if (next > bytes.length) return false;
    if (type === 0x49444154 && size) hasImageData = true;
    if (type === 0x49454e44) return !size && hasImageData && next === bytes.length;
    offset = next;
  }
  return false;
}

async function drawingFingerprint(value) {
  const digest = await crypto.subtle.digest("SHA-256", value);
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function fingerprint(request, secret, scope) {
  const ip = request.headers.get("CF-Connecting-IP") || "unknown";
  const key = await crypto.subtle.importKey("raw", encoder.encode(secret), { name: "HMAC", hash: "SHA-256" }, false, ["sign"]);
  const code = await crypto.subtle.sign("HMAC", key, encoder.encode(scope + ":" + ip));
  return Array.from(new Uint8Array(code), byte => byte.toString(16).padStart(2, "0")).join("");
}

async function useAllowance(request, db, secret, action, limit) {
  const window = Math.floor(Date.now() / 600000);
  const client = await fingerprint(request, secret, action + ":" + window);
  await db.prepare("DELETE FROM submission_limits WHERE window < ?").bind(window - 1).run();
  const result = await db.prepare(
    `INSERT INTO submission_limits (client, window, count) VALUES (?, ?, 1)
     ON CONFLICT (client, window) DO UPDATE SET count = count + 1 WHERE count < ?
     RETURNING count`
  ).bind(client, window, limit).first();
  return Boolean(result);
}

function normalizedText(value) {
  return value.normalize("NFKD").toLowerCase().replace(/[\p{M}\p{Cf}]/gu, "")
    .replace(/[^\p{L}\p{N}]+/gu, " ").trim();
}

// A small, deliberately conservative filter for common abuse and unsolicited links.
function blockedMessage(value, extra = "") {
  if (/(?:https?:\s*\/\/|www\.|discord\.gg\/)/i.test(value.normalize("NFKC").replace(/\p{Cf}/gu, ""))) return true;
  const text = " " + normalizedText(value) + " ";
  return ["kill yourself", "go die", "kys", "vai se matar", "se mata", "morre sua",
    "nigger", "faggot", "retard", "tranny", ...extra.split(",")]
    .map(normalizedText).filter(Boolean).some(term => text.includes(" " + term + " "));
}

async function submit(request, env, kind) {
  const db = env.DB;
  const secret = env.RATE_LIMIT_KEY || env.ADMIN_TOKEN;
  if (!secret) return error("Submissions are currently paused.", 503);
  if (!(await db.prepare("SELECT accepting FROM settings WHERE id = 1").first()).accepting) {
    return error("Submissions are currently paused.", 503);
  }
  if (!(await useAllowance(request, db, secret, "post", 3))) {
    return error("Too many submissions. Please try again in a few minutes.", 429);
  }
  const body = await boundedBody(request);
  if (!body) return error("The submission is too large.", 413);
  const data = await new Response(body, { headers: request.headers }).formData().catch(() => null);
  if (!data || data.get("_gotcha") !== "") return error("The submission could not be accepted.", 400);
  const isDoodle = kind === "doodle";
  if (data.has(isDoodle ? "message" : "attachment")) return error("Send only one submission type at a time.", 400);
  let value;
  let drawingDigest;
  if (isDoodle) {
    const attachment = data.get("attachment");
    if (!(attachment instanceof File) || attachment.type !== "image/png") return error("Please send a PNG drawing.", 400);
    if (attachment.size > maximumImageBytes) return error("The drawing must be 512 KB or smaller.", 413);
    value = await attachment.arrayBuffer();
    if (!validPng(value)) return error("The drawing is not a supported PNG.", 400);
    drawingDigest = await drawingFingerprint(value);
    const blocked = await db.prepare("SELECT fingerprint FROM blocked_drawings WHERE fingerprint = ?")
      .bind(drawingDigest).first();
    if (blocked) return error("This drawing was removed and cannot be posted again.", 422);
  } else {
    const raw = data.get("message");
    value = typeof raw === "string" ? raw.trim() : "";
    if (!value || value.length > 1000) return error("Messages can contain 1 to 1,000 characters.", 400);
    if (blockedMessage(value, env.BLOCKED_TERMS)) {
      return error("Please remove abusive language and links before posting.", 422);
    }
  }

  const table = isDoodle ? "doodles" : "messages";
  const field = isDoodle ? "png" : "message";
  const date = new Date().toISOString();
  const blocker = isDoodle ? "AND NOT EXISTS (SELECT 1 FROM blocked_drawings WHERE fingerprint = ?)" : "";
  const values = [crypto.randomUUID(), value, date];
  if (isDoodle) values.push(drawingDigest);
  const result = await db.prepare(
    `INSERT INTO ${table} (id, ${field}, created_at, approved)
     SELECT ?, ?, ?, 1 WHERE (SELECT accepting FROM settings WHERE id = 1) = 1 ${blocker} RETURNING id`
  ).bind(...values).first();
  if (!result) return error("Submissions are currently paused.", 503);
  const entry = { id: result.id, date };
  if (!isDoodle) entry.message = value;
  return json({ ok: true, entry }, 201);
}

async function list(db, url, admin, ready) {
  const cursor = Number(url.searchParams.get("before") || Number.MAX_SAFE_INTEGER);
  if (!Number.isSafeInteger(cursor) || cursor < 1) return error("Invalid page cursor.", 400);
  const isMessage = url.searchParams.get("kind") === "message";
  const table = isMessage ? "messages" : "doodles";
  const details = isMessage ? "message, 0 AS hasImage" : "1 AS hasImage";
  const kind = isMessage ? "message" : "doodle";
  const reports = admin ? `, (SELECT COUNT(*) FROM wall_reports
      WHERE kind = '${kind}' AND post_id = ${table}.id) AS reportCount` : "";
  const reported = admin && url.searchParams.get("reported") === "1"
    ? `AND EXISTS (SELECT 1 FROM wall_reports WHERE kind = '${kind}' AND post_id = ${table}.id)` : "";
  const { results } = await db.prepare(
    `SELECT sequence, id, ${details}, created_at AS date ${reports}
     FROM ${table} WHERE approved = 1 AND sequence < ? ${reported} ORDER BY sequence DESC LIMIT ?`
  ).bind(cursor, pageSize + 1).all();
  const next = results.length > pageSize ? results[pageSize - 1].sequence : null;
  const entries = results.slice(0, pageSize).map(({ sequence, ...entry }) => entry);
  const settings = await db.prepare("SELECT accepting FROM settings WHERE id = 1").first();
  return json({ entries, next, accepting: ready && Boolean(settings.accepting) });
}

async function image(db, id) {
  const entry = await db.prepare(
    "SELECT png FROM doodles WHERE id = ? AND approved = 1"
  ).bind(id).first();
  if (!entry?.png) return error("Drawing not found.", 404);
  return new Response(new Uint8Array(entry.png), { headers: { "Content-Type": "image/png" } });
}

async function report(request, env, kind, id) {
  const secret = env.RATE_LIMIT_KEY || env.ADMIN_TOKEN;
  if (!secret) return error("Reports are currently unavailable.", 503);
  if (!(await useAllowance(request, env.DB, secret, "report", 5))) {
    return error("Too many reports. Please try again in a few minutes.", 429);
  }
  const body = await boundedBody(request, 1024);
  const data = body && await new Response(body).json().catch(() => null);
  if (!["inappropriate", "harassment", "spam", "other"].includes(data?.reason)) {
    return error("Choose a report reason.", 400);
  }
  const table = kind === "message" ? "messages" : "doodles";
  const reporter = await fingerprint(request, secret, "report:" + kind + ":" + id);
  await env.DB.prepare(
    `INSERT OR IGNORE INTO wall_reports (kind, post_id, reporter, reason)
     SELECT ?, ?, ?, ? WHERE EXISTS (SELECT 1 FROM ${table} WHERE id = ? AND approved = 1)`
  ).bind(kind, id, reporter, data.reason, id).run();
  const exists = await env.DB.prepare(
    `SELECT id FROM ${table} WHERE id = ? AND approved = 1`
  ).bind(id).first();
  return exists ? json({ ok: true }, 201) : error("Post not found.", 404);
}

async function route(request, env, url) {
  const { pathname } = url;
  const method = request.method;
  const db = env.DB;
  const admin = pathname.startsWith("/admin/");
  if (admin && !(await hasAdminAccess(request, env.ADMIN_TOKEN))) return error("Incorrect moderation token.", 401);

  const ready = Boolean(env.RATE_LIMIT_KEY || env.ADMIN_TOKEN);
  if (method === "GET" && pathname === "/gallery") return list(db, url, false, ready);
  if (method === "GET" && pathname === "/admin/gallery") return list(db, url, true, ready);
  if (method === "POST" && pathname === "/doodles") return submit(request, env, "doodle");
  if (method === "POST" && pathname === "/messages") return submit(request, env, "message");
  if (method === "PATCH" && pathname === "/admin/settings") {
    const body = await boundedBody(request);
    const settings = body && await new Response(body).json().catch(() => null);
    if (typeof settings?.accepting !== "boolean") return error("Choose whether to accept submissions.", 400);
    await db.prepare("UPDATE settings SET accepting = ? WHERE id = 1").bind(Number(settings.accepting)).run();
    return json({ ok: true });
  }

  const imageRoute = /^\/(?:admin\/)?image\/([a-f0-9-]{36})$/.exec(pathname);
  if (method === "GET" && imageRoute) return image(db, imageRoute[1]);
  const reportRoute = /^\/reports\/(doodle|message)\/([a-f0-9-]{36})$/.exec(pathname);
  if (method === "POST" && reportRoute) return report(request, env, reportRoute[1], reportRoute[2]);

  const removal = /^\/admin\/(doodles|messages)\/([a-f0-9-]{36})$/.exec(pathname);
  if (method === "DELETE" && removal) {
    const [, table, id] = removal;
    const kind = table === "messages" ? "message" : "doodle";
    const statements = [
      db.prepare(`DELETE FROM ${table} WHERE id = ? AND approved = 1`).bind(id),
      db.prepare("DELETE FROM wall_reports WHERE kind = ? AND post_id = ?").bind(kind, id)
    ];
    if (kind === "doodle" && url.searchParams.get("block") === "1") {
      const row = await db.prepare("SELECT png FROM doodles WHERE id = ? AND approved = 1").bind(id).first();
      if (row?.png) {
        const digest = await drawingFingerprint(new Uint8Array(row.png));
        statements.push(db.prepare("INSERT OR IGNORE INTO blocked_drawings VALUES (?)").bind(digest));
      }
    }
    const [post] = await db.batch(statements);
    return post.meta.changes ? json({ ok: true }) : error("Post not found.", 404);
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
