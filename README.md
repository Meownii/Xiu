# Xiu

A personal site with three tabs, a visual novel prologue, and a compact music control. Open `index.html` to preview it. The site uses plain HTML, CSS, and JavaScript and runs without a build step.

## Edit the site

Open [content.js](content.js) on GitHub and click the pencil icon. Change the text inside the quotes and keep the commas between entries. Upload new images and audio first, then use their relative paths (for example, `assets/images/portrait.webp`). GitHub Pages treats uppercase and lowercase letters in filenames as different.

| To change | Edit in `content.js` |
| --- | --- |
| Status on the Intro tab | Change `intro.status`. Use a short sentence or two. |
| Introduction and personal information | Change `intro.bio` and `intro.details`. |
| Banner or portrait | Change `intro.banner` or `intro.portrait`. Update `intro.portraitAlt` to describe the image. |
| Commissions | Change `commissions.availability`, `ordering`, `terms`, and `contactText`. Add a website URL or a `mailto:` link in `contactUrl` when ready. |
| Art examples and prices | Copy an entry in `commissions.examples`. Add the image path, a short description in `alt`, a label, and the price. Keep `price` empty while prices are pending. |
| Characters | Copy a full entry in `characters`. Change the name and description, then edit its `images` list. Each image has a `src` and an `alt`. The first image is used as the thumbnail unless you add a `thumbnail` path. Delete an entry to remove the character. |
| Visual novel | Change `prologue.background`, `prologue.sprite`, `spriteAlt`, and the short sentences in `prologue.lines`. A transparent WebP or PNG works best for the sprite. |
| Music | Upload an MP3 to `assets/music/`. Add that path to `music.src`, give the track a `title`, and set `volume` (0 to 1) and `loop` (true or false). Leave `src` empty to show the music control without a track. |

Save changes to `main` when ready. The bundled Latin copy, example images, and anonymous portraits are placeholders. Change `language` at the top of `content.js` to match your copy (for example, `"en"` or `"pt-BR"`).

## Publish with GitHub Pages

1. Open the repository’s **Settings → Pages**.
2. Choose **Deploy from a branch** under **Build and deployment**.
3. Choose **main** and **/(root)**, then click **Save**.
4. Wait for the Pages deployment in **Actions**. Open the site link shown in **Settings → Pages**.

For this repository, the expected address is [https://meownii.github.io/Xiu/](https://meownii.github.io/Xiu/).

## Assets

The temporary photographs, illustrations, and sprite were generated for this project. The corner engravings, lace, bow, divider, and grain were drawn for the site. Attached reference images informed the design and are separate from the project assets. EB Garamond and UnifrakturMaguntia are bundled under the SIL Open Font License. See the two license files in `assets/fonts/`.

Created by Meownii.
