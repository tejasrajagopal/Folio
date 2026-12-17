"""Step 1: face landmarks + hair/face/neck/clothes masks for each photo -> det.pkl"""
import os
MODELS = os.environ.get('FACE_MODELS', os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', '.face-models'))
import numpy as np, mediapipe as mp, pickle, sys
from mediapipe.tasks import python as mpt
from mediapipe.tasks.python import vision
fl = vision.FaceLandmarker.create_from_options(vision.FaceLandmarkerOptions(
    base_options=mpt.BaseOptions(model_asset_path=os.path.join(MODELS, 'face_landmarker.task')), num_faces=1, min_face_detection_confidence=0.2, min_face_presence_confidence=0.2))
seg = vision.ImageSegmenter.create_from_options(vision.ImageSegmenterOptions(
    base_options=mpt.BaseOptions(model_asset_path=os.path.join(MODELS, 'selfie_multiclass.tflite')), output_confidence_masks=True))
out = {}
for name in sys.argv[1:]:
    img = mp.Image.create_from_file(name)
    r = fl.detect(img)
    lm = np.array([[p.x * img.width, p.y * img.height] for p in r.face_landmarks[0]]) if r.face_landmarks else None
    conf = np.stack([m.numpy_view().copy().reshape(m.height, m.width) for m in seg.segment(img).confidence_masks], -1).astype(np.float16)
    out[name] = dict(lm=lm, conf=conf)
    print(name, 'landmarks' if lm is not None else 'NO landmarks')
pickle.dump(out, open('det.pkl', 'wb'))
