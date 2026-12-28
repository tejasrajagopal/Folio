# The heist opening

Thieves tear the posters off a mud wall, run, and throw them in the river. The posters sink, one turns to the camera, and its smear is the first picture of the poster film. 12.8 seconds (six bars), drawn in three.js / WebGL.

There are five versions in `versions.js`. Each sets its own light, air, colour, cameras and cut:

| | Light | Cut |
|---|---|---|
| `dawn` | First light: cold blue air, low warm sun | wall, run, side, throw, water, under |
| `lantern` | One lantern on the wall, then the moon | long wall, side, throw, water, under |
| `dusk` | A huge sun behind everyone | low wall, long side run, throw, water, under |
| `monsoon` | Grey rain and lightning | eight quick shots, handheld |
| `noir` | Black and white, only the red keeps its colour | wall, side, slow-motion throw, water, under |

## Files

- `scenes.js` the sets and what moves in them. `play.js` picks the shot and camera for a film frame.
- `cine.js` the picture: several moments averaged into each frame for motion blur, water, air, film finish. `engine.js` sky, water, textures. `actors.js` bends the bodies and the paper.
- `figures/` builds and moves the thieves. `mocap.py` puts real running, reaching and throwing on them, `paper.py` is the cloth physics for the posters, `bake.py` plays each shot and writes the result.
- `heist_audio.py` makes the sound. Steps, tears, throws and the slap are read from the baked motion, so they land on the picture.
- `film.mjs` saves pictures, `render.sh` all of them, `join.sh` puts an opening in front of the poster film.
- `a1 … c2`, `shot.mjs`, `looks.jpg` are the first look tests.

## Not in the repo

- The baked shots (`m/`), the poster PNGs (`posters/`) and `f0.png`, the first frame of the poster film.
- `tex/`: CC0 MakeHuman packs (npm `ara3d-data`).
- `pbr/`: CC0 textures from 3dtextures.me: Concrete Muddy 001, Ground Dirt 009, Canyon Rock 002, Wall Plaster 002.
- The motion capture. The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217. It is free to use in commercial work but the data itself may not be resold.
