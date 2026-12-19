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
  const form = get("form");
  const send = get("send");
  const message = get("message");
  const status = get("status");
  const formId = config.formId.trim();
  const endpoint = /^[a-z0-9]{6,20}$/i.test(formId) ? "https://formspree.io/f/" + formId : "";
  const historyLimit = 16;
  const past = [];
  const future = [];
  let current = { pixels: context.getImageData(0, 0, width, height), marked: false };
  let tool = "brush";
  let activeStroke;
  let sending = false;
  let lastSentAt;
  let sentDrawing;
  let sentMessage;

  function syncControls() {
    undo.disabled = !past.length;
    redo.disabled = !future.length;
    clear.disabled = save.disabled = !current.marked;
    const draft = message.value.trim();
    send.disabled = !endpoint || sending || !(current.marked || draft)
      || (current === sentDrawing && draft === sentMessage);
  }

  function selectTool(next) {
    tool = next;
    brush.setAttribute("aria-pressed", String(next === "brush"));
    eraser.setAttribute("aria-pressed", String(next === "eraser"));
    canvas.dataset.tool = next;
  }

  function selectColour(value) {
    colour.value = value;
    selectTool("brush");
    for (const swatch of get("palette").children) {
      swatch.setAttribute("aria-pressed", String(swatch.dataset.colour === colour.value));
    }
  }

  for (const value of config.palette) {
    const swatch = document.createElement("button");
    swatch.type = "button";
    swatch.style.backgroundColor = value;
    swatch.dataset.colour = value;
    swatch.setAttribute("aria-label", "Colour " + value);
    swatch.addEventListener("click", () => selectColour(value));
    get("palette").append(swatch);
  }
  selectColour(colour.value);
  brush.addEventListener("click", () => selectTool("brush"));
  eraser.addEventListener("click", () => selectTool("eraser"));
  colour.addEventListener("input", () => selectColour(colour.value));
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
      for (const point of stroke.points.slice(1)) context.lineTo(...point);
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
      id: event.pointerId, tool, colour: colour.value,
      size: Number(size.value), opacity: Number(opacity.value) / 100,
      points: [point(event)]
    };
    renderStroke();
  });

  canvas.addEventListener("pointermove", (event) => {
    if (activeStroke?.id !== event.pointerId) return;
    const events = event.getCoalescedEvents?.();
    activeStroke.points.push(...(events?.length ? events : [event]).map(point));
    renderStroke();
  });

  for (const name of ["pointerup", "pointercancel", "lostpointercapture"]) {
    canvas.addEventListener(name, (event) => {
      if (activeStroke?.id !== event.pointerId) return;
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

  message.addEventListener("input", syncControls);
  if (endpoint) status.textContent = "Send a drawing, a message, or both to the private inbox.";
  syncControls();

  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (send.disabled || activeStroke) return;
    if (Date.now() - lastSentAt < 12000) {
      status.textContent = "Please wait a moment before sending again.";
      return;
    }

    const drawing = current;
    const draft = message.value.trim();
    sending = true;
    status.textContent = "Sending…";
    syncControls();
    const deadline = AbortSignal.timeout?.(20000);
    try {
      const payload = new FormData();
      payload.set("_gotcha", form.elements._gotcha.value);
      if (draft) payload.set("message", draft);
      if (drawing.marked) {
        const png = await exportPng(drawing);
        if (!png) throw new Error("PNG export failed");
        payload.set("attachment", png, "xiu-doodle.png");
      }
      const response = await fetch(endpoint, {
        method: "POST", headers: { Accept: "application/json" }, body: payload, signal: deadline
      });
      if (response.status === 429) {
        status.textContent = "The inbox is receiving too many requests. Try again later.";
        return;
      }
      const confirmation = await response.json();
      if (!response.ok || confirmation.ok !== true) throw new Error("The inbox did not confirm the submission");
      status.textContent = "Sent to the private inbox.";
      lastSentAt = Date.now();
      sentDrawing = drawing;
      sentMessage = draft;
      if (message.value.trim() === draft) {
        message.value = "";
        sentMessage = "";
      }
    } catch {
      status.textContent = "The inbox did not confirm delivery. You can retry or save your PNG.";
    } finally {
      sending = false;
      syncControls();
    }
  });
})();
