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

## Enable the public Doodle Wall

The wall publishes drawings and text messages separately as soon as they are saved to D1. Drawing and PNG download also work offline. GitHub Pages hosts the site, and the Cloudflare Worker is the separate service that saves and reads posts.

Open the `backend` folder in a local copy of this repository. Run the following in a terminal with Node.js. The first deployment provisions the `xiu-doodles` database in the signed-in Cloudflare account.

```sh
npx wrangler@4 login
npx wrangler@4 deploy
npx wrangler@4 d1 migrations apply DB --remote
node -e "console.log(require('node:crypto').randomBytes(32).toString('hex'))" | npx wrangler@4 secret put RATE_LIMIT_KEY
```

Copy the public HTTPS Worker URL from the deploy output into `doodle.endpoint` in [content.js](content.js), then publish the site. Test by posting a drawing and a message separately and opening the wall in another browser. If the site's domain changes, update `SITE_ORIGIN` in the Worker configuration to the new origin without a path.

For an existing deployment, keep the original database binding and apply the new migration before redeploying. Posts already public stay public. Entries from the former private queue stay private in D1 because they were submitted under different terms. They are not shown by the wall or its management page.

### Optional owner controls

To enable management, run `npx wrangler@4 secret put ADMIN_TOKEN` with a strong password-manager token. Visit `doodle-admin.html` on the same site and sign in with this token. Use **Reported** to find flagged posts, **Delete** to remove a post, **Delete and block copy** to also reject exact copies of a drawing file, or **Pause submissions** to stop new posts while leaving the wall visible. Keep both secrets out of source files, commits, and links.

Visitors can report either type of post without signing in. Reports are private and do not hide posts automatically. The service caps each address at three posting attempts and five reports per ten-minute window, with no raw IP addresses stored. It validates PNG structure and size (512 KiB), blocks known abusive phrases and links in messages, and accepts up to 1,000 characters. To add site-specific phrases, set a comma-separated `BLOCKED_TERMS` in [backend/wrangler.toml](backend/wrangler.toml). The service checks drawing files, but does not classify what an image depicts.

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
