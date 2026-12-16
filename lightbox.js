"use strict";

const imagePreview = (() => {
  const dialog = document.getElementById("lightbox");
  const inside = (id) => dialog.querySelector("#lightbox-" + id);
  const viewport = inside("viewport");
  const image = inside("image");
  const closeButton = inside("close");
  const previous = inside("previous");
  const next = inside("next");
  const zoomOut = inside("out");
  const zoomIn = inside("in");
  const reset = inside("reset");
  const motion = matchMedia("(prefers-reduced-motion: reduce)");
  const pointerPositions = new Map();
  const maximumZoom = 4;
  let images = [];
  let index = 0;
  let trigger;
  let scale = 1;
  let x = 0;
  let y = 0;
  let dragged = false;
  let closing = false;

  function updateTransform() {
    const limitX = Math.max(0, (image.offsetWidth * scale - viewport.clientWidth) / 2);
    const limitY = Math.max(0, (image.offsetHeight * scale - viewport.clientHeight) / 2);
    x = Math.min(limitX, Math.max(-limitX, x));
    y = Math.min(limitY, Math.max(-limitY, y));
    image.style.transform = `translate(${x}px, ${y}px) scale(${scale})`;
    viewport.classList.toggle("is-zoomed", scale > 1);
    reset.textContent = Math.round(scale * 100) + "%";
    // Keep the controls focusable when they reach a limit.
    zoomOut.setAttribute("aria-disabled", String(scale <= 1));
    zoomIn.setAttribute("aria-disabled", String(scale >= maximumZoom));
  }

  function zoomTo(value, anchorX = 0, anchorY = 0, dx = 0, dy = 0) {
    const newScale = Math.min(maximumZoom, Math.max(1, value));
    const ratio = newScale / scale;
    x = anchorX + (x - anchorX) * ratio + dx;
    y = anchorY + (y - anchorY) * ratio + dy;
    scale = newScale;
    updateTransform();
  }

  function resetZoom() {
    x = 0;
    y = 0;
    scale = 1;
    updateTransform();
  }

  function showImage() {
    const item = images[index];
    image.src = item.src;
    image.alt = item.alt || "";
    const caption = inside("caption");
    caption.textContent = item.caption || "";
    caption.hidden = !item.caption;
    inside("position").textContent = images.length > 1 ? `${index + 1} / ${images.length}` : "";
    previous.hidden = next.hidden = images.length < 2;
    pointerPositions.clear();
    resetZoom();
  }

  function open(items, start, origin) {
    if (dialog.open || !items[start]?.src) return;
    images = items;
    index = start;
    trigger = origin;
    dragged = false;
    showImage();
    dialog.showModal();
  }

  function close() {
    if (!dialog.open || closing) return;
    if (motion.matches) {
      dialog.close();
      return;
    }
    closing = true;
    dialog.classList.add("is-leaving");
    setTimeout(() => dialog.close(), 180);
  }

  dialog.addEventListener("close", () => {
    pointerPositions.clear();
    dialog.classList.remove("is-leaving");
    closing = false;
    trigger?.focus({ preventScroll: true });
    image.removeAttribute("src");
  });

  function move(direction) {
    if (images.length < 2 || closing) return;
    index = (index + direction + images.length) % images.length;
    showImage();
  }

  image.addEventListener("load", updateTransform);
  new ResizeObserver(updateTransform).observe(viewport);
  previous.addEventListener("click", () => move(-1));
  next.addEventListener("click", () => move(1));
  zoomOut.addEventListener("click", () => zoomTo(scale - .5));
  zoomIn.addEventListener("click", () => zoomTo(scale + .5));
  reset.addEventListener("click", resetZoom);
  closeButton.addEventListener("click", close);
  dialog.addEventListener("cancel", (event) => {
    event.preventDefault();
    close();
  });
  dialog.addEventListener("click", (event) => {
    const outsideImage = !event.target.closest("button, #lightbox-image");
    if (outsideImage && !dragged) close();
  });
  dialog.addEventListener("keydown", (event) => {
    const action = new Map([
      ["ArrowLeft", () => move(-1)], ["ArrowRight", () => move(1)],
      ["+", () => zoomTo(scale + .5)], ["-", () => zoomTo(scale - .5)],
      ["0", resetZoom]
    ]).get(event.key);
    if (action) {
      event.preventDefault();
      action();
    }
  });

  function position(event) {
    return { x: event.clientX, y: event.clientY };
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  dialog.addEventListener("pointerdown", () => {
    if (!pointerPositions.size) dragged = false;
  }, { capture: true });

  viewport.addEventListener("pointerdown", (event) => {
    if (event.button !== 0 || pointerPositions.size >= 2) return;
    if (event.target === viewport && !pointerPositions.size) return;
    event.target.setPointerCapture(event.pointerId);
    pointerPositions.set(event.pointerId, position(event));
  });

  viewport.addEventListener("pointermove", (event) => {
    const old = pointerPositions.get(event.pointerId);
    if (!old) return;
    const current = position(event);
    const other = Array.from(pointerPositions.entries()).find(([id]) => id !== event.pointerId)?.[1];
    if (other) {
      const bounds = viewport.getBoundingClientRect();
      const anchorX = (old.x + other.x) / 2 - (bounds.left + bounds.width / 2);
      const anchorY = (old.y + other.y) / 2 - (bounds.top + bounds.height / 2);
      const ratio = distance(current, other) / Math.max(1, distance(old, other));
      dragged = true;
      zoomTo(scale * ratio, anchorX, anchorY, (current.x - old.x) / 2, (current.y - old.y) / 2);
    } else if (scale > 1 && (dragged || distance(current, old) > 2)) {
      dragged = true;
      x += current.x - old.x;
      y += current.y - old.y;
      updateTransform();
    } else if (scale > 1) {
      return;
    }
    pointerPositions.set(event.pointerId, current);
  });

  viewport.addEventListener("pointerup", (event) => {
    if (event.pointerType === "touch" && event.target === viewport && !dragged) close();
  });

  for (const event of ["pointerup", "pointercancel", "lostpointercapture"]) {
    viewport.addEventListener(event, ({ pointerId }) => pointerPositions.delete(pointerId));
  }

  // Additional content can opt in using a button with data-preview and an image.
  // Matching, nonempty data-preview values make a set.
  document.addEventListener("click", (event) => {
    const button = event.target.closest("button[data-preview]");
    if (!button) return;
    const group = button.dataset.preview;
    const buttons = group
      ? Array.from(document.querySelectorAll("button[data-preview]")).filter(candidate => candidate.dataset.preview === group)
      : [button];
    const available = buttons.filter(candidate => candidate.querySelector("img[src]"));
    const items = available.map(candidate => {
      const img = candidate.querySelector("img[src]");
      return { src: img.currentSrc || img.src, alt: img.alt, caption: candidate.dataset.caption };
    });
    open(items, available.indexOf(button), button);
  });

  return { open };
})();
