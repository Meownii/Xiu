"use strict";

const doodleService = (() => {
  let endpoint;
  try {
    const url = new URL(window.XIU_CONTENT.doodle.endpoint);
    if (url.origin === "https://script.google.com" && /^\/macros\/s\/[\w-]+\/exec$/.test(url.pathname)) {
      endpoint = url.origin + url.pathname;
    }
  } catch { /* The wall can stay disconnected until the owner deploys it. */ }

  let visitor;
  let connection;
  const waiting = new Map();
  const serviceError = "Could not connect to the Google wall. Please try again.";
  const googleBridge = /^https:\/\/(?:[a-z0-9-]+[.-])?script\.googleusercontent\.com$|^https:\/\/script\.google\.com$/i;

  function clientId() {
    if (visitor) return visitor;
    try {
      const stored = localStorage.getItem("xiu-wall-client");
      visitor = /^[a-f0-9-]{36}$/i.test(stored || "") ? stored : crypto.randomUUID();
      localStorage.setItem("xiu-wall-client", visitor);
    } catch {
      visitor ||= crypto.randomUUID();
    }
    return visitor;
  }

  function connect() {
    if (connection) return connection;
    if (!endpoint) return Promise.reject(new Error(serviceError));
    connection = new Promise((resolve, reject) => {
      const channel = crypto.randomUUID();
      const iframe = document.createElement("iframe");
      iframe.hidden = true;
      iframe.title = "Xiu Doodle Wall service";
      iframe.src = endpoint + "?channel=" + channel;
      let peer;
      let peerOrigin;
      function receive(event) {
        const packet = event.data;
        if (!googleBridge.test(event.origin) || packet?.xiuWall !== channel || !event.source) return;
        if (!peer && packet.ready === true) {
          // HtmlService puts its own sandbox frame inside the deployment frame.
          let ancestor = event.source;
          while (ancestor && ancestor !== iframe.contentWindow && ancestor !== window) {
            const parent = ancestor.parent;
            if (parent === ancestor) return;
            ancestor = parent;
          }
          if (ancestor !== iframe.contentWindow) return;
          peer = event.source;
          peerOrigin = event.origin;
          clearTimeout(timer);
          resolve({ send: request => peer.postMessage({ ...request, xiuWall: channel }, peerOrigin) });
        }
        if (event.source !== peer || event.origin !== peerOrigin) return;
        const request = waiting.get(packet.id);
        if (request) request(packet.result);
      }
      const timer = setTimeout(() => {
        window.removeEventListener("message", receive);
        iframe.remove();
        connection = null;
        reject(new Error(serviceError));
      }, 16000);
      window.addEventListener("message", receive);
      document.body.append(iframe);
    });
    return connection;
  }

  async function request(action, fields = {}) {
    const bridge = await connect();
    const id = crypto.randomUUID();
    return new Promise((resolve, reject) => {
      const timer = setTimeout(() => {
        waiting.delete(id);
        reject(new Error("The Google wall did not confirm the request. Please try again."));
      }, 55000);
      waiting.set(id, response => {
        clearTimeout(timer);
        waiting.delete(id);
        if (response?.ok === true) resolve(response);
        else reject(new Error(response?.error || serviceError));
      });
      bridge.send({ id, action, payload: { ...fields, client: clientId() } });
    });
  }

  function toBase64(file) {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.addEventListener("load", () => resolve(reader.result.split(",")[1]), { once: true });
      reader.addEventListener("error", () => reject(reader.error), { once: true });
      reader.readAsDataURL(file);
    });
  }

  // Images are served through the wall. The original Drive folder stays private.
  const images = new WeakMap();
  const observer = new IntersectionObserver(records => {
    for (const record of records) {
      if (!record.isIntersecting) continue;
      observer.unobserve(record.target);
      const preview = images.get(record.target);
      if (preview) preview();
    }
  }, { rootMargin: "120px" });

  function loadImage(image, id) {
    let inFlight;
    function load() {
      if (!inFlight) {
        inFlight = request("image", { kind: "doodle", id }).then(({ base64 }) => {
          if (image.isConnected) image.src = "data:image/png;base64," + base64;
        }).catch(() => {
          inFlight = null;
          image.alt = "Could not load this drawing.";
        });
      }
      return inFlight;
    }
    images.set(image, load);
    observer.observe(image);
    return load;
  }

  return { connected: Boolean(endpoint), request, toBase64, loadImage };
})();
