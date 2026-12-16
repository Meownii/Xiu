# Xiu

A compact monochrome Carrd with Intro, Comms, OC Gallery, a visual novel prologue, and a music control. Open `index.html` to preview. The site uses plain HTML, CSS, and JavaScript.

## Edit the site

Open [content.js](content.js) on GitHub and click the pencil icon. Edit the text inside the quotes and keep commas between entries. Upload new assets first, then use their paths relative to `index.html`. GitHub Pages treats uppercase and lowercase letters in filenames as different.

| To change | Edit in `content.js` |
| --- | --- |
| Introduction and status | Change `intro.bio`, `intro.details`, or `intro.status`. |
| Banner or portrait | Change `intro.banner` or `intro.portrait`. Describe your portrait in `intro.portraitAlt`. |
| Social links | Fill in a `url` in `intro.socials`. Set `label` to the destination name for screen readers. `image` is the decorative link graphic. Leave `url` blank for a placeholder. |
| Availability, ordering, and terms | Fill in `commissions.availability`, `ordering`, and `terms`. Use `contactText` and `contactUrl` to add contact information. |
| Art examples and prices | Fill in an entry in `commissions.examples` with its `image`, `alt`, `label`, and `price`. Empty entries display blank frames. |
| Characters | Fill in a slot in `characters` or copy one to add a new character. Each image has a `src` and an `alt`. The first image is the thumbnail unless you set a different `thumbnail` path. Images become clickable to enlarge once you add them. |
| Visual novel | Add a transparent PNG or WebP path to `prologue.sprite` when the character is ready. Set `spriteAlt` and edit the lines in `prologue.lines`. |
| Music | Upload an MP3 to `assets/music/` and enter its path in `music.src`. You can also set the title, volume from 0 to 1, and whether the track loops. |

The original WebP decorations supplied for this site are bundled in `assets/source/`. EB Garamond and UnifrakturMaguntia are bundled under the SIL Open Font License, with license files in `assets/fonts/`.

## Image viewer

The profile portrait, commission examples, and OC art open in a lightbox. Use +, −, or pinch to zoom. Drag a zoomed picture to see its edges. Use the arrows to browse a set.

For extra content images in the HTML, wrap the image in a button with `data-preview` and an accessible label. Buttons with the same nonempty `data-preview` value are grouped. Add an optional `data-caption` on the button.

## Publish

Save changes to `main`. The GitHub Pages publishing source is **main / (root)**. Follow the deployment in **Actions**, then open [https://meownii.github.io/Xiu/](https://meownii.github.io/Xiu/).

Created by Meownii.
