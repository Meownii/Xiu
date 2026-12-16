/* Edit the text between quotes. Keep file paths relative to index.html. */
window.XIU_CONTENT = {
  // Language of the editable copy (for example, "en" or "pt-BR").
  language: "la",
  intro: {
    banner: "assets/images/cathedral.webp",
    portrait: "assets/images/portrait.webp",
    portraitAlt: "Anonymous figure in a dark lace veil",
    bio: "Sub nocte tacita, inter umbras et silentium, memoria manet. In tenebris lux invenitur.",
    details: "Inter folia sicca, vestigia temporis latent.",
    status: "Nox quieta est, et pluvia ad fenestram cadit."
  },

  // Add a price or a real contact link only after receiving the final details.
  commissions: {
    availability: "Tempus nondum advenit.",
    ordering: "Vestigia artis in foliis servantur. Inter lineas imago paulatim nascitur.",
    terms: "Verba pacta inter partes servantur.",
    contactText: "Verba per silentium mittuntur.",
    contactUrl: "",
    examples: [
      { image: "assets/images/roses.webp", alt: "Placeholder study of roses on velvet", label: "Forma et umbra", price: "" },
      { image: "assets/images/ruins.webp", alt: "Placeholder study of Gothic stonework in fog", label: "Lux et lapis", price: "" }
    ]
  },

  // Duplicate an entry to add a character. Each entry can have multiple images.
  // The first image is the thumbnail. An optional thumbnail path can override it.
  characters: [
    {
      name: "Imago I",
      description: "Sub velo tenui, forma tacita manet.",
      images: [{ src: "assets/characters/plate-1.webp", alt: "Anonymous veiled silhouette in profile" }]
    },
    {
      name: "Imago II",
      description: "Inter lumen et umbram, figura lente apparet.",
      images: [{ src: "assets/characters/plate-2.webp", alt: "Anonymous silhouette with a high collar" }]
    },
    {
      name: "Imago III",
      description: "In margine folii, vestigium noctis residet.",
      images: [{ src: "assets/characters/plate-3.webp", alt: "Anonymous silhouette seen from behind" }]
    }
  ],

  prologue: {
    background: "assets/images/ruins.webp",
    sprite: "assets/characters/prologue.webp",
    spriteAlt: "Anonymous silhouette in a Victorian veil",
    lines: [
      "Silentium inter umbras manet…",
      "Sub luce lunae, omnia mutantur.",
      "Memoria temporis numquam evanescit."
    ]
  },

  // Upload an MP3 to assets/music, then add its path here.
  music: { src: "", title: "", volume: 0.45, loop: true }
};
