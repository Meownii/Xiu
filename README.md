# Xiu

A monochrome personal site with its own visual novel entrance. The main site has a visual novel menu and four pages: Home, About Me, OC Gallery, and Comms. Everything runs in the browser with plain HTML, CSS, and JavaScript.

## Edit the site

Open [content.js](content.js) on GitHub and click the pencil icon. Upload each new file to this repository first, then paste its path relative to `index.html`. Keep the quotes around text and the commas between entries. Paths are case-sensitive.

| What to change | Where to edit |
| --- | --- |
| Site name | Change `name`. It is used on Home, in the banner, and in the nameplates by default. |
| Home character | Upload the art and set `home.sprite` and `home.spriteAlt`. A transparent PNG or WebP works well. |
| Profile and status | Add paragraphs to `intro.bio`, change `intro.details` and `intro.status`, or upload a portrait and fill in `intro.portrait` and `intro.portraitAlt`. Set `intro.name` only if the profile nameplate should differ from the site name. |
| Decorative links | Edit `intro.socials`. Set each `url` to the destination and each `label` to its name for screen readers. Keep `url` empty for a placeholder. Change `image` to replace the object. |
| Commissions | Add images to `commissions.examples`. Add entries to `commissions.prices` with a `label`, `price`, and optional `details`. Use `availability`, `ordering`, `information`, and the optional contact fields for Information. Write the terms in `commissions.terms`. |
| OC Gallery | Copy an entry in `characters` to add a character. Edit its name, description, optional details, and images. Each image has a `src` and an `alt`. The first image is used as the thumbnail unless you set `thumbnail`. |
| Music | Upload MP3s to `assets/music/`. Add entries such as `{ src: "assets/music/track.mp3", title: "Track name" }` to `music.tracks`. Set `volume` (0 to 1) and `loop`. An empty list leaves the player in its no-track state. |

## Change the prologue

Set the default `prologue.background`, `sprite`, and `spriteAlt`. Use a transparent WebP or PNG for a sprite. Set `speaker` if the default nameplate should differ from the site name.

Add one object to `prologue.lines` per dialogue line. Only `text` is required. A line can also set `speaker`, `background`, `sprite`, or `spriteAlt`. To reuse an expression, add a key and image path in `prologue.expressions` and use that key as the line's `expression`.

The prologue opens in a centered scene on every page load or reload. The site is visible through the blurred overlay and unavailable for interaction until the prologue closes. **Replay prologue** in the footer opens the same scene. Finishing or skipping it opens **Home**.

## Add custom cursors

Upload transparent PNG or CUR files to `assets/cursors/`. Use 32 × 32 px for broad compatibility. 48 × 48 px is also an option to test.

- Fill in `cursors.normal.src` and `cursors.interactive.src` for the normal and clickable states.
- Optionally set `cursors.zoom.src` and `cursors.drag.src` for image interactions.
- Set `hotspot: [x, y]` in pixels measured from the upper-left corner. Omit `hotspot` to use the cursor file’s own hotspot where supported.
- Leave `src` empty to keep the browser cursor. These settings apply only to fine pointer devices with hover.
- Adding the Blackheart set requires the creator’s permission and a link credit. See the [set page](https://www.rw-designer.com/cursor-set/blackheartkmd).

## Artwork and the menu

Commission examples are the artwork gallery for now. Keep them in `commissions.examples` so a separate gallery can reuse that collection later. A new page can join the menu by adding its section, a top tab whose `aria-controls` matches the section ID, and a final menu link to that ID.

## Image viewer

The profile portrait, commission examples, and OC art open in a lightbox. Use +, −, or pinch to zoom. Drag a zoomed picture to see its edges. Use the arrows to browse a set.

For an additional content image in HTML, use a button with `data-preview` and an accessible label. Buttons with the same nonempty `data-preview` value are grouped. Add an optional `data-caption`.

## Publish

Save changes to `main`. Follow the GitHub Pages deployment under **Actions**, then open [https://meownii.github.io/Xiu/](https://meownii.github.io/Xiu/).

The supplied WebP decorations are in `assets/source/`. M PLUS Rounded 1c, EB Garamond, and UnifrakturMaguntia are bundled under the SIL Open Font License. See `assets/fonts/` for license files.

Created by Meownii.
