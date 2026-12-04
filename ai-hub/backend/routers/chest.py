from __future__ import annotations

import io
from pathlib import Path
from typing import Any

import httpx
from fastapi import APIRouter, File, UploadFile
from fastapi.responses import JSONResponse
from PIL import Image, UnidentifiedImageError

from core.config import WORKSPACE_ROOT, settings
from services.registry import get_project_meta

router = APIRouter(prefix="/api/chest", tags=["chest"])

MAX_IMAGE_BYTES = 10 * 1024 * 1024
ALLOWED_EXTENSIONS = {".png", ".jpg", ".jpeg", ".webp"}
ALLOWED_CONTENT_TYPES = {"image/png", "image/jpeg", "image/jpg", "image/webp"}
HUB_MODEL_PATH = Path(__file__).resolve().parents[2] / "chest-service" / "artifacts" / "Trained_Model.h5"
REPO_MODEL_PATH = WORKSPACE_ROOT / "Medical" / "Chest-Disease-Detection" / "Artifacts" / "Model_Training" / "Trained_Model.h5"


def _error(status_code: int, error: str, message: str, details: dict[str, Any] | None = None) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"error": error, "message": message, "details": details or {}})


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("chest-disease-detection").model_dump()


@router.post("/predict")
async def predict(file: UploadFile = File(...)) -> Any:
    filename = file.filename or ""
    ext = Path(filename).suffix.lower()
    if ext not in ALLOWED_EXTENSIONS or (file.content_type and file.content_type.lower() not in ALLOWED_CONTENT_TYPES):
        return _error(
            400,
            "INVALID_FILE_TYPE",
            "Only PNG, JPG, JPEG, or WEBP medical images are supported.",
            {"received_filename": filename, "received_content_type": file.content_type},
        )

    raw = await file.read()
    if not raw:
        return _error(400, "EMPTY_FILE", "The uploaded image file is empty.")
    if len(raw) > MAX_IMAGE_BYTES:
        return _error(413, "FILE_TOO_LARGE", "Image upload exceeds the 10 MB limit.", {"size_bytes": len(raw)})

    try:
        img = Image.open(io.BytesIO(raw))
        img.verify()
    except (UnidentifiedImageError, Exception) as exc:
        return _error(400, "CORRUPT_IMAGE", "The uploaded file could not be decoded as a valid image.", {"reason": str(exc)})

    if not HUB_MODEL_PATH.exists() and not REPO_MODEL_PATH.exists():
        return _error(
            503,
            "MODEL_NOT_AVAILABLE",
            "Trained_Model.h5 is missing from disk.",
            {"missing_file": "Medical/Chest-Disease-Detection/Artifacts/Model_Training/Trained_Model.h5"},
        )

    url = f"{settings.CHEST_SERVICE_URL.rstrip('/')}/predict"
    try:
        async with httpx.AsyncClient(timeout=45.0) as client:
            resp = await client.post(url, files={"file": (filename, raw, file.content_type or "image/png")})
            return JSONResponse(status_code=resp.status_code, content=resp.json())
    except httpx.ConnectError:
        return _error(
            503,
            "CHEST_SERVICE_UNAVAILABLE",
            "The isolated TensorFlow chest inference service (port 8002) is not running.",
            {"chest_service_url": settings.CHEST_SERVICE_URL},
        )
    except Exception as exc:
        return _error(500, "INFERENCE_FAILED", "Chest CT scan classification failed.", {"reason": str(exc)})
