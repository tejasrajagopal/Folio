# Tejas Rajagopal — Portfolio

Personal portfolio of Tejas Rajagopal, brand-led generalist designer for fintech, AI and crypto.

A single static page with no build step:

- **Hero:** selected work orbits the name on a tilted 3D ring, which you can drag to spin and which flies in from the camera on load.
- **Statement:** a paragraph that reads in as you scroll, with a gradient wave passing through the letters.
- **Work:** every piece in its own proportions, filterable by All, Projects and Lab. A project opens its own page; a Lab piece opens in a lightbox.
- **Light and dark themes:** a toggle switches between them, with a short blur during the switch.
- **Small screens:** below 1024px wide, the orbit becomes a moving row of pictures; windows under 560px tall get the row too.

## Run locally

Any static file server works:

```sh
python3 -m http.server 8000
# open http://localhost:8000
```

Opening `index.html` directly from disk also mostly works, but a server is recommended so the fonts and images load reliably.

## Tuning

Open the page with `#tune` at the end of the URL, for example `http://localhost:8000/#tune`, to show the tuning panel. It controls the layout, cards, motion, intro, theme, responsive behaviour and more. Changes are saved in the browser and only apply while `#tune` is on; to ship a value, change its default in the `cfg` block of `index.html`. DialKit itself only loads with `#tune`, so visitors never download it.

## Structure

```
index.html   the whole page: markup, styles and script
fonts/       Jeju Myeongjo, Geist Mono and Geist Pixel (WOFF2, subset to Latin)
live/        the project pages' artwork, rebuilt in layers and animated: live.js runs it, live/<project>/scenes.js holds each tile's motion
works/       work images (WebP, 1280px)
vendor/      DialKit (tuning panel) and Lenis (smooth scroll)
404.html     real 404 page (stops every unknown URL returning the homepage)
robots.txt, sitemap.xml, llms.txt, favicon.svg, apple-touch-icon.png, og-image.jpg, og-video.mp4   search and sharing (the last two: node tools/share.cjs)
_headers     cache rules for Cloudflare
```

## Deploy

The site is plain static files, so it can be hosted on GitHub Pages, Vercel, Netlify or any static host. For GitHub Pages: Settings → Pages → deploy from the `main` branch, root folder.

## SEO

The head carries the description, canonical URL (`https://tejasrajagopal.com/`), Open Graph and Twitter tags, and a JSON-LD graph (WebSite, ProfilePage, Person, and the work as an ItemList). The subtitle, statement and work grid are also written into the initial HTML, so crawlers that don't run JavaScript still see them; the script then rebuilds them as before. If you change the name, subtitle, statement or works in `cfg`/`WORKS`, update the matching head tags, JSON-LD, initial HTML and `llms.txt` too.

## Working on the site

`index.html` is **built**: don't edit it by hand. The source is in `src/`:

- `src/index.html` — the page; lines like `@@include css/base.css@@` pull in the files below
- `src/css/` — `base.css` (shared), `desktop.css`, `phone.css`
- `src/js/` — `config` (settings), `state`, `favicon`, `cards`, `theme`, `apply`, `input`, `sections`, `case-view`,
  `orbit-gl` (the WebGL orbit), `frame` (the per-frame loop), `band` (the gradient band), `boot`.
  They are joined into one script in that order and share one scope.

After any change:

```
node build.mjs          # rebuild index.html from src/
node tests/smoke.cjs    # load it at desktop + phone sizes and check it (needs Playwright with Chromium)
```

The smoke test fails if `index.html` is out of date with `src/`, on any page error, on sideways scrolling, and on the
band, bars, filters, images and theme switch misbehaving.

### Moving case-study tiles

A project page's tiles animate when they are listed in `LIVE` in `src/js/project-view.js`; anything not listed stays a picture. Each scene
starts away from the design and ends on it exactly, then loops quietly from rest to rest, and stops while off screen. With reduced motion, or
if a file fails to load, visitors get the still from `works/<project>/`. To change a tile, edit its entry in `live/<project>/scenes.js`
(times in ms, distances in the design's own pixels); to turn one off, take its number out of `LIVE` and rebuild. All five boards, including
Cotravelin and Onli (not on the site yet), can be seen at `prototypes/case-motion/`.

Each board moves in character, stated in the first lines of its `scenes.js`, and each tile has one idea, stated above its scene. Avant is a vault
(a piece travels in, locks, everything waits). River is calm water with something alive in it (uneven gusts, rings that spread and fade). Nyuway
is a guard in the dark (light moves only when something happens; a secret that shows is covered). Cotravelin is a few friends on a trip, in paper
(pulled, stuck and unstuck by hand). Onli is people levelling up (whole-pixel steps, one joke at a time). A new tile should have a cause, an
effect and a pause; `Live.move` has the timing for it (`land`, `knock`, `blink`, `gust`, …).

Three helpers in `live/live.js` do most of it: `s.frame((seconds, rest) => …)` draws every frame, `s.rig(layer, point)` moves a layer from there,
and `s.puppet({ box, parts })` moves parts of a photo (a head, a hand, a swinging box) about their own joints without cutting them out. Keep a
puppet's turns small, a few degrees at most, or the picture around it bends.

Four tiles are drawn on the graphics card. River 03 (the agent's orb) and 04 (its small copy) are a 3D orb, and River 05 is water: each is a
short shader in `live/river/scenes.js`, run with `s.shade(box, code, { name: 'layer' })`, which gives back `draw({ uniform: value })`. Avant 02 is a
real 3D model: edit `tools/monitor/monitor.mjs`, then rebuild `live/avant/monitor.js` with the command at the top of that file (three.js, about
140 KB compressed, loaded only when that tile is near the screen). Without WebGL, visitors get the still.

Nyuway tiles 04, 05, 08 and 16 play clips cut from the project's own motion files (`live/nyuway/*.mp4`: silent, about 2.6 MB together,
already laid over the design's background). In a scene, `s.clip('name', { loop: seconds, twin: true })` plays a clip once, then repeats it from
`loop`; `twin` keeps a second player ready so a full-size clip repeats without a pause. Browsers that refuse to play video show the still.

## Spacing

One scale, base 4 (mostly steps of 8), as CSS variables in `src/css/base.css`. Every layout gap, padding and margin uses a
token; raw pixels only for hairline nudges, hit areas and decorative offsets.

| Token | px | Use |
| --- | --- | --- |
| `--s-1` | 4 | Inside a control; bar padding; icon ↔ label |
| `--s-2` | 8 | Small label ↔ what it labels (phones) |
| `--s-3` | 12 | Label ↔ content ("5+ years working at" ↔ logos) |
| `--s-4` | 16 | Inside a group (heading ↔ text); page edge on phones; image gutter |
| `--s-5` | 24 | Between items in a group (mark ↔ name, image ↔ title, nav links); bar ↔ screen edge |
| `--s-6` | 32 | Between sub-groups; group gaps on phones |
| `--s-7` | 48 | Between groups (hero: identity ↔ proof ↔ action) |
| `--s-8` | 64 | Between blocks of a section; top padding under a bar |
| `--s-9` | 96 | Between sections; end of page |

Rules:
1. The gap between groups is at least 2× the gaps inside them — proximity is what shows hierarchy.
2. Measure to what you see: trim text line-height where it makes a gap look bigger than it is. Targets for the visible gap
   between letters: heading → its text ≈ 12–14; label → its content ≈ 10–14; between groups 48 (desktop) / 32–36 (phone).
   Paragraphs use line-height 1.3–1.4; single-line display type 1.08; the UI face (Google Sans Code) is always −0.03em.
3. Phones step group gaps down one size (48 → 32, 24 → 16); never invent a value between steps.
4. The primary action gets the most room: 64 above Get in touch on desktop, 48 on phones (one step more than the other groups),
   so it isn't read as part of the logo row.
5. Padding (inside a box) is set before margin (between boxes), and a label sits closer to its own picture than to the box's
   edge: tile image → title 16 (desktop) / 12 (phone), inside 24-ish tile padding.
6. A cue sits next to what it points to: on phones "Scroll down for works" sits at the foot of its screen, right above the work,
   its line 16 above it, rather than floating halfway between the statement and the work.
(After the Webflow guide to element spacing: proximity groups things, more space means more importance, padding before margin.)

## Design tokens

All in `src/css/tokens.css`, in two layers. Components use **semantic** tokens only; dark mode swaps the semantic layer.

**Primitives** (raw values)
- Neutrals: `--neutral-0` #fff · `-50` · `-100` #ececec · `-200` #d9d9d9 · `-300` · `-500` #7a766f · `-700` · `-800` #2a2a2a · `-850` · `-900` #141414 · `-950` #0f0f0f · `-1000` #000; `--paper` #f0eee9 (dark-mode text), `--paper-500`
- Brand (fire): `--ember-700` #B81D02 · `--ember-600` #DE3206 · `--orange-500` #F94C0D (the brand orange) · `--orange-400` #FF6A24 · `--orange-300` #FF8A4C · `--orange-200` #FFA67A. Components use `--fire-1`…`--fire-5` (coolest → hottest; dark mode runs one step hotter), `--gradient-brand` and `--blaze` (animated flames for text).
- Type: `--font-display` Faculty Glyphic · `--font-body` Google Sans Flex · `--font-ui` Google Sans Code · `--font-label` Geist Pixel; sizes `--text-xs` 12 · `sm` 14 · `md` 16 · `lg` 18 · `xl` 20 · `2xl` 24 · `3xl` 34 · `4xl` 40 · `display` 45
- Shape and time: `--radius-sm` 4 · `md` 8 · `lg` 12 · `full`; `--dur-instant` 100 · `fast` 150 · `base` 250 · `slow` 500 ms; easing `--ease-out-expo`, `--ease-out-quad`, `--ease-in-out-cubic`

**Semantic** (light → dark)
| Token | Light | Dark | Use |
| --- | --- | --- | --- |
| `--color-bg` | neutral-0 | neutral-950 | the page |
| `--color-surface` | neutral-0 | neutral-900 | bars, panels |
| `--color-text` | neutral-900 | paper | text, icons |
| `--color-text-muted` | text 70% | text 70% | secondary text |
| `--color-text-subtle` | neutral-500 | paper-500 | hints, captions |
| `--color-border` | neutral-200 | neutral-800 | tile, image and control edges |
| `--color-border-subtle` | neutral-100 | neutral-850 | quiet dividers |
| `--color-grid-line` | text 16% | text 14% | grid rules |
| `--color-accent` | orange-500 | orange-500 | the orange edge on the main button |
| `--color-action` / `--color-on-action` | black / white | paper / neutral-950 | the main button (inverts in dark) |
| `--shadow-bar`, `--shadow-control` | | stronger | floating bars, small controls |

## Grid, breakpoints and the styleguide

- **Breakpoints:** phone < 700px · tablet 700–1023px (the phone layout, work two to a row) · desktop ≥ 1024px (the orbit layout; the switch is `Mobile.breakpoint` in `src/js/config.js`, and CSS keys off `html.m-list`).
- **Grid:** 12 columns on desktop, 8 on tablet, 4 on phones, 16px gutter and margin (`--grid-columns`, `--grid-gutter`, `--grid-margin`). Add `?grid` to the URL to see the columns.
- **Styleguide:** `/styleguide.html` (built from `src/styleguide.html`, not linked, not indexed) shows every token and component in its states, in light and dark, rendered from the site's own CSS so it never drifts.
