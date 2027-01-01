# Tejas Rajagopal — Portfolio

Personal portfolio of Tejas Rajagopal, brand-led generalist designer for fintech, AI and crypto.

A single static page with no build step:

- **Hero:** selected work orbits the name on a tilted 3D ring, which you can drag to spin and which flies in from the camera on load.
- **Statement:** a paragraph that reads in as you scroll, with a gradient wave passing through the letters.
- **Work:** every piece in its own proportions, in equal frames with the square and upright pictures spread among the wide ones, filterable by All, Projects and Lab. A project opens over the page at its own address, `/work/<project>`, which is also a page by itself (`src/project.html`; the text is in `PROJECT_INFO` in `src/js/config.js`, the picture descriptions in `src/js/project-gallery.js`); a Lab tile opens in a lightbox. Three Lab tiles open something live, full screen (`LIVE` in `src/js/config.js`; pages in `lab/` and `prototypes/silence/`), and Card Flip's tile plays a short loop (`src/js/clips.js`, `works/clips/`). The six projects' tiles flip through their 16:9 pictures, one a second (`works/<project>/r/`, `src/js/reel.js`); a Lab tile that stands for a series (`SERIES` in `config.js`) flips through the series, and its lightbox goes through the same pictures.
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

The menu bar's glass has its own panel over the real page, for desktop and phone in both themes: `node build.mjs --plain && node tools/glass.cjs <folder> && node build.mjs`, then serve the folder. It never ships with the site.

## Structure

```
index.html   the whole page: markup, styles and script
fonts/       Jeju Myeongjo, Geist Mono and Geist Pixel (WOFF2, subset to Latin); Rethink Sans and Schibsted Grotesk only for Timelaps' globe
works/       work images (WebP, 1280px); works/<project>/ the gallery of a project (tools/gallery-images.py), and in m/ the parts of its animated images
case-motion.js, case-motion.css   the animated gallery images; only loaded when a project that has some is opened
vendor/      DialKit (tuning panel), Lenis (smooth scroll), Matter (loose letters, paneer), golden-field.js (the sky on About), three-process.min.js (the scenes on Process)
404.html     real 404 page (stops every unknown URL returning the homepage)
robots.txt, sitemap.xml, llms.txt, favicon.svg, apple-touch-icon.png, og-image.jpg, og-video.mp4   search and sharing (the last two: node tools/share.cjs)
_headers     cache rules for Cloudflare
```

## Deploy

The site is plain static files, so it can be hosted on GitHub Pages, Vercel, Netlify or any static host. For GitHub Pages: Settings → Pages → deploy from the `main` branch, root folder.

## SEO

The head carries the description, canonical URL (`https://tejasrajagopal.com/`), Open Graph and Twitter tags, and a JSON-LD graph (WebSite, ProfilePage, Person, and the work as an ItemList). The subtitle, statement and work grid are also written into the initial HTML, so crawlers that don't run JavaScript still see them; the script then rebuilds them as before. If you change the name, subtitle, statement or works in `cfg`/`WORKS`, update the matching head tags, JSON-LD, initial HTML and `llms.txt` too.

## Animated gallery images

Some images in the projects move. Nyuway's are the studio's films (`works/nyuway/v/`, WebM and MP4, silent). Which ones is `MOTION` in `src/js/config.js`; each has a scene of the same name in `src/motion/scenes.js`, built from parts cut out of the Figma file (`works/<project>/m/`, places in `src/motion/layers.js`), with the motion in `src/motion/motion.css`. The parts lie over the still image, which stays as the fallback: nothing extra loads with reduced motion or data saving on, and a scene only runs while it is on screen. Timelaps' globe (`src/motion/globe.js`) is all code: drag it to turn it. Its coloured points sit on real cities, but they are not Timelaps' actual list of markets. White images get a grey edge (`LINED` in `config.js`).

## Working on the site

`index.html` is **built**: don't edit it by hand. The source is in `src/`:

- `src/index.html` — the page; lines like `@@include css/base.css@@` pull in the files below
- `src/css/` — `base.css` (shared), `desktop.css`, `phone.css`
- `src/js/` — `config` (settings), `state`, `favicon`, `cards`, `theme`, `apply`, `input`, `sections`, `case-view`,
  `orbit-gl` (the WebGL orbit), `frame` (the per-frame loop), `band` (the gradient band), `boot`.
  They are joined into one script in that order and share one scope.

After any change:

```
(cd tools && npm install)   # once: esbuild, which the build uses to minify
node build.mjs          # rebuild index, about, process, resume and styleguide from src/
node tools/resume.cjs   # after editing src/resume.html: reprint the PDF and the picture of it on About
node tests/pages.cjs    # checks About, Process and the résumé (tests/smoke.cjs checks the home page)
node tests/smoke.cjs    # load it at desktop + phone sizes and check it (needs Playwright with Chromium)
```

The smoke test fails if `index.html` is out of date with `src/`, on any page error, on sideways scrolling, and on the
band, bars, filters, images and theme switch misbehaving.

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
