"use strict";

const content = window.XIU_CONTENT;
const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");

for (const passage of document.querySelectorAll('[lang="la"]')) {
  passage.lang = content.language || "en";
}

function setText(id, value) {
  const element = byId(id);
  element.textContent = value;
  element.hidden = !value;
}

function setImage(element, source, alt = "") {
  element.alt = alt;
  element.hidden = !source;
  if (source) element.src = source;
  else element.removeAttribute("src");
}

setImage(byId("banner"), content.intro.banner);
setImage(byId("portrait"), content.intro.portrait, content.intro.portraitAlt);
setText("bio", content.intro.bio);
setText("details", content.intro.details);
setText("status", content.intro.status);
byId("status").parentElement.hidden = !content.intro.status;

const tabs = Array.from(document.querySelectorAll('[role="tab"]'));
const panelFor = (tab) => byId(tab.getAttribute("aria-controls"));

function showTab(tab, { updateAddress = true, focus = false } = {}) {
  for (const candidate of tabs) {
    const active = candidate === tab;
    candidate.setAttribute("aria-selected", String(active));
    candidate.tabIndex = active ? 0 : -1;
    panelFor(candidate).hidden = !active;
  }
  if (updateAddress) {
    const hash = "#" + panelFor(tab).id;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
  }
  if (focus) tab.focus();
}

function tabFromAddress() {
  return tabs.find((tab) => "#" + panelFor(tab).id === window.location.hash) || tabs[0];
}

for (const [index, tab] of tabs.entries()) {
  tab.addEventListener("click", () => showTab(tab));
  tab.addEventListener("keydown", (event) => {
    const destinations = {
      ArrowLeft: (index + tabs.length - 1) % tabs.length,
      ArrowRight: (index + 1) % tabs.length,
      Home: 0,
      End: tabs.length - 1
    };
    if (!Object.hasOwn(destinations, event.key)) return;
    event.preventDefault();
    showTab(tabs[destinations[event.key]], { focus: true });
  });
}

window.addEventListener("hashchange", () => showTab(tabFromAddress(), { updateAddress: false }));
showTab(tabFromAddress(), { updateAddress: false });

const lightbox = byId("lightbox");
const lightboxImage = byId("lightbox-image");
let lightboxTrigger;

function openImage(image, caption, trigger) {
  lightboxTrigger = trigger;
  setImage(lightboxImage, image.src, image.alt);
  setText("lightbox-caption", caption);
  lightbox.showModal();
}

byId("lightbox-close").addEventListener("click", () => lightbox.close());
lightbox.addEventListener("click", (event) => {
  if (event.target === lightbox) lightbox.close();
});
lightbox.addEventListener("close", () => {
  lightboxTrigger?.focus();
});

const commissions = content.commissions;
setText("availability", commissions.availability);
byId("availability").parentElement.hidden = !commissions.availability;
setText("ordering", commissions.ordering);
setText("terms", commissions.terms);
byId("ordering").parentElement.hidden = !commissions.ordering;
byId("terms").parentElement.hidden = !commissions.terms;
const contact = byId("contact");

if (commissions.contactUrl) {
  const link = document.createElement("a");
  link.href = commissions.contactUrl;
  link.textContent = commissions.contactText || "Contact";
  contact.append(link);
} else {
  contact.lang = content.language || "en";
  contact.textContent = commissions.contactText;
  contact.parentElement.hidden = !commissions.contactText;
}
const examples = byId("commission-examples");

for (const example of commissions.examples) {
  if (!example.image && !example.label && !example.price) continue;
  const figure = document.createElement("figure");
  figure.className = "example";
  if (example.image) {
    const button = document.createElement("button");
    button.type = "button";
    button.setAttribute("aria-label", "Enlarge " + (example.label || example.alt || "art example"));
    const image = document.createElement("img");
    setImage(image, example.image, example.alt);
    button.append(image);
    figure.append(button);
    button.addEventListener("click", () => openImage({ src: example.image, alt: example.alt }, example.label, button));
  }
  if (example.label || example.price) {
    const caption = document.createElement("figcaption");
    caption.lang = content.language || "en";
    caption.textContent = example.label;
    if (example.price) {
      const price = document.createElement("strong");
      price.textContent = example.price;
      caption.append(price);
    }
    figure.append(caption);
  }
  examples.append(figure);
}

examples.hidden = !examples.childElementCount;
examples.closest(".panel").classList.toggle("without-examples", examples.hidden);

const galleryImage = byId("gallery-image");
const galleryPortrait = byId("gallery-portrait");
const thumbnails = byId("thumbnails");
const characters = content.characters.filter((character) => character.images?.length);
let characterIndex = 0;
let photoIndex = 0;
let galleryAnimation;

function updateGallery() {
  const character = characters[characterIndex];
  galleryPortrait.hidden = !character;
  document.querySelector(".album").hidden = !character;
  byId("gallery-empty").hidden = Boolean(character);
  if (!character) return;

  const photo = character.images[photoIndex];
  setImage(galleryImage, photo.src, photo.alt);
  setText("character-name", character.name);
  setText("character-description", character.description);
  byId("photo-controls").hidden = character.images.length < 2;
  byId("photo-count").textContent = (photoIndex + 1) + " / " + character.images.length;

  for (const [index, button] of Array.from(thumbnails.children).entries()) {
    button.setAttribute("aria-pressed", String(index === characterIndex));
  }
  galleryAnimation?.cancel();
  if (!reducedMotion.matches) {
    galleryAnimation = galleryImage.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" });
  }
}

for (const [index, character] of characters.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  button.title = character.name || "Portrait " + (index + 1);
  button.setAttribute("aria-label", button.title);

  const thumbnail = document.createElement("img");
  setImage(thumbnail, character.thumbnail || character.images[0].src);
  button.append(thumbnail);
  thumbnails.append(button);

  button.addEventListener("click", () => {
    if (characterIndex === index) return;
    characterIndex = index;
    photoIndex = 0;
    updateGallery();
  });
}

function turnPhoto(direction) {
  const count = characters[characterIndex].images.length;
  photoIndex = (photoIndex + direction + count) % count;
  updateGallery();
}

byId("previous-photo").addEventListener("click", () => turnPhoto(-1));
byId("next-photo").addEventListener("click", () => turnPhoto(1));
galleryPortrait.addEventListener("click", () => {
  const character = characters[characterIndex];
  if (character) openImage(character.images[photoIndex], character.name, galleryPortrait);
});
updateGallery();

const music = content.music;
const musicToggle = byId("music-toggle");
const musicPanel = byId("music-panel");
const play = byId("music-play");
const audio = byId("audio");
const volume = byId("volume");
const loop = byId("loop");

function setMusicPanel(open, returnFocus = false) {
  musicPanel.hidden = !open;
  musicToggle.setAttribute("aria-expanded", String(open));
  if (returnFocus) musicToggle.focus();
}

musicToggle.addEventListener("click", () => setMusicPanel(musicPanel.hidden));
document.addEventListener("click", (event) => {
  if (!musicPanel.hidden && !event.target.closest(".music")) setMusicPanel(false);
});
document.addEventListener("keydown", (event) => {
  if (event.key === "Escape" && !musicPanel.hidden) setMusicPanel(false, true);
});
byId("music-title").textContent = music.src ? music.title || "Music" : "Music · No track added yet";
byId("music-settings").hidden = !music.src;

if (music.src) {
  audio.src = music.src;
  audio.volume = Math.max(0, Math.min(1, music.volume ?? 0.45));
  audio.loop = Boolean(music.loop);
  volume.value = audio.volume;
  loop.checked = audio.loop;

  const syncMusic = () => {
    const playing = !audio.paused && !audio.ended && !audio.error;
    musicToggle.textContent = playing ? "Ⅱ" : "♪";
    musicToggle.setAttribute("aria-label", playing ? "Music controls, playing" : "Music controls");
    play.textContent = playing ? "Pause" : "Play";
  };

  const showMusicError = () => {
    setText("music-message", "The audio file could not be played.");
    syncMusic();
  };

  play.addEventListener("click", async () => {
    if (!audio.paused) {
      audio.pause();
      return;
    }
    setText("music-message", "");
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError") showMusicError();
    }
  });
  volume.addEventListener("input", () => { audio.volume = Number(volume.value); });
  loop.addEventListener("change", () => { audio.loop = loop.checked; });
  for (const event of ["play", "pause", "ended"]) audio.addEventListener(event, syncMusic);
  audio.addEventListener("error", showMusicError);
}

const prologue = byId("prologue");
const dialogue = byId("advance");
const dialogueText = byId("dialogue-text");
const dialogueLive = byId("dialogue-live");
const replay = byId("replay");
const lines = content.prologue.lines.filter(Boolean);
const seenKey = "xiu-prologue-seen";
let lineIndex = 0;
let timer;
let revealComplete = true;
let closing = false;
let returnToReplay = false;

setImage(byId("scene-background"), content.prologue.background);
setImage(byId("scene-sprite"), content.prologue.sprite, content.prologue.spriteAlt);
replay.hidden = !lines.length;

function markPrologueSeen() {
  try {
    sessionStorage.setItem(seenKey, "1");
  } catch {
    // The site remains usable when the browser blocks session storage.
  }
}

function hasSeenPrologue() {
  try {
    return sessionStorage.getItem(seenKey) === "1";
  } catch {
    return false;
  }
}

function revealLine() {
  window.clearInterval(timer);
  dialogueText.textContent = lines[lineIndex];
  dialogueLive.textContent = lines[lineIndex];
  dialogue.classList.remove("is-typing");
  revealComplete = true;
}

function typeLine() {
  window.clearInterval(timer);
  const letters = Array.from(lines[lineIndex]);
  dialogueText.textContent = "";
  dialogueLive.textContent = "";
  dialogue.classList.remove("is-changing");
  if (lineIndex > 0 && !reducedMotion.matches) {
    requestAnimationFrame(() => dialogue.classList.add("is-changing"));
  }
  if (reducedMotion.matches) {
    revealLine();
    return;
  }
  dialogue.classList.add("is-typing");
  revealComplete = false;

  let count = 0;
  timer = window.setInterval(() => {
    count += 1;
    dialogueText.textContent = letters.slice(0, count).join("");
    if (count === letters.length) revealLine();
  }, 32);
}

function openPrologue(replayRequested) {
  if (!lines.length || prologue.open) return;
  returnToReplay = replayRequested;
  lineIndex = 0;
  prologue.showModal();
  dialogue.focus({ preventScroll: true });
  typeLine();
}

function finishPrologue() {
  if (closing || !prologue.open) return;
  closing = true;
  markPrologueSeen();
  window.clearInterval(timer);
  prologue.classList.add("is-leaving");
  window.setTimeout(() => {
    prologue.close();
    prologue.classList.remove("is-leaving");
    closing = false;
    const destination = returnToReplay ? replay : tabFromAddress();
    destination.focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 340);
}

function advancePrologue() {
  if (closing) return;
  if (!revealComplete) revealLine();
  else if (lineIndex === lines.length - 1) finishPrologue();
  else {
    lineIndex += 1;
    typeLine();
  }
}

dialogue.addEventListener("click", advancePrologue);
byId("scene").addEventListener("click", (event) => {
  if (!event.target.closest("button")) advancePrologue();
});
byId("skip").addEventListener("click", finishPrologue);
replay.addEventListener("click", () => openPrologue(true));
prologue.addEventListener("cancel", (event) => {
  event.preventDefault();
  finishPrologue();
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches && prologue.open && !revealComplete) revealLine();
});
if (!hasSeenPrologue()) openPrologue(false);
