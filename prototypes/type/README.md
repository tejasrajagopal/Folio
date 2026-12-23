# Folio type

Three variable fonts and the editor that changes them.

| Font | File | What it is |
| --- | --- | --- |
| Folio Glyphic | `fonts/FolioGlyphic…` | The serif: Faculty Glyphic, extended from one weight to Light–ExtraBold |
| Folio Sans | `fonts/FolioSans…` | A grotesk drawn to sit with it |
| Folio Mono | `fonts/FolioMono…` | The same grotesk on a fixed width |

`.ttf` is for installing and for Figma, `.woff2` is for websites.

Each font has two sliders: weight (`wght`, 300–800) and Logo (`RING`, 0–100), which moves the letters towards the logo's proportions: sides 1.92 times as thick as the tops, and tapered ends.

The logo is in every font. Type `:logo:`, or use the character U+E000. Folio Sans and Folio Mono also have diamond dots like the serif: `font-feature-settings: "ss01"`.

## The editor

Serve the repo (`python3 -m http.server` from its root) and open `/prototypes/type/`. Opening the file straight from disk doesn't work, because browsers won't load the font data that way.

## Rebuilding

    pip install fonttools brotli
    build/build.sh

- `build/serif.py` makes the serif's weights from `src/FacultyGlyphic-Regular.ttf`.
- `build/draw.py`, `build/grotesk.py` and `build/logo.py` hold the sans, mono and logo drawings.
- `build/compile.py` adds names, kerning and features. `engine.js` writes the font files, both here and in the editor.
- `build/audit.py` measures the fonts against the guide below.
- `build/test.cjs` drives the editor in a browser: `node build/test.cjs http://localhost:8000/prototypes/type/ /tmp/type-test`.

## Design rules

The fonts follow [Design With FontForge](http://designwithfontforge.com/en-US/index.html). `python build/audit.py` checks its measurable rules in all three fonts, at every weight, with the Logo slider at both ends. Where the guide says "a little" without a number, the limits are ours. They cover overshoot, stroke weights, spacing, capitals, figures, punctuation, accents, line spacing and clean outlines. Add `-v` to list what passed.

Figures in Folio Glyphic and Folio Sans are proportional; for columns of numbers use `font-variant-numeric: tabular-nums`.

One rule is left as drawn: the serif's `p` starts closer than `n`, because its top serif reaches left of the stem in Faculty Glyphic. Folio Glyphic also inherits one gap: it can't stack two accents on one letter, as Vietnamese needs.

## Licence

Folio Glyphic is based on Faculty Glyphic (Koto Studio) and stays under the SIL Open Font License: keep `src/OFL-FacultyGlyphic.txt` with it, and don't sell the font on its own. Folio Sans and Folio Mono are new drawings and have no licence set yet.
