# Xiu

A monochrome personal site with its own visual novel entrance. The main site has a visual novel menu and four pages: Home, About Me, OC Gallery, Comms, and Doodle Room. Everything runs in the browser with plain HTML, CSS, and JavaScript.

## Edit the site

Open [content.js](content.js) on GitHub and click the pencil icon. Upload each new file to this repository first, then paste its path relative to `index.html`. Keep the quotes around text and the commas between entries. Paths are case-sensitive.

| What to change | Where to edit |
| --- | --- |
| Site name | Change `name`. It is used on Home, in the banner, and in the nameplates by default. |
| Home character | Upload the art and set `home.sprite` and `home.spriteAlt`. A transparent PNG or WebP works well. The site owner is Xiu; the featured OC is Xq. |
| Profile and status | Add paragraphs to `intro.bio`, change `intro.details` and `intro.status`, or upload a portrait and fill in `intro.portrait` and `intro.portraitAlt`. Set `intro.name` only if the profile nameplate should differ from the site name. |
| Decorative links | Edit `intro.socials`. Set each `url` to the destination and each `label` to its name for screen readers. Keep `url` empty for a placeholder. Change `image` to replace the object. |
| Commissions | Add images to `commissions.examples`. Add entries to `commissions.prices` with a `label`, `price`, and optional `details`. Use `availability`, `ordering`, `information`, and the optional contact fields for Information. Write the terms in `commissions.terms`. |
| OC Gallery | Copy an entry in `characters` to add a character. Edit its name, description, optional details, and images. Each image has a `src` and an `alt`. Use the original signed art. PNG, WebP, and animated GIF or WebP can be used. The first image is used as the thumbnail unless you set `thumbnail`. |
| Music | Upload MP3s to `assets/music/`. Add entries such as `{ src: "assets/music/track.mp3", title: "Track name" }` to `music.tracks`. Set `volume` (0 to 1) and `loop`. An empty list leaves the player in its no-track state. The temporary track is credited in [assets/music/CREDITS.md](assets/music/CREDITS.md). For a licensed replacement, also complete `credit`, `source`, `license`, and `licenseName`. |

## Change the prologue

Set the default `prologue.background`, `sprite`, and `spriteAlt`. Use PNG, WebP, GIF, or animated WebP for a sprite. Animations play directly in the browser at their original timing. Upload the original file and leave its extension correct. Set `speaker` if the default nameplate should differ from the site name.

Add one object to `prologue.lines` per dialogue line. Only `text` is required. A line can also set `speaker`, `background`, `sprite`, or `spriteAlt`. To reuse an expression, add a key and image path in `prologue.expressions` and use that key as the line's `expression`.

The prologue opens in a centered scene on every page load or reload. The site is visible through the blurred overlay and unavailable for interaction until the prologue closes. **Replay prologue** in the footer opens the same scene. Finishing or skipping it opens **Home**.

## Connect the private Doodle Room inbox

Drawing, undo/redo, and PNG export work immediately. To receive submissions:

1. In the site owner's [Formspree account](https://formspree.io/), create a form just for Xiu. Choose a [plan that accepts attachments](https://help.formspree.io/articles/building-your-form/file-uploads/) and keep submission storage enabled.
2. Keep the dashboard and its files private. Limit the form to your site's domain and enable the provider's spam filtering. The site sends an optional message and PNG as `multipart/form-data` with a honeypot field. If enabling a CAPTCHA mode, use one compatible with your AJAX setup and test it on the published page.
3. Copy only the public form ID from `https://formspree.io/f/FORM_ID` into `doodle.formId` in `content.js`. Never put passwords or API keys in this repository.
4. After publishing, send a message-only test and an image-only test to your own inbox. Review or delete them inside Formspree. The site does not publish inbox content.

Leave `formId` blank until the inbox is ready. The site reports a successful submission only after the provider confirms it. Use `doodle.palette` to edit the swatches.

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
