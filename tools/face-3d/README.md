# Face 3D: retexture a 3D head from photos

These scripts build `prototypes/face-3d/head.glb` and `prototypes/face-3d/bump.jpg`. They start from a 3D head made by an AI tool (this one came from Tripo) and four photos: front, back, left profile and right profile. The model keeps its shape, but every part of it a photo can see gets painted from that photo, at 4K. Tripo's own texture fills only what no photo covers.

## What each step does

1. **`1_detect.py`** finds the face landmarks (MediaPipe Face Landmarker) and the hair, face, neck and clothes masks (MediaPipe multiclass selfie segmenter) in each photo.
2. **`2_align.py`** fits an orthographic camera to each photo, so that the model seen from that camera lines up with the photo.
   - Front and profiles: it renders the model, finds landmarks on the render, and matches them to the photo's landmarks. It also matches the outline above the shirt.
   - Back: there's no face to match, so it uses the outline only.
   - Left profile: it starts from a mirror of the right profile and tries a few nearby starting angles.
   - It writes `*_fit.png` overlays. Check them: the model and the photo should line up with no double image.
3. **`3_bake.py`** projects every texel of the model's UV layout into each photo and keeps the colour if that point is visible from that camera. Each photo's weight is (surface facing the camera)^10, so the most head-on photo wins. Photo edges are feathered, wall-coloured pixels are skipped, and the corner mark on the photos is left out. It writes `tex4k.png`.
4. **`blender_refine.py`** (Blender 5.x, `pip install bpy`) welds the seams, applies one level of subdivision and a light corrective smooth, swaps in the new texture, and exports the GLB.

## Run it

Set up the Python environment:

```sh
pip install mediapipe scipy numpy pillow opencv-python-headless   # Linux also needs: apt install libegl1 libgles2
pip install bpy                                                    # Blender as a Python module (Python 3.13)
```

Download the two MediaPipe models into `tools/.face-models/` (or set the `FACE_MODELS` variable to their folder):

- `https://storage.googleapis.com/mediapipe-models/face_landmarker/face_landmarker/float16/1/face_landmarker.task`
- `https://storage.googleapis.com/mediapipe-models/image_segmenter/selfie_multiclass_256x256/float32/latest/selfie_multiclass_256x256.tflite`, saved as `selfie_multiclass.tflite`

Then, in a work folder that holds `model.glb`, `front.png`, `back.png`, `right.png` (nose pointing right in the image) and `left.png`, all 1500×2000:

```sh
python tools/face-3d/1_detect.py front.png back.png right.png left.png
python tools/face-3d/2_align.py
python tools/face-3d/3_bake.py
python -c "from PIL import Image; Image.open('tex4k.png').save('tex4k.jpg', quality=88)"
python tools/face-3d/blender_refine.py -- model.glb tex4k.jpg head.glb
npx gltfpack -i head.glb -o prototypes/face-3d/head.glb -cc -vp 14 -vt 12 -vn 10   # meshopt compression
```

The bump map is the texture's fine detail (a high-pass of its brightness), in the same UV layout:

```sh
python -c "
from PIL import Image; import numpy as np; from scipy import ndimage as nd
L = np.asarray(Image.open('tex4k.png').convert('L')).astype(np.float32)
h = np.clip(128 + (L - nd.gaussian_filter(L, 6)) * 2.2, 0, 255).astype(np.uint8)
Image.fromarray(h).resize((2048, 2048), Image.LANCZOS).save('prototypes/face-3d/bump.jpg', quality=70)"
```

The 2000 px height and the corner-mark box in `3_bake.py` assume photos the size of these ones. Change them if your photos differ.
