# Dacoits of Chambal — showreel

A 39-second, 1920×1080, 60fps showreel cut from the five Chambal posters. Built with [Remotion](https://remotion.dev).

`chambal.mp4` is the finished film. To change it:

```sh
npm install
npm run studio     # scrub and edit in the browser
npm run render     # writes out/chambal.mp4
```

## How it is put together

- **One grid.** 112.5 BPM at 60fps makes a beat exactly 32 frames. `at(bar, beat)` in `src/lib.tsx` and `tools/audio.py` share it.
- **`src/scenes/`**, in order: `Quotes` (bars 0–3), `Dacoits` (4–5), `Card` (6–7), `Reptiles` (8–9), `Standoff` (10–11), `Vultures` (12–13), `Finale` (14–16).
- **`public/`** holds the artwork as layers, cut from the posters by `tools/`:
  - `croc_rifle.py` joins the full croc-rifle, tail to muzzle, from posters 2 and 4, with the jaw and lever as separate parts.
  - `figures.py` cuts out the dacoit, the crocodile, the vulture and the embossed CHAMBAL strip.
  - `type.py` traces the lettering into `src/type.json`. The posters have no capital N or G, so those two are drawn from the same stems and slabs.
  - `audio.py` synthesises the whole score. No samples, nothing to license.

The scripts in `tools/` were run once from a scratch folder holding the posters as PNGs (`a/p1.png` … `a/p5.png`); they are kept for reference.
