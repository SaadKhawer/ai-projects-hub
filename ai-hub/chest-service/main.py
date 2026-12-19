from __future__ import annotations

import io
import traceback
from functools import lru_cache
from pathlib import Path
from typing import Any

import numpy as np
from fastapi import FastAPI, File, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image

AI_HUB_ROOT = Path(__file__).resolve().parents[1]
WORKSPACE_ROOT = AI_HUB_ROOT.parent
HUB_MODEL = Path(__file__).resolve().parent / "artifacts" / "Trained_Model.h5"
REPO_MODEL = WORKSPACE_ROOT / "Medical" / "Chest-Disease-Detection" / "Artifacts" / "Model_Training" / "Trained_Model.h5"

app = FastAPI(title="AI Hub - Chest Disease TensorFlow Service", version="1.0.0")


def _is_valid_h5(path: Path) -> bool:
    if not path.is_file() or path.stat().st_size < 1_000_000:
        return False
    try:
        with open(path, "rb") as f:
            return not f.read(40).startswith(b"version https://git-lfs.github.com")
    except OSError:
        return False


def _model_path() -> Path | None:
    if _is_valid_h5(HUB_MODEL):
        return HUB_MODEL
    if _is_valid_h5(REPO_MODEL):
        return REPO_MODEL
    return None


@lru_cache(maxsize=1)
def _load_tf_model():
    import tensorflow as tf

    path = _model_path()
    if not path:
        raise FileNotFoundError("Trained_Model.h5 is missing.")
    return tf.keras.models.load_model(str(path))


@app.get("/health")
def health() -> dict[str, Any]:
    path = _model_path()
    return {"status": "ok", "model_ready": path is not None, "model_path": str(path) if path else None}


@app.post("/predict")
async def predict(file: UploadFile = File(...)) -> Any:
    path = _model_path()
    if not path:
        return JSONResponse(
            status_code=503,
            content={"error": "MODEL_NOT_AVAILABLE", "message": "Trained_Model.h5 is missing.", "details": {}},
        )
    try:
        raw = await file.read()
        img = Image.open(io.BytesIO(raw)).convert("RGB").resize((224, 224))
        arr = np.expand_dims(np.asarray(img, dtype=np.float32) / 255.0, axis=0)
        model = _load_tf_model()
        probs = model.predict(arr, verbose=0)[0]
        class_idx = int(np.argmax(probs))
        # ImageDataGenerator sorts folder names alphabetically:
        # 0 -> Adenocarcinoma, 1 -> Normal
        labels = ["Adenocarcinoma Cancer", "Normal"]
        return {
            "predicted_class": labels[class_idx],
            "probabilities": [
                {"label": "Adenocarcinoma Cancer", "probability": round(float(probs[0]), 4)},
                {"label": "Normal", "probability": round(float(probs[1]), 4)},
            ],
            "disclaimer": "For educational purposes only, not a medical diagnosis.",
        }
    except Exception as exc:
        traceback.print_exc()
        return JSONResponse(
            status_code=500,
            content={"error": "INFERENCE_FAILED", "message": f"Chest scan prediction failed: {exc}", "details": {"reason": str(exc)}},
        )
