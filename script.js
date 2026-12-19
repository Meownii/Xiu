"use strict";

const content = window.XIU_CONTENT;
const byId = (id) => document.getElementById(id);
const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
const site = byId("site");
const story = content.prologue;
const lines = story.lines
  .map(line => typeof line === "string" ? { text: line } : line)
  .filter(line => line?.text);

document.documentElement.lang = content.language || "en";
const siteName = content.name || "Xiu";
document.title = siteName;

for (const [kind, fallback] of [
  ["normal", "auto"], ["interactive", "pointer"], ["zoom", "zoom-in"], ["drag", "grab"]
]) {
  const cursor = content.cursors?.[kind];
  if (!cursor?.src) continue;
  let source;
  try {
    source = new URL(cursor.src, document.baseURI).href;
  } catch {
    continue;
  }
  const hotspot = cursor.hotspot;
  const offset = hotspot?.length === 2 && hotspot.every(Number.isFinite)
    ? " " + hotspot.map(value => Math.max(0, Math.trunc(value))).join(" ")
    : "";
  document.documentElement.style.setProperty(
    "--cursor-" + kind, `url(${JSON.stringify(source)})${offset}, ${fallback}`
  );
}

function setText(id, value) {
  const element = byId(id);
  element.textContent = value;
  element.hidden = !value;
}

function setImage(element, source, alt = "") {
  element.alt = alt;
  element.hidden = !source;
  if (!source) element.removeAttribute("src");
  else if (element.getAttribute("src") !== source) element.src = source;
}

setImage(byId("banner"), content.intro.banner);
setImage(byId("portrait"), content.intro.portrait, content.intro.portraitAlt);
byId("portrait-placeholder").hidden = Boolean(content.intro.portrait);
byId("profile-preview").hidden = !content.intro.portrait;
setText("site-name", siteName);
setText("home-title", siteName);
const homeSprite = content.home || {};
setImage(byId("home-sprite"), homeSprite.sprite, homeSprite.spriteAlt);
const homeStage = byId("home-stage");
homeStage.hidden = !homeSprite.sprite;
homeStage.style.setProperty("--home-sprite-size", homeSprite.spriteSize || "88%");
homeStage.style.setProperty("--home-sprite-position", homeSprite.spritePosition || "center bottom");
setText("profile-name", content.intro.name || siteName);
const bio = byId("bio");
for (const paragraph of [content.intro.bio].flat().filter(Boolean)) {
  const element = document.createElement("p");
  element.textContent = paragraph;
  bio.append(element);
}
bio.hidden = !bio.childElementCount;
setText("details", content.intro.details);
setText("status", content.intro.status);
byId("status").parentElement.hidden = !content.intro.status;

const socials = byId("socials");
for (const [index, social] of (content.intro.socials || []).entries()) {
  if (!social.image) continue;
  const item = document.createElement("li");
  const link = document.createElement(social.url ? "a" : "span");
  link.className = "object-link";
  const name = social.label || "Link " + (index + 1);
  if (social.url) {
    link.href = social.url;
    link.setAttribute("aria-label", name);
  } else {
    link.setAttribute("aria-disabled", "true");
  }

  const art = document.createElement("span");
  art.className = "social-art";
  const icon = document.createElement("img");
  setImage(icon, social.image);
  icon.style.scale = social.scale || 1;
  art.append(icon);
  const label = document.createElement("span");
  label.className = "object-label";
  label.textContent = "link";
  link.append(art, label);
  item.append(link);
  socials.append(item);
}
socials.hidden = !socials.childElementCount;
socials.addEventListener("pointerdown", (event) => {
  const art = event.target.closest(".object-link")?.querySelector(".social-art");
  if (!art || reducedMotion.matches) return;
  const resting = getComputedStyle(art).transform;
  art.animate(
    [{ transform: resting }, { transform: "translateY(1px) scale(.89)", offset: .36 }, { transform: resting }],
    { duration: 255, easing: "ease-out" }
  );
});

const mainTabs = document.querySelector(".tabs");
const banner = document.querySelector(".masthead");
const tabs = Array.from(mainTabs.querySelectorAll('[role="tab"]'));
const panelFor = (tab) => byId(tab.getAttribute("aria-controls"));
const folio = document.querySelector(".folio");
let activeTab;
let heightAnimation;
let panelFade;
let tabRequest = 0;

function stopTabAnimations() {
  heightAnimation?.cancel();
  panelFade?.cancel();
}

window.addEventListener("resize", () => heightAnimation?.cancel());
reducedMotion.addEventListener("change", () => heightAnimation?.cancel());

async function showTab(tab, { updateAddress = true, focus = false, immediate = false } = {}) {
  const request = ++tabRequest;
  panelFade?.cancel();
  if (activeTab === tab) {
    if (focus) (tab === tabs[0] ? panelFor(tab) : tab).focus({ preventScroll: true });
    return;
  }

  const animate = activeTab && !immediate && !reducedMotion.matches && !site.hidden;
  if (animate) {
    panelFade = panelFor(activeTab).animate(
      [{ opacity: 1, translate: "0 0" }, { opacity: 0, translate: "0 -3px" }],
      { duration: 105, fill: "forwards", easing: "ease-in" }
    );
    await panelFade.finished.catch(() => {});
    if (request !== tabRequest) return;
  }

  const previousHeight = animate ? folio.getBoundingClientRect().height : 0;
  stopTabAnimations();
  activeTab = tab;
  const atHome = tab === tabs[0];
  mainTabs.hidden = banner.hidden = atHome;
  site.classList.toggle("at-home", atHome);
  for (const candidate of tabs) setTabState(candidate, candidate === tab);
  if (previousHeight) {
    const nextHeight = folio.getBoundingClientRect().height;
    if (Math.abs(nextHeight - previousHeight) > 1) {
      heightAnimation = folio.animate(
        [{ height: previousHeight + "px" }, { height: nextHeight + "px" }],
        { duration: 265, easing: "cubic-bezier(.25,.7,.25,1)" }
      );
    }
  }
  if (updateAddress) {
    const hash = "#" + panelFor(tab).id;
    if (window.location.hash !== hash) window.history.pushState(null, "", hash);
    window.scrollTo(0, 0);
  }
  if (focus) (tab === tabs[0] ? panelFor(tab) : tab).focus({ preventScroll: true });
}

function setTabState(tab, active) {
  tab.setAttribute("aria-selected", String(active));
  tab.tabIndex = active ? 0 : -1;
  panelFor(tab).hidden = !active;
}

function bindTabKeys(group, activate) {
  for (const [index, tab] of group.entries()) {
    tab.addEventListener("keydown", (event) => {
      const destinations = {
        ArrowLeft: (index + group.length - 1) % group.length,
        ArrowRight: (index + 1) % group.length,
        Home: 0,
        End: group.length - 1
      };
      if (!Object.hasOwn(destinations, event.key)) return;
      event.preventDefault();
      activate(group[destinations[event.key]]);
    });
  }
}

function tabForHash(hash) {
  const route = hash === "#intro" ? "#about" : hash;
  return tabs.find(tab => "#" + panelFor(tab).id === route) || tabs[0];
}

for (const tab of tabs) tab.addEventListener("click", () => showTab(tab, { focus: true }));
bindTabKeys(tabs, (tab) => showTab(tab, { focus: true }));

for (const link of document.querySelectorAll(".front-link")) {
  link.addEventListener("click", (event) => {
    if (event.button || event.altKey || event.ctrlKey || event.metaKey || event.shiftKey) return;
    event.preventDefault();
    showTab(tabForHash(link.hash), { focus: true });
  });
}

window.addEventListener("hashchange", () => {
  if (!site.inert) showTab(tabForHash(window.location.hash), { updateAddress: false });
});
showTab(lines.length ? tabs[0] : tabForHash(window.location.hash), { updateAddress: false });

const commissionTabs = Array.from(document.querySelectorAll('.comms-tabs [role="tab"]'));
function showCommissionTab(tab, focus = false) {
  for (const candidate of commissionTabs) setTabState(candidate, tab === candidate);
  if (focus) tab.focus();
}
for (const tab of commissionTabs) tab.addEventListener("click", () => showCommissionTab(tab));
bindTabKeys(commissionTabs, (tab) => showCommissionTab(tab, true));

const commissions = content.commissions;
for (const [id, placeholder] of [
  ["availability", "Insert availability here."],
  ["ordering", "Insert order details here."],
  ["terms", "No terms listed yet."]
]) {
  setText(id, commissions[id] || placeholder);
  byId(id).toggleAttribute("data-placeholder", !commissions[id]);
}

setText("commission-information", commissions.information);

const contact = byId("contact");
byId("contact-row").hidden = !commissions.contactUrl && !commissions.contactText;
if (commissions.contactUrl) {
  const link = document.createElement("a");
  link.href = commissions.contactUrl;
  link.textContent = commissions.contactText || "Contact";
  contact.append(link);
} else {
  contact.textContent = commissions.contactText;
}
const examples = byId("commission-examples");

for (const example of commissions.examples || []) {
  const figure = document.createElement("figure");
  figure.className = "example";
  if (example.image) {
    const button = document.createElement("button");
    button.type = "button";
    button.className = "art-slot art-preview";
    button.dataset.preview = "commissions";
    button.dataset.caption = example.label || "";
    button.setAttribute("aria-label", "Enlarge " + (example.label || example.alt || "art example"));
    const image = document.createElement("img");
    setImage(image, example.image, example.alt);
    button.append(image);
    figure.append(button);
  } else {
    const blank = document.createElement("span");
    blank.className = "art-slot placeholder";
    blank.textContent = "Artwork";
    figure.append(blank);
  }
  const caption = document.createElement("figcaption");
  caption.textContent = example.label || "Category";
  const price = document.createElement("strong");
  price.textContent = example.price || "Price";
  caption.append(price);
  figure.append(caption);
  examples.append(figure);
}

byId("examples-empty").hidden = examples.childElementCount > 0;

const priceRows = byId("commission-price-rows");
const rates = commissions.prices?.length
  ? commissions.prices
  : (commissions.examples || []).filter(example => example.label && example.price);
for (const rate of rates) {
  if (!rate.label && !rate.price && !rate.details) continue;
  const row = priceRows.insertRow();
  const label = document.createElement("th");
  label.scope = "row";
  label.textContent = rate.label || "";
  if (rate.details) {
    const details = document.createElement("small");
    details.textContent = rate.details;
    label.append(details);
  }
  row.append(label);
  row.insertCell().textContent = rate.price || "";
}
byId("commission-prices").hidden = !priceRows.rows.length;
byId("prices-empty").hidden = priceRows.rows.length > 0;

const galleryImage = byId("gallery-image");
const galleryPortrait = byId("gallery-portrait");
const thumbnails = byId("thumbnails");
const artworkThumbnails = byId("photo-thumbnails");
let renderedCharacter;
const characters = content.characters.map((character) => ({
  ...character,
  images: (character.images || []).filter((image) => image.src)
}));
let characterIndex = 0;
let photoIndex = 0;
const galleryPhotos = characters.flatMap((character) =>
  character.images.map((photo) => ({ ...photo, caption: character.name || "" }))
);
let galleryAnimation;
let captionAnimation;

function updateGallery() {
  const character = characters[characterIndex];
  byId("gallery-mantle").hidden = !character;
  byId("album").hidden = !character;
  byId("gallery-empty").hidden = Boolean(character);
  if (!character) return;

  const photo = character.images[photoIndex];
  galleryPortrait.hidden = !photo;
  const placeholder = byId("gallery-placeholder");
  placeholder.hidden = Boolean(photo);
  setImage(galleryImage, photo?.src, photo?.alt);
  setText("character-name", character.name || "OC name");
  setText("character-description", character.description || "Insert description here.");
  setText("character-details", character.details);
  byId("photo-controls").hidden = artworkThumbnails.hidden = character.images.length < 2;
  if (renderedCharacter !== character) {
    renderedCharacter = character;
    artworkThumbnails.setAttribute("aria-label", (character.name || "OC") + " illustrations");
    artworkThumbnails.replaceChildren(...character.images.map((entry, index) => {
      const button = document.createElement("button");
      button.type = "button";
      button.className = "metal";
      button.setAttribute("aria-label", "Show illustration " + (index + 1));
      const preview = document.createElement("img");
      preview.loading = "lazy";
      setImage(preview, entry.src);
      button.append(preview);
      button.addEventListener("click", () => {
        photoIndex = index;
        updateGallery();
      });
      return button;
    }));
  }
  for (const [index, button] of Array.from(artworkThumbnails.children).entries()) {
    button.setAttribute("aria-pressed", String(index === photoIndex));
  }
  byId("photo-count").textContent = (photoIndex + 1) + " / " + character.images.length;

  for (const [index, button] of Array.from(thumbnails.children).entries()) {
    button.setAttribute("aria-pressed", String(index === characterIndex));
  }
  galleryAnimation?.cancel();
  captionAnimation?.cancel();
  if (!reducedMotion.matches) {
    const options = { duration: 240, easing: "ease-out" };
    galleryAnimation = (photo ? galleryImage : placeholder).animate([{ opacity: .25 }, { opacity: 1 }], options);
    captionAnimation = byId("character-caption").animate(
      [{ opacity: .3, transform: "translateY(4px)" }, { opacity: 1, transform: "translateY(0)" }], options
    );
  }
}

for (const [index, character] of characters.entries()) {
  const button = document.createElement("button");
  button.type = "button";
  const characterName = character.name || "OC name";
  button.title = characterName;
  button.setAttribute("aria-label", characterName + ", portrait " + (index + 1));

  const thumbnailSource = character.thumbnail || character.images[0]?.src;
  if (thumbnailSource) {
    const thumbnail = document.createElement("img");
    setImage(thumbnail, thumbnailSource);
    button.append(thumbnail);
  } else {
    button.textContent = String(index + 1).padStart(2, "0");
  }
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
  if (!count) return;
  photoIndex = (photoIndex + direction + count) % count;
  updateGallery();
}

byId("previous-photo").addEventListener("click", () => turnPhoto(-1));
byId("next-photo").addEventListener("click", () => turnPhoto(1));
galleryPortrait.addEventListener("click", () => {
  const start = characters.slice(0, characterIndex)
    .reduce((count, character) => count + character.images.length, photoIndex);
  imagePreview.open(galleryPhotos, start, galleryPortrait);
});
updateGallery();

const music = content.music;
const tracks = (music.tracks || []).filter(track => track?.src);
if (!tracks.length && music.src) tracks.push({ src: music.src, title: music.title });
const trackPicker = byId("music-track");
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
setText("music-title", "Music · No track added yet");
byId("music-settings").hidden = !tracks.length;
for (const [index, track] of tracks.entries()) {
  trackPicker.add(new Option(track.title || "Track " + (index + 1), String(index)));
}
trackPicker.hidden = byId("music-track-label").hidden = tracks.length < 2;

if (tracks.length) {
  function selectTrack(index) {
    audio.src = tracks[index].src;
    const track = tracks[index];
    setText("music-title", track.title || "Track " + (index + 1));
    byId("music-credit").hidden = !(track.credit && track.source && track.license);
    byId("music-source").href = track.source || "";
    byId("music-source").textContent = track.credit || "";
    byId("music-license").href = track.license || "";
    byId("music-license").textContent = track.licenseName || "License";
  }
  selectTrack(0);
  audio.volume = Math.max(0, Math.min(1, music.volume ?? 0.45));
  audio.loop = Boolean(music.loop);
  volume.value = audio.volume;
  loop.checked = audio.loop;

  const syncMusic = () => {
    const playing = !audio.paused && !audio.ended && !audio.error;
    const icon = byId("music-icon");
    const symbol = playing ? "Ⅱ" : "♪";
    if (icon.textContent !== symbol && !reducedMotion.matches) {
      icon.animate([{ opacity: .4, scale: .85 }, { opacity: 1, scale: 1 }], { duration: 215, easing: "ease-out" });
    }
    icon.textContent = symbol;
    musicToggle.setAttribute("aria-label", playing ? "Music controls, playing" : "Music controls");
    play.textContent = playing ? "Pause" : "Play";
  };

  const showMusicError = () => {
    setText("music-message", "The audio file could not be played.");
    syncMusic();
  };

  async function playSelectedTrack() {
    setText("music-message", "");
    try {
      await audio.play();
    } catch (error) {
      if (error.name !== "AbortError") showMusicError();
    }
  }

  function stopAutoplayRetry() {
    document.removeEventListener("click", retryAutoplay, true);
    document.removeEventListener("keydown", retryAutoplay, true);
  }

  function retryAutoplay(event) {
    if (!event.isTrusted || event.target === play || event.repeat
        || (event.type === "keydown" && !["Enter", " "].includes(event.key))) return;
    stopAutoplayRetry();
    if (audio.paused) playSelectedTrack();
  }

  document.addEventListener("click", retryAutoplay, true);
  document.addEventListener("keydown", retryAutoplay, true);
  audio.play().then(stopAutoplayRetry).catch((error) => {
    if (error.name !== "NotAllowedError" && error.name !== "AbortError") {
      stopAutoplayRetry();
      showMusicError();
    }
  });

  play.addEventListener("click", () => {
    stopAutoplayRetry();
    if (audio.paused) playSelectedTrack();
    else audio.pause();
  });
  trackPicker.addEventListener("change", () => {
    const playing = !audio.paused;
    selectTrack(Number(trackPicker.value));
    setText("music-message", "");
    syncMusic();
    if (playing) playSelectedTrack();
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
const dialoguePrompt = byId("dialogue-prompt");
const replay = byId("replay");
let lineIndex = 0;
let timer;
let phase = "ready";

replay.hidden = !lines.length;

function setScene(line = {}) {
  setText("dialogue-name", line.speaker || story.speaker || siteName);
  setImage(byId("scene-background"), line.background || story.background);
  const sprite = line.sprite ?? story.expressions?.[line.expression] ?? story.sprite;
  const sceneSprite = byId("scene-sprite");
  const changed = sceneSprite.getAttribute("src") !== sprite;
  setImage(sceneSprite, sprite, line.spriteAlt ?? story.spriteAlt);
  if (sprite && changed && !prologue.hidden && !reducedMotion.matches) {
    sceneSprite.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 250 });
  }
  byId("scene-placeholder").hidden = Boolean(sprite);
}

function revealLine() {
  clearInterval(timer);
  dialogueText.textContent = lines[lineIndex].text;
  dialogueLive.textContent = lines[lineIndex].text;
  dialogue.classList.remove("is-typing");
  dialogue.setAttribute("aria-label", lineIndex === lines.length - 1 ? "Enter the site" : "Next dialogue");
  phase = "revealed";
}

function typeLine() {
  setScene(lines[lineIndex]);
  dialoguePrompt.hidden = true;
  dialogueText.textContent = "";
  dialogueLive.textContent = "";
  if (reducedMotion.matches) {
    revealLine();
    return;
  }

  dialogue.classList.add("is-typing");
  dialogue.setAttribute("aria-label", "Reveal dialogue");
  dialogueText.animate([{ opacity: .35 }, { opacity: 1 }], { duration: 220 });
  phase = "typing";
  const letters = Array.from(lines[lineIndex].text);
  let count = 0;
  timer = setInterval(() => {
    count += 1;
    dialogueText.textContent = letters.slice(0, count).join("");
    if (count === letters.length) revealLine();
  }, 32);
}

function openPrologue() {
  if (!lines.length || !prologue.hidden) return;
  lineIndex = 0;
  phase = "ready";
  dialogueText.textContent = "";
  dialogueLive.textContent = "";
  dialoguePrompt.hidden = false;
  dialogue.setAttribute("aria-label", "Begin prologue");
  setScene();

  site.inert = true;
  site.hidden = false;
  document.documentElement.classList.add("prologue-active");
  prologue.hidden = false;
  prologue.scrollTop = 0;
  dialogue.focus({ preventScroll: true });
}

function finishPrologue() {
  if (phase === "leaving" || prologue.hidden) return;
  phase = "leaving";
  clearInterval(timer);
  prologue.classList.add("is-leaving");
  showTab(tabs[0], { updateAddress: false, immediate: true });
  if (window.location.hash && window.location.hash !== "#home") {
    window.history.replaceState(null, "", "#home");
  }
  window.scrollTo(0, 0);

  setTimeout(() => {
    prologue.hidden = true;
    prologue.classList.remove("is-leaving");
    dialogue.classList.remove("is-typing");
    document.documentElement.classList.remove("prologue-active");
    site.inert = false;
    document.querySelector(".front-link").focus({ preventScroll: true });
  }, reducedMotion.matches ? 0 : 290);
}

function advancePrologue() {
  if (phase === "ready") typeLine();
  else if (phase === "typing") revealLine();
  else if (phase === "revealed") {
    if (lineIndex === lines.length - 1) finishPrologue();
    else {
      lineIndex += 1;
      typeLine();
    }
  }
}

const skipPrologue = byId("skip");
prologue.addEventListener("click", (event) => {
  if (!skipPrologue.contains(event.target)) advancePrologue();
});
skipPrologue.addEventListener("click", finishPrologue);
replay.addEventListener("click", openPrologue);
document.addEventListener("keydown", (event) => {
  if (prologue.hidden) return;
  if (event.key === "Escape") finishPrologue();
  if (!["Enter", " "].includes(event.key) || event.target === skipPrologue) return;
  event.preventDefault();
  if (!event.repeat) advancePrologue();
});
reducedMotion.addEventListener("change", () => {
  if (reducedMotion.matches && !prologue.hidden && phase === "typing") revealLine();
});
if (lines.length) openPrologue();
else site.hidden = false;
