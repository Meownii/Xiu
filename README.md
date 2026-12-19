# Xiu

A monochrome personal site with its own visual novel entrance. The main site has a visual novel menu and four pages: Home, About Me, OC Gallery, Comms, and Doodle Room. GitHub Pages serves the site. An optional Cloudflare Worker and D1 database handle doodle submissions.

## Edit the site

Open [content.js](content.js) on GitHub and click the pencil icon. Upload each new file to this repository first, then paste its path relative to `index.html`. Keep the quotes around text and the commas between entries. Paths are case-sensitive.

| What to change | Where to edit |
| --- | --- |
| Site name | Change `name`. It is used on Home, in the banner, and in the nameplates by default. |
| Home character | Upload the art and set `home.sprite` and `home.spriteAlt`. Leave `home.sprite` blank to center the menu. Set `home.spriteSize` (for example, `88%`) and `home.spritePosition` (for example, `center bottom`). A transparent PNG, WebP, or GIF works well. The site owner is Xiu; the featured OC is Xq. |
| Profile and status | Add paragraphs to `intro.bio`, change `intro.details` and `intro.status`, or upload a portrait and fill in `intro.portrait` and `intro.portraitAlt`. Set `intro.name` only if the profile nameplate should differ from the site name. |
| Decorative links | Edit `intro.socials`. Set each `url` to the destination and each `label` to its name for screen readers. Keep `url` empty for a placeholder. Change `image` to replace the object. |
| Commissions | Add images to `commissions.examples`. Add entries to `commissions.prices` with a `label`, `price`, and optional `details`. Use `availability`, `ordering`, `information`, and the optional contact fields for Information. Write the terms in `commissions.terms`. |
| OC Gallery | Copy an entry in `characters` to add a character. Edit its name, description, optional details, and images. Each image has a `src` and an `alt`. Use the original signed art. PNG, WebP, and animated GIF or WebP can be used. The first image is used as the thumbnail unless you set `thumbnail`. |
| Music | Upload MP3s to `assets/music/`. Add entries such as `{ src: "assets/music/track.mp3", title: "Track name" }` to `music.tracks`. Set `volume` (0 to 1) and `loop`. The player tries to start on entry and tries again on the first click, tap, Enter, or Space if playback is blocked. An empty list leaves the player in its no-track state. The temporary track is credited in [assets/music/CREDITS.md](assets/music/CREDITS.md). For a licensed replacement, also complete `credit`, `source`, `license`, and `licenseName`. |

## Change the prologue

Set the default `prologue.background`, `sprite`, and `spriteAlt`. Use an empty `sprite` to hide the sample art globally, or on an individual line to clear it for that line. Use PNG, WebP, GIF, or animated WebP for a sprite. Animations play directly in the browser at their original timing. Upload the original file and leave its extension correct. Set `speaker` if the default nameplate should differ from the site name.

Add one object to `prologue.lines` per dialogue line. Only `text` is required. A line can also set `speaker`, `background`, `sprite`, or `spriteAlt`. To reuse an expression, add a key and image path in `prologue.expressions` and use that key as the line's `expression`.

The prologue opens in a centered scene on every page load or reload. The site is visible through the blurred overlay and unavailable for interaction until the prologue closes. **Replay prologue** in the footer opens the same scene. Click or tap the scene or the dimmed area, or press Enter or Space, to begin, complete, and advance. **Skip** opens **Home** immediately, as does finishing the last line.

## Enable shared doodle submissions

Drawing and saving PNGs work with or without an online service. Color wheel history lasts for the current visit. Doodles and text messages are submitted independently and stored separately. For the private review queue and public **Doodle Gallery**, deploy the included Worker in the site owner's Cloudflare account. GitHub Pages continues to host the frontend.

1. In a local copy of this repository, open the `backend` folder in your terminal and run `npx wrangler login`.
2. Run `npx wrangler d1 create xiu-doodles`. Copy the returned database ID into `database_id` in [backend/wrangler.toml](backend/wrangler.toml). If you move GitHub accounts or change domains, update `SITE_ORIGIN` to the published site's origin without a path or trailing slash.
3. Run `npx wrangler d1 migrations apply xiu-doodles --remote`, then `npx wrangler deploy` and `npx wrangler secret put ADMIN_TOKEN`. Generate a long random token with a password manager and keep it there. Use the same Worker name for both commands and deployment.
4. Copy the Worker HTTPS URL printed by the deploy command and paste it into `doodle.endpoint` in [content.js](content.js) and publish this change. This URL is public. Keep the moderation token out of source files, GitHub commits, and visitor links.
5. Send a test doodle and a separate message from the published site. Open `doodle-admin.html` under the same published URL, sign in with the moderation token, and approve both tests using the Type filter. Check that it appears in a second browser, then delete the test if desired.

The moderation page lists pending and approved submissions for each type. The public Community messages section appears only when a message is approved. Owners can keep messages private by leaving them pending. If upgrading an existing Worker, apply the new D1 migration before redeploying it. Legacy combined captions move to the pending message queue. Approve only images and messages you want to make public. Use **Delete** to remove a submission permanently and **Pause submissions** to stop new entries while leaving the approved gallery visible. Doodles are anonymous and accept up to 1,000 message characters and a PNG of up to 512 KiB. The service limits each network address to three submission attempts per 10-minute window and keeps rotating fingerprints for rate limiting. Rotate the moderation token with `npx wrangler secret put ADMIN_TOKEN` if needed.

Keep `doodle.endpoint` blank until the Worker is ready. The public site states when online sending is unavailable. Update `doodle.palette` to customize the swatches.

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
