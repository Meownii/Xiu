"use strict";

const endpoint = window.XIU_CONTENT.doodle.endpoint.trim().replace(/\/+$/, "");
const get = (id) => document.getElementById(id);
const form = get("moderation-form");
const password = get("token");
const panel = get("moderation-panel");
const status = get("moderation-status");
const entries = get("moderation-entries");
const view = get("moderation-view");
const kind = get("moderation-kind");
const more = get("moderation-more");
const toggle = get("toggle-submissions");
const previews = new Set();
let token = "";
let cursor;
let accepting;
let busy = false;

async function api(path, method = "GET", body) {
  const response = await fetch(endpoint + "/admin/" + path, {
    method, headers: { Authorization: "Bearer " + token }, body,
    signal: AbortSignal.timeout?.(15000)
  });
  if (!response.ok) {
    const data = await response.json().catch(() => null);
    throw new Error(data?.error || "The moderation service is unavailable.");
  }
  return response;
}

function clearEntries() {
  entries.replaceChildren();
  previews.forEach(url => URL.revokeObjectURL(url));
  previews.clear();
}

function button(label, action) {
  const control = document.createElement("button");
  control.type = "button";
  control.className = "metal";
  control.textContent = label;
  control.addEventListener("click", action);
  return control;
}

function addEntry(entry) {
  const card = document.createElement("li");
  const collection = kind.value === "message" ? "messages" : "doodles";
  const byline = document.createElement("small");
  byline.textContent = "Anonymous · " + new Date(entry.date).toLocaleString();
  if (entry.hasImage) {
    const image = document.createElement("img");
    image.alt = "Submitted drawing";
    card.append(image);
    api("image/" + entry.id).then(response => response.blob()).then(blob => {
      if (!card.isConnected) return;
      image.src = URL.createObjectURL(blob);
      previews.add(image.src);
    }).catch(() => { image.alt = "Could not load this drawing."; });
  }
  card.append(byline);
  if (entry.message) {
    const message = document.createElement("p");
    message.textContent = entry.message;
    card.append(message);
  }
  const actions = document.createElement("div");
  actions.className = "doodle-actions";
  if (view.value === "pending") {
    actions.append(button("Approve", () => run(async () => {
      await api(collection + "/" + entry.id, "PATCH");
      await refresh();
    })));
  }
  actions.append(button("Delete", () => {
    if (!busy && confirm("Permanently delete this submission?")) run(async () => {
      await api(collection + "/" + entry.id, "DELETE");
      await refresh();
    });
  }));
  card.append(actions);
  entries.append(card);
}

async function refresh(append = false) {
  const query = new URLSearchParams({ view: view.value, kind: kind.value });
  if (append) query.set("before", cursor);
  const response = await api("gallery?" + query);
  const data = await response.json();
  if (!append) clearEntries();
  for (const entry of data.entries) addEntry(entry);
  cursor = data.next;
  more.hidden = !cursor;
  accepting = data.accepting;
  toggle.textContent = accepting ? "Pause submissions" : "Enable submissions";
  status.textContent = entries.children.length ? "" : "No submissions in this list.";
}

async function run(action) {
  if (busy) return;
  busy = true;
  form.querySelector("button").disabled = view.disabled = kind.disabled = toggle.disabled = more.disabled = get("sign-out").disabled = true;
  status.textContent = "Working…";
  try {
    await action();
  } catch (error) {
    status.textContent = error.message || "Moderation is unavailable.";
  } finally {
    form.querySelector("button").disabled = view.disabled = kind.disabled = toggle.disabled = more.disabled = get("sign-out").disabled = false;
    busy = false;
  }
}

form.addEventListener("submit", (event) => {
  event.preventDefault();
  if (!endpoint || busy) return;
  token = password.value.trim();
  password.value = "";
  run(async () => {
    try {
      await refresh();
    } catch (error) {
      token = "";
      throw error;
    }
    form.hidden = true;
    panel.hidden = false;
    toggle.focus();
  });
});
for (const filter of [view, kind]) {
  filter.addEventListener("change", () => {
    clearEntries();
    more.hidden = true;
    run(() => refresh());
  });
}
more.addEventListener("click", () => run(() => refresh(true)));
toggle.addEventListener("click", () => run(async () => {
  await api("settings", "PATCH", JSON.stringify({ accepting: !accepting }));
  await refresh();
}));
get("sign-out").addEventListener("click", () => {
  token = "";
  clearEntries();
  panel.hidden = true;
  form.hidden = false;
  status.textContent = "";
  password.focus();
});
if (!endpoint) {
  form.hidden = true;
  status.textContent = "Set doodle.endpoint in content.js to connect the moderation service.";
}
