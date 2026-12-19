(() => {
  "use strict";

  const get = (name) => document.getElementById("doodle-" + name);
  const config = window.XIU_CONTENT.doodle;
  const canvas = get("canvas");
  const context = canvas.getContext("2d", { willReadFrequently: true });
  const { width, height } = canvas;
  const brush = get("brush");
  const eraser = get("eraser");
  const colour = get("colour");
  const size = get("size");
  const opacity = get("opacity");
  const undo = get("undo");
  const redo = get("redo");
  const clear = get("clear");
  const save = get("save");
  const drawForm = get("draw-form");
  const noteForm = get("note-form");
  const send = get("send");
  const message = get("message");
  const sendNote = get("send-note");
  const noteStatus = get("note-status");
  const status = get("status");
  const endpoint = config.endpoint.trim().replace(/\/+$/, "");
  const room = document.getElementById("doodle");
  const dateFormat = new Intl.DateTimeFormat(document.documentElement.lang, { dateStyle: "medium" });
  let accepting = false;
  const historyLimit = 16;
  const past = [];
  const future = [];
  let current = { pixels: context.getImageData(0, 0, width, height), marked: false };
  let tool = "brush";
  let activeStroke;
  const sending = new Set();
  let sentDrawing;
  let renderFrame;

  function syncControls() {
    undo.disabled = !past.length;
    redo.disabled = !future.length;
    clear.disabled = save.disabled = !current.marked;
    send.disabled = !accepting || sending.has("doodle") || !current.marked || current === sentDrawing;
    sendNote.disabled = !accepting || sending.has("message") || !message.value.trim();
    get("count").value = message.value.length + " / " + message.maxLength;
  }

  const tabs = [get("tab-draw"), get("tab-note")];
  function chooseTab(tab) {
    for (const option of tabs) {
      const selected = option === tab;
      option.setAttribute("aria-selected", String(selected));
      option.tabIndex = selected ? 0 : -1;
      document.getElementById(option.getAttribute("aria-controls")).hidden = !selected;
    }
  }
  tabs.forEach((tab, index) => {
    tab.addEventListener("click", () => chooseTab(tab));
    tab.addEventListener("keydown", event => {
      const keys = { ArrowLeft: 1 - index, ArrowRight: 1 - index, Home: 0, End: 1 };
      const next = tabs[keys[event.key]];
      if (!next) return;
      event.preventDefault();
      chooseTab(next);
      next.focus();
    });
  });

  function selectTool(next) {
    tool = next;
    brush.setAttribute("aria-pressed", String(next === "brush"));
    eraser.setAttribute("aria-pressed", String(next === "eraser"));
    canvas.dataset.tool = next;
  }

  const wheel = get("wheel");
  const saturation = get("saturation");
  const lightness = get("lightness");
  const colourPanel = get("colour-panel");
  const picker = get("picker");
  const palette = get("palette");
  const recent = get("recent");
  let hex = "#181818";
  let hue = 0;
  const used = [];
  let wheelPointer;

  function syncColour(value, updateInput = true) {
    hex = value.toLowerCase();
    if (updateInput) colour.value = hex.toUpperCase();
    colour.setAttribute("aria-invalid", "false");
    get("swatch").style.backgroundColor = hex;
    wheel.setAttribute("aria-valuenow", String(hue));
    const angle = hue * Math.PI / 180;
    wheel.style.setProperty("--wheel-x", (50 + 43 * Math.cos(angle)) + "%");
    wheel.style.setProperty("--wheel-y", (50 + 43 * Math.sin(angle)) + "%");
    selectTool("brush");
    for (const swatch of [...palette.children, ...recent.children]) {
      swatch.setAttribute("aria-pressed", String(swatch.dataset.colour === hex));
    }
  }

  function setHex(value, updateInput = true) {
    const parts = value.replace(/^#/, "").match(/../g);
    const [r, g, b] = parts.map(pair => parseInt(pair, 16) / 255);
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    const delta = max - min;
    const light = (max + min) / 2;
    if (delta) {
      const sector = max === r ? (g - b) / delta : max === g ? (b - r) / delta + 2 : (r - g) / delta + 4;
      hue = (Math.round(sector * 60) + 360) % 360;
    }
    saturation.value = delta ? Math.round(100 * delta / (1 - Math.abs(2 * light - 1))) : 0;
    lightness.value = Math.round(light * 100);
    syncColour("#" + parts.join(""), updateInput);
  }

  function updateFromWheel() {
    const sat = Number(saturation.value) / 100;
    const light = Number(lightness.value) / 100;
    const spread = sat * Math.min(light, 1 - light);
    const channel = (offset) => {
      const sector = (offset + hue / 30) % 12;
      const value = light - spread * Math.max(-1, Math.min(sector - 3, 9 - sector, 1));
      return Math.round(value * 255).toString(16).padStart(2, "0");
    };
    syncColour("#" + channel(0) + channel(8) + channel(4));
  }

  function swatch(value, prefix) {
    const button = document.createElement("button");
    button.type = "button";
    button.style.backgroundColor = value;
    button.dataset.colour = value;
    button.setAttribute("aria-label", prefix + value);
    button.setAttribute("aria-pressed", String(value === hex));
    button.addEventListener("click", () => setHex(value));
    return button;
  }

  function rememberColour(value) {
    const previous = used.indexOf(value);
    if (previous === 0) return;
    if (previous !== -1) used.splice(previous, 1);
    used.unshift(value);
    used.length = Math.min(used.length, 8);
    recent.replaceChildren(...used.map(value => swatch(value, "Recent colour ")));
  }

  for (const value of config.palette) palette.append(swatch(value, "Colour "));
  setHex(colour.value);
  picker.addEventListener("click", () => {
    colourPanel.hidden = !colourPanel.hidden;
    picker.setAttribute("aria-expanded", String(!colourPanel.hidden));
  });
  function pointHue(event) {
    const box = wheel.getBoundingClientRect();
    const x = event.clientX - box.left - box.width / 2;
    const y = event.clientY - box.top - box.height / 2;
    if (Math.hypot(x, y) < 3) return;
    hue = (Math.round(Math.atan2(y, x) * 180 / Math.PI) + 360) % 360;
    if (Number(saturation.value) === 0) saturation.value = 100;
    if (Number(lightness.value) === 0 || Number(lightness.value) === 100) lightness.value = 50;
    updateFromWheel();
  }
  wheel.addEventListener("pointerdown", event => {
    if (event.button !== 0 || wheelPointer !== undefined) return;
    wheel.focus({ preventScroll: true });
    wheelPointer = event.pointerId;
    wheel.setPointerCapture(wheelPointer);
    pointHue(event);
  });
  wheel.addEventListener("pointermove", event => {
    if (event.pointerId === wheelPointer) pointHue(event);
  });
  wheel.addEventListener("lostpointercapture", () => { wheelPointer = undefined; });
  wheel.addEventListener("keydown", event => {
    const steps = { ArrowRight: 1, ArrowUp: 1, ArrowLeft: -1, ArrowDown: -1, PageUp: 15, PageDown: -15 };
    if (event.key in steps) hue = (hue + steps[event.key] + 360) % 360;
    else if (event.key === "Home" || event.key === "End") hue = event.key === "Home" ? 0 : 359;
    else return;
    event.preventDefault();
    if (Number(saturation.value) === 0) saturation.value = 100;
    if (Number(lightness.value) === 0 || Number(lightness.value) === 100) lightness.value = 50;
    updateFromWheel();
  });
  for (const slider of [saturation, lightness]) slider.addEventListener("input", updateFromWheel);
  colour.addEventListener("input", () => {
    if (/^#?[0-9a-f]{6}$/i.test(colour.value)) setHex(colour.value, false);
    else colour.setAttribute("aria-invalid", "true");
  });
  colour.addEventListener("blur", () => {
    colour.value = hex.toUpperCase();
    colour.setAttribute("aria-invalid", "false");
  });
  brush.addEventListener("click", () => selectTool("brush"));
  eraser.addEventListener("click", () => selectTool("eraser"));
  size.addEventListener("input", () => { get("size-value").value = size.value; });
  opacity.addEventListener("input", () => { get("opacity-value").value = opacity.value + "%"; });

  function point(event) {
    const box = canvas.getBoundingClientRect();
    return [(event.clientX - box.left) * width / box.width, (event.clientY - box.top) * height / box.height];
  }

  function renderStroke() {
    const stroke = activeStroke;
    context.putImageData(current.pixels, 0, 0);
    context.save();
    context.globalAlpha = stroke.opacity;
    context.globalCompositeOperation = stroke.tool === "eraser" ? "destination-out" : "source-over";
    context.fillStyle = context.strokeStyle = stroke.colour;
    context.lineWidth = stroke.size;
    context.lineJoin = context.lineCap = "round";
    context.beginPath();
    if (stroke.points.length === 1) {
      context.arc(...stroke.points[0], stroke.size / 2, 0, Math.PI * 2);
      context.fill();
    } else {
      context.moveTo(...stroke.points[0]);
      for (let index = 1; index < stroke.points.length - 1; index++) {
        const [x, y] = stroke.points[index];
        const [nextX, nextY] = stroke.points[index + 1];
        context.quadraticCurveTo(x, y, (x + nextX) / 2, (y + nextY) / 2);
      }
      context.lineTo(...stroke.points.at(-1));
      context.stroke();
    }
    context.restore();
  }

  function commit() {
    past.push(current);
    if (past.length > historyLimit) past.shift();
    future.length = 0;
    const pixels = context.getImageData(0, 0, width, height);
    const marked = pixels.data.some((value, index) => index % 4 === 3 && value !== 0);
    current = { pixels, marked };
    syncControls();
  }

  canvas.addEventListener("pointerdown", (event) => {
    if (activeStroke || event.button !== 0) return;
    event.preventDefault();
    canvas.setPointerCapture(event.pointerId);
    activeStroke = {
      id: event.pointerId, tool, colour: hex,
      size: Number(size.value), opacity: Number(opacity.value) / 100,
      points: [point(event)]
    };
    renderStroke();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (activeStroke?.id !== event.pointerId) return;
    const events = event.getCoalescedEvents?.();
    activeStroke.points.push(...(events?.length ? events : [event]).map(point));
    if (!renderFrame) renderFrame = requestAnimationFrame(() => {
      renderFrame = undefined;
      if (activeStroke) renderStroke();
    });
  });

  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(name, (event) => {
      if (activeStroke?.id !== event.pointerId) return;
      if (event.type === "pointerup") {
        const end = point(event);
        const last = activeStroke.points.at(-1);
        if (end[0] !== last[0] || end[1] !== last[1]) activeStroke.points.push(end);
      }
      cancelAnimationFrame(renderFrame);
      renderFrame = undefined;
      renderStroke();
      if (activeStroke.tool === "brush") rememberColour(activeStroke.colour);
      activeStroke = undefined;
      commit();
    });
  }

  function restore(from, to) {
    if (activeStroke || !from.length) return;
    to.push(current);
    current = from.pop();
    context.putImageData(current.pixels, 0, 0);
    syncControls();
  }

  undo.addEventListener("click", () => restore(past, future));
  redo.addEventListener("click", () => restore(future, past));
  clear.addEventListener("click", () => {
    if (activeStroke) return;
    context.clearRect(0, 0, width, height);
    commit();
  });

  function exportPng(drawing) {
    const output = document.createElement("canvas");
    output.width = width;
    output.height = height;
    const outputContext = output.getContext("2d");
    outputContext.putImageData(drawing.pixels, 0, 0);
    outputContext.globalCompositeOperation = "destination-over";
    outputContext.fillStyle = "#ffffff";
    outputContext.fillRect(0, 0, width, height);
    return new Promise(resolve => output.toBlob(resolve, "image/png"));
  }

  save.addEventListener("click", async () => {
    const file = await exportPng(current);
    if (!file) {
      status.textContent = "The PNG could not be created. Try again.";
      return;
    }
    const url = URL.createObjectURL(file);
    const link = document.createElement("a");
    link.href = url;
    link.download = "xiu-doodle.png";
    link.click();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  });

  const drawings = { kind: "doodle", list: get("entries"), status: get("gallery-status"), more: get("more") };
  const messages = { kind: "message", list: get("messages"), status: get("messages-status"), more: get("more-messages") };

  function reportControl(entry, kind) {
    const details = document.createElement("div");
    details.className = "doodle-report";
    const summary = document.createElement("button");
    summary.type = "button";
    summary.setAttribute("aria-expanded", "false");
    summary.textContent = "Report";
    summary.setAttribute("aria-label", "Report this " + kind);
    const form = document.createElement("form");
    form.hidden = true;
    summary.addEventListener("click", () => {
      form.hidden = !form.hidden;
      summary.setAttribute("aria-expanded", String(!form.hidden));
    });
    const label = document.createElement("label");
    label.textContent = "Reason ";
    const reason = document.createElement("select");
    for (const [value, text] of [
      ["inappropriate", "Inappropriate content"], ["harassment", "Harassment"],
      ["spam", "Spam"], ["other", "Other"]
    ]) reason.add(new Option(text, value));
    label.append(reason);
    const button = document.createElement("button");
    button.type = "submit";
    button.className = "metal";
    button.textContent = "Send report";
    const feedback = document.createElement("small");
    feedback.role = "status";
    form.append(label, button, feedback);
    details.append(summary, form);
    form.addEventListener("submit", async event => {
      event.preventDefault();
      if (button.disabled) return;
      button.disabled = true;
      try {
        const url = endpoint + "/reports/" + kind + "/" + encodeURIComponent(entry.id);
        const response = await fetch(url, {
          method: "POST", headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ reason: reason.value }), signal: AbortSignal.timeout?.(15000)
        });
        const data = await response.json();
        if (!response.ok || data.ok !== true) throw new Error(data.error);
        feedback.textContent = "Report sent.";
      } catch (error) {
        feedback.textContent = error.message || "Could not send the report. Please try again.";
        button.disabled = false;
      }
    });
    return details;
  }

  function showEntry(entry, feed, prepend = false) {
    const card = document.createElement("li");
    card.dataset.entryId = entry.id;
    const date = document.createElement("time");
    date.dateTime = entry.date;
    date.textContent = dateFormat.format(new Date(entry.date));
    const byline = document.createElement("small");
    byline.append("Anonymous · ", date);
    if (feed === drawings) {
      const preview = document.createElement("button");
      preview.type = "button";
      preview.className = "art-preview";
      preview.dataset.preview = "doodle-gallery";
      preview.dataset.caption = byline.textContent;
      preview.setAttribute("aria-label", "Enlarge doodle from " + date.textContent);
      const image = document.createElement("img");
      image.src = endpoint + "/image/" + encodeURIComponent(entry.id);
      image.alt = "Anonymous doodle";
      image.loading = "lazy";
      preview.append(image);
      card.append(preview);
    }
    card.append(byline);
    if (feed === messages) {
      const note = document.createElement("p");
      note.textContent = entry.message;
      card.append(note);
    }
    card.append(reportControl(entry, feed.kind));
    if (prepend) feed.list.prepend(card);
    else feed.list.append(card);
  }

  function setAccepting(value, unavailable = false) {
    accepting = value;
    for (const field of [status, noteStatus]) {
      if (field.hasAttribute("data-confirmed")) continue;
      field.textContent = accepting ? "Submissions are published publicly." : unavailable
        ? "Could not connect to submissions. Please try again."
        : "Online submissions are paused.";
    }
    syncControls();
  }

  async function loadFeed(feed, append = false, quiet = false) {
    if (!endpoint || feed.loading) return;
    feed.loading = feed.more.disabled = true;
    const revision = feed.revision;
    if (!quiet) feed.status.textContent = "Loading…";
    try {
      const query = new URLSearchParams({ kind: feed.kind });
      if (append) query.set("before", feed.next);
      const response = await fetch(endpoint + "/gallery?" + query, { signal: AbortSignal.timeout?.(15000) });
      if (!response.ok) throw new Error("Gallery unavailable");
      const data = await response.json();
      if (revision !== feed.revision) return;
      const fingerprint = JSON.stringify(data.entries.map(entry => entry.id));
      if (append || feed.fingerprint !== fingerprint || feed.expanded) {
        if (!append) feed.list.replaceChildren();
        data.entries.forEach(entry => showEntry(entry, feed));
      }
      if (!append) feed.fingerprint = fingerprint;
      feed.expanded = append;
      feed.next = data.next;
      feed.more.hidden = !feed.next;
      if (feed === drawings && feed.accepting !== data.accepting) {
        feed.accepting = data.accepting;
        setAccepting(data.accepting === true);
      }
      if (feed === messages) get("message-gallery").hidden = !feed.list.children.length;
      feed.status.textContent = feed.list.children.length ? "" : feed === drawings
        ? "No doodles yet." : "No messages yet.";
    } catch {
      if (feed === drawings) {
        feed.accepting = undefined;
        setAccepting(false, true);
      }
      feed.status.textContent = "Could not load the gallery. Try refreshing.";
    } finally {
      feed.loading = feed.more.disabled = false;
    }
  }

  const feeds = [drawings, messages];
  function refreshFeeds(quiet = false) {
    for (const feed of feeds) {
      if (!quiet || (!feed.expanded && !feed.list.querySelector('.doodle-report [aria-expanded="true"]'))) {
        loadFeed(feed, false, quiet);
      }
    }
  }
  for (const feed of feeds) feed.more.addEventListener("click", () => loadFeed(feed, true));
  get("refresh").addEventListener("click", () => refreshFeeds());
  if (endpoint) {
    get("refresh").hidden = false;
    new MutationObserver(() => { if (!room.hidden) refreshFeeds(); })
      .observe(room, { attributes: true, attributeFilter: ["hidden"] });
    if (!room.hidden) refreshFeeds();
    setInterval(() => { if (!room.hidden && !document.hidden) refreshFeeds(true); }, 30000);
  }

  message.addEventListener("input", syncControls);
  async function submit(event, kind) {
    event.preventDefault();
    const isDoodle = kind === "doodle";
    const feedback = isDoodle ? status : noteStatus;
    if ((isDoodle ? send : sendNote).disabled || (isDoodle && activeStroke)) return;
    const drawing = current;
    const draft = message.value;
    const payload = new FormData();
    payload.set("_gotcha", event.currentTarget.elements._gotcha.value);
    sending.add(kind);
    feedback.removeAttribute("data-confirmed");
    feedback.textContent = isDoodle ? "Sending your doodle..." : "Sending your message...";
    syncControls();
    try {
      if (isDoodle) {
        const png = await exportPng(drawing);
        if (!png) throw new Error("PNG export failed");
        if (png.size > 512 * 1024) {
          feedback.textContent = "The drawing must be 512 KB or smaller. You can still save the PNG.";
          return;
        }
        payload.set("attachment", png, "xiu-doodle.png");
      } else {
        payload.set("message", draft.trim());
      }
      const response = await fetch(endpoint + (isDoodle ? "/doodles" : "/messages"), {
        method: "POST", headers: { Accept: "application/json" }, body: payload,
        signal: AbortSignal.timeout?.(20000)
      });
      const confirmation = await response.json();
      if (!response.ok) {
        feedback.textContent = confirmation.error || "Something went wrong. Please try again.";
        return;
      }
      if (confirmation.ok !== true || !confirmation.entry?.id) throw new Error("Storage was not confirmed");
      const feed = isDoodle ? drawings : messages;
      feed.revision = (feed.revision || 0) + 1;
      feed.fingerprint = undefined;
      if (![...feed.list.children].some(card => card.dataset.entryId === confirmation.entry.id)) {
        showEntry(confirmation.entry, feed, true);
      }
      feed.status.textContent = "";
      if (!isDoodle) get("message-gallery").hidden = false;
      feedback.setAttribute("data-confirmed", "");
      feedback.textContent = isDoodle ? "Doodle posted!" : "Message posted!";
      if (isDoodle) sentDrawing = drawing;
      else if (message.value === draft) message.value = "";
    } catch {
      feedback.textContent = "Something went wrong. Please try again.";
    } finally {
      sending.delete(kind);
      syncControls();
    }
  }

  drawForm.addEventListener("submit", event => submit(event, "doodle"));
  noteForm.addEventListener("submit", event => submit(event, "message"));
  syncControls();
})();
