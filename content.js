/* Change editable text and relative file paths here. */
window.XIU_CONTENT = {
  language: "en",
  name: "Xiu",
  intro: {
    banner: "assets/source/ink-wash.webp",
    portrait: "",
    portraitAlt: "",
    bio: [
      "Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua.",
      "Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat."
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
    terms: "",
    contactText: "",
    contactUrl: "",
    examples: [
      { image: "", alt: "", label: "", price: "" },
      { image: "", alt: "", label: "", price: "" }
    ]
  },

  // Fill a portrait slot or copy an entry to add another character.
  // Leave images empty until the character's art is ready.
  characters: [
    { name: "OC name", description: "Insert description here.", images: [] },
    { name: "OC name", description: "Insert description here.", images: [] },
    { name: "OC name", description: "Insert description here.", images: [] }
  ],

  prologue: {
    background: "assets/source/forest.webp",
    speaker: "",
    sprite: "",
    spriteAlt: "",
    expressions: {},
    lines: [{ text: "Insert dialogue here." }]
  },

  // Leave src empty for the system cursor. Omit hotspot to use the CUR file's hotspot.
  cursors: {
    normal: { src: "", hotspot: [0, 0] },
    interactive: { src: "", hotspot: [0, 0] },
    zoom: { src: "" },
    drag: { src: "" }
  },

  music: { src: "", title: "", volume: 0.45, loop: true }
};
