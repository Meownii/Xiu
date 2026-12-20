/* Change editable text and relative file paths here. */
window.XIU_CONTENT = {
  language: "en",
  name: "Xiu",
  // Leave sprite empty to center the menu. Transparent PNG, WebP or GIF works here.
  home: { sprite: "", spriteAlt: "", spriteSize: "88%", spritePosition: "center bottom" },
  intro: {
    banner: "assets/theme/dark-florals.webp",
    portrait: "",
    portraitAlt: "",
    bio: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris."
    ],
    details: "Lorem ipsum · Dolor sit amet",
    status: "Insert status here.",
    socials: [
      { image: "assets/source/chess-table.webp", label: "Chess table", scale: 1.12, url: "" },
      { image: "assets/source/cards-and-clock.webp", label: "Cards and pocket watch", scale: 1.63, url: "" },
      { image: "assets/source/dark-roses.webp", label: "Rose bouquet", scale: 1, url: "" }
    ]
  },

  commissions: {
    availability: "",
    ordering: "",
    information: "",
    prices: [], // Each entry: { label: "", price: "", details: "" }
    terms: "",
    contactText: "",
    contactUrl: "",
    examples: [
      { image: "", alt: "", label: "", price: "" },
      { image: "", alt: "", label: "", price: "" }
    ]
  },

  // Keep all illustrations of Xq in this character's images list.
  characters: [{
    name: "Xq",
    description: "Insert description here.",
    details: "",
    images: [
      { src: "assets/xq/winter-lantern.webp", alt: "Xq holding a lantern in falling snow" },
      { src: "assets/xq/animated-duo.gif", alt: "Animated illustration of two characters in gothic outfits" },
      { src: "assets/xq/rose-portrait.webp", alt: "Xq portrait with floral motifs and the artist’s signature" },
      { src: "assets/xq/top-hat.webp", alt: "Two characters in dark outfits with a tablet" },
      { src: "assets/xq/tea-table.webp", alt: "Illustration of two characters at a tea table" },
      { src: "assets/xq/chibi-ink.webp", alt: "Black-and-white chibi drawing of Xq" },
      { src: "assets/xq/colour-duo.webp", alt: "Two characters surrounded by colorful doodles" },
      { src: "assets/xq/peaked-cap.webp", alt: "Red-and-black illustration with a peaked cap" },
      { src: "assets/xq/full-body-sketch.webp", alt: "Full-body sketch of Xq in black clothing" },
      { src: "assets/xq/wink-sketch.webp", alt: "Sketch of Xq winking" },
      { src: "assets/xq/chibi-sitting.webp", alt: "Seated chibi drawing of Xq" },
      { src: "assets/xq/hand-in-hand.webp", alt: "Illustration of two characters holding hands" }
    ]
  }],

  // Set sprite to "" to hide the provisional art. Each line can override it.
  prologue: {
    background: "assets/theme/cathedral.webp",
    speaker: "Xq",
    sprite: "assets/xq/full-body-sketch.webp",
    spriteAlt: "Full-body drawing of Xq",
    expressions: { animatedDuo: "assets/xq/animated-duo.gif" },
    lines: [{ text: "Insert dialogue here." }]
  },

  // Paste the Xiu Apps Script web app URL ending in /exec. Keep private credentials elsewhere.
  doodle: {
    endpoint: "https://script.google.com/macros/s/AKfycbzJX9ClYnkja7hwrqWZsW5DF-dupYJQ6eazDXG67EV8vFu010QAaoK7WlE6qha7KC8E/exec",
    palette: ["#181818", "#777777", "#ffffff", "#7b182e", "#ce3652", "#f886a4", "#fc9a63",
      "#ffcd55", "#72ad66", "#44c997", "#157f88", "#56c8e5", "#4f72ce", "#8252be", "#e7b5f2", "#a76b4c"]
  },

  // Leave src empty for the system cursor. Omit hotspot to use the CUR file's hotspot.
  cursors: {
    normal: { src: "", hotspot: [0, 0] },
    interactive: { src: "", hotspot: [0, 0] },
    zoom: { src: "" },
    drag: { src: "" }
  },

  music: {
    tracks: [{
      src: "assets/music/gymnopedie-1.mp3",
      title: "Gymnopédie No. 1",
      credit: "Kevin MacLeod · Erik Satie",
      source: "https://incompetech.com/music/royalty-free/index.html?isrc=USUAN1100787",
      license: "https://creativecommons.org/licenses/by/3.0/",
      licenseName: "CC BY 3.0"
    }],
    volume: 0.38, loop: true
  }
};
