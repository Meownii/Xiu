"use strict";

const service = doodleService;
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
let token = "";
let cursor;
let accepting;
let busy = false;

function api(action, fields = {}) {
  return service.request(action, { ...fields, token });
}

function clearEntries() {
  entries.replaceChildren();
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
  const postKind = kind.value;
  const byline = document.createElement("small");
  byline.textContent = "Anonymous · " + new Date(entry.date).toLocaleString();
  if (entry.hasImage) {
    const image = document.createElement("img");
    image.alt = "Submitted drawing";
    card.append(image);
    service.loadImage(image, entry.id);
  }
  card.append(byline);
  if (entry.message) {
    const message = document.createElement("p");
    message.textContent = entry.message;
    card.append(message);
  }
  const actions = document.createElement("div");
  actions.className = "doodle-actions";
  if (entry.reportCount) {
    const reports = document.createElement("small");
    reports.textContent = entry.reportCount + (entry.reportCount === 1 ? " report" : " reports");
    card.append(reports);
  }
  function remove(block = false) {
    if (busy || !confirm(block
      ? "Delete this drawing and block identical uploads?"
      : "Permanently delete this post?")) return;
    return run(async () => {
      await api("remove", { kind: postKind, id: entry.id, block });
      await refresh();
    });
  }
  actions.append(button("Delete", () => remove()));
  if (entry.hasImage) actions.append(button("Delete and block copy", () => remove(true)));
  card.append(actions);
  entries.append(card);
}

async function refresh(append = false) {
  const data = await api("adminList", {
    reported: view.value === "reported", kind: kind.value, before: append ? cursor : null
  });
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
  if (!service.connected || busy) return;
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
  await api("settings", { accepting: !accepting });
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
if (!service.connected) {
  form.hidden = true;
  status.textContent = "Set doodle.endpoint in content.js to connect the moderation service.";
}
