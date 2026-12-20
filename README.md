# Xiu

A monochrome personal site with its own visual novel entrance. The main site has a visual novel menu and four pages: Home, About Me, OC Gallery, Comms, and Doodle Room. GitHub Pages serves the site. Google Apps Script, Sheets, and Drive handle the optional public Doodle Wall.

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

## Ativar o mural público pelo celular

A Doodle Room usa um projeto próprio do Google Apps Script. Desenhos ficam numa pasta privada do Google Drive, e desenhos, mensagens e denúncias ficam em guias separadas de uma planilha privada. A galeria recebe apenas os dados públicos pelo script. Cada envio aceito aparece automaticamente.

1. Abra o [Google Apps Script](https://script.google.com/home) no Chrome, com a conta Google que será dona do mural. No menu **⋮**, marque **Para computador**. Se o editor ficar apertado, vire o celular na horizontal.
2. Toque em **Novo projeto**, dê o nome `Xiu Doodle Wall` e abra o arquivo padrão `Code.gs`. Copie todo o conteúdo do [Code.gs do Xiu](google-apps-script/Code.gs), substitua o código padrão e salve. Se o GitHub mostrar o código com números de linha, use **Raw** para copiar o texto puro.
3. Na lista de funções do editor, escolha **`setupXiuWall`** e toque em **Executar**. Revise e autorize o acesso a Planilhas e Drive na sua conta. Essa etapa cria a planilha e a pasta privadas uma vez. O **Registro de execução** mostra o link da planilha. Ela também aparece no seu Drive como **Xiu Doodle Wall**.
4. Toque em **Implantar → Nova implantação**. Escolha **Aplicativo da Web**, selecione **Executar como: eu** e **Quem pode acessar: qualquer pessoa**. Toque em **Implantar** e copie o endereço do aplicativo que termina em **`/exec`**. Se o acesso anônimo não estiver disponível na sua conta de escola ou trabalho, use uma conta Google que permita essa opção.
5. No GitHub, abra [content.js](content.js), toque no lápis e cole o endereço entre as aspas de `doodle.endpoint`. Toque em **Commit changes** na branch `main`. Você também pode enviar apenas a URL pública `/exec` para quem mantém o site fazer essa última edição. Após o GitHub Pages atualizar, abra a Doodle Room em uma guia anônima e envie um desenho e uma mensagem separadamente para testar.

A planilha e a pasta devem permanecer privadas. Os visitantes não precisam entrar em uma conta Google. Se mudar o código do Apps Script no futuro, use **Implantar → Gerenciar implantações → Editar → Nova versão** para manter o mesmo endereço. Se o domínio do site mudar, ajuste `XIU_ORIGIN` no início do script e publique uma nova versão.

### Denúncias e exclusão

As denúncias ficam na aba **Reports** da planilha. Para excluir um post, pausar envios ou bloquear reenvios idênticos de um PNG removido, abra [o painel do mural](https://meownii.github.io/Xiu/doodle-admin.html) e use o token da aba **Setup**. O token permanece na planilha privada. O painel é opcional e não participa da publicação.

O mural bloqueia links e frases abusivas conhecidas nas mensagens, aceita até 1.000 caracteres e valida o formato e o tamanho dos PNGs (até 512 KiB). O antispam inclui um campo-armadilha e limites por navegador e gerais. As denúncias não removem posts automaticamente. O filtro não classifica o que um desenho retrata. As planilhas e o Drive estão sujeitos às cotas do Apps Script.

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
