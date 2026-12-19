from __future__ import annotations

import os
import pickle
import traceback
from functools import lru_cache
from pathlib import Path
from typing import Any

import pandas as pd
import sklearn
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel, Field

WORKSPACE_ROOT = Path(__file__).resolve().parents[2]

app = FastAPI(
    title="AI Projects Hub - ML Inference Service",
    description="Isolated scikit-learn 1.3.2 inference service for pickled ML pipelines.",
    version="1.0.0",
)


def _error_response(status_code: int, error: str, message: str, details: dict[str, Any] | None = None) -> JSONResponse:
    return JSONResponse(
        status_code=status_code,
        content={"error": error, "message": message, "details": details or {}},
    )


def _load_pickle(path: Path) -> Any:
    with open(path, "rb") as f:
        head = f.read(40)
        if head.startswith(b"version https://git-lfs.github.com"):
            raise FileNotFoundError(f"{path.name} is an unpulled Git LFS pointer. Run ai-hub/scripts/fix_models.ps1.")
        f.seek(0)
        return pickle.load(f)


@lru_cache(maxsize=1)
def get_diamond_artifacts() -> tuple[Any, Any]:
    base = WORKSPACE_ROOT / "Regression" / "Diamond-Price-Prediction" / "Artifacts"
    preproc_path = base / "preprocessor.pkl"
    model_path = base / "model.pkl"
    if not preproc_path.exists() or not model_path.exists():
        raise FileNotFoundError(f"Missing diamond artifacts in {base}")
    return _load_pickle(preproc_path), _load_pickle(model_path)


def _resolve_heart_paths() -> tuple[Path, Path]:
    hub_dir = Path(__file__).resolve().parent / "artifacts" / "heart"
    repo_dir = WORKSPACE_ROOT / "Medical" / "Heart-Disease-Prediction" / "Artifacts"
    if (hub_dir / "Model.pkl").exists() and (hub_dir / "Preprocessor.pkl").exists():
        return hub_dir / "Preprocessor.pkl", hub_dir / "Model.pkl"
    return repo_dir / "Preprocessor.pkl", repo_dir / "Model.pkl"


def _resolve_flight_paths() -> tuple[Path, Path]:
    hub_dir = Path(__file__).resolve().parent / "artifacts" / "flight"
    repo_dir = WORKSPACE_ROOT / "Regression" / "Flight-Fare-Prediction" / "Artifacts"
    if (hub_dir / "Model.pkl").exists() and (hub_dir / "Preprocessor.pkl").exists():
        return hub_dir / "Preprocessor.pkl", hub_dir / "Model.pkl"
    return repo_dir / "Preprocessor.pkl", repo_dir / "Model.pkl"


def _resolve_diabetes_paths() -> tuple[Path, Path]:
    hub_dir = Path(__file__).resolve().parent / "artifacts" / "diabetes"
    repo_dir = WORKSPACE_ROOT / "Medical" / "Diabetes-Disease-Prediction"
    if (hub_dir / "model.pkl").exists() and (hub_dir / "scaler.pkl").exists():
        return hub_dir / "scaler.pkl", hub_dir / "model.pkl"
    return repo_dir / "scaler.pkl", repo_dir / "model.pkl"


def _is_valid_binary(path: Path, min_bytes: int = 256) -> bool:
    if not path.is_file() or path.stat().st_size < min_bytes:
        return False
    try:
        with open(path, "rb") as f:
            return not f.read(40).startswith(b"version https://git-lfs.github.com")
    except OSError:
        return False


def _artifact_paths() -> dict[str, dict[str, Any]]:
    diamond_dir = WORKSPACE_ROOT / "Regression" / "Diamond-Price-Prediction"
    heart_pre, heart_mod = _resolve_heart_paths()
    flight_pre, flight_mod = _resolve_flight_paths()
    diab_scl, diab_mod = _resolve_diabetes_paths()
    chest_hub = Path(__file__).resolve().parents[1] / "chest-service" / "artifacts" / "Trained_Model.h5"
    chest_repo = WORKSPACE_ROOT / "Medical" / "Chest-Disease-Detection" / "Artifacts" / "Model_Training" / "Trained_Model.h5"

    return {
        "diamond": {
            "ready": _is_valid_binary(diamond_dir / "Artifacts" / "model.pkl")
            and _is_valid_binary(diamond_dir / "Artifacts" / "preprocessor.pkl"),
            "missing": [],
        },
        "heart": {
            "ready": _is_valid_binary(heart_mod) and _is_valid_binary(heart_pre),
            "missing": [] if (_is_valid_binary(heart_mod) and _is_valid_binary(heart_pre)) else ["Artifacts/Model.pkl", "Artifacts/Preprocessor.pkl"],
        },
        "flight": {
            "ready": _is_valid_binary(flight_mod, 50_000) and _is_valid_binary(flight_pre),
            "missing": [] if (_is_valid_binary(flight_mod, 50_000) and _is_valid_binary(flight_pre)) else ["Artifacts/Model.pkl", "Artifacts/Preprocessor.pkl"],
        },
        "diabetes": {
            "ready": _is_valid_binary(diab_mod) and _is_valid_binary(diab_scl),
            "missing": [] if (_is_valid_binary(diab_mod) and _is_valid_binary(diab_scl)) else ["model.pkl", "scaler.pkl"],
        },
        "chest": {
            "ready": _is_valid_binary(chest_hub, 1_000_000) or _is_valid_binary(chest_repo, 1_000_000),
            "missing": [] if (_is_valid_binary(chest_hub, 1_000_000) or _is_valid_binary(chest_repo, 1_000_000)) else ["Artifacts/Model_Training/Trained_Model.h5"],
        },
    }


class DiamondRequest(BaseModel):
    carat: float = Field(..., gt=0, le=20)
    depth: float = Field(..., gt=20, le=90)
    table: float = Field(..., gt=20, le=95)
    x: float = Field(..., ge=0, le=30)
    y: float = Field(..., ge=0, le=30)
    z: float = Field(..., ge=0, le=50)
    cut: str
    color: str
    clarity: str


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "service": "ml-service",
        "sklearn_version": sklearn.__version__,
        "workspace_root": str(WORKSPACE_ROOT),
    }


@app.get("/status")
def status() -> dict[str, Any]:
    return _artifact_paths()


@app.post("/predict/diamond")
def predict_diamond(payload: DiamondRequest) -> Any:
    try:
        preprocessor, model = get_diamond_artifacts()
        df = pd.DataFrame(
            {
                "carat": [payload.carat],
                "depth": [payload.depth],
                "table": [payload.table],
                "x": [payload.x],
                "y": [payload.y],
                "z": [payload.z],
                "cut": [payload.cut],
                "color": [payload.color],
                "clarity": [payload.clarity],
            }
        )
        scaled = preprocessor.transform(df)
        pred = model.predict(scaled)
        price = round(float(pred[0]), 2)
        return {
            "predicted_price": max(0.0, price),
            "raw_prediction": round(float(pred[0]), 2),
            "currency": "USD",
            "model_type": type(model).__name__,
            "sklearn_version": sklearn.__version__,
        }
    except FileNotFoundError as exc:
        return _error_response(503, "MODEL_NOT_AVAILABLE", str(exc))
    except Exception as exc:
        return _error_response(500, "INFERENCE_FAILED", "Diamond price prediction failed.", {"reason": str(exc)})


@lru_cache(maxsize=1)
def get_heart_artifacts() -> tuple[Any, Any]:
    preproc_path, model_path = _resolve_heart_paths()
    return _load_pickle(preproc_path), _load_pickle(model_path)


@lru_cache(maxsize=1)
def get_flight_artifacts() -> tuple[Any, Any]:
    preproc_path, model_path = _resolve_flight_paths()
    return _load_pickle(preproc_path), _load_pickle(model_path)


@lru_cache(maxsize=1)
def get_diabetes_artifacts() -> tuple[Any, Any]:
    scaler_path, model_path = _resolve_diabetes_paths()
    return _load_pickle(scaler_path), _load_pickle(model_path)


@app.post("/predict/heart")
def predict_heart(payload: dict[str, Any]) -> Any:
    preproc_path, model_path = _resolve_heart_paths()
    if not preproc_path.exists() or not model_path.exists():
        return _error_response(
            503,
            "MODEL_NOT_AVAILABLE",
            "Heart Disease Prediction artifacts are missing on disk.",
            {"missing_files": ["Artifacts/Preprocessor.pkl", "Artifacts/Model.pkl"]},
        )
    try:
        preprocessor, model = get_heart_artifacts()
        cols = ["age", "sex", "cp", "trestbps", "chol", "fbs", "restecg", "thalach", "exang", "oldpeak", "slope", "ca", "thal"]
        df = pd.DataFrame([{c: payload[c] for c in cols}])
        scaled = preprocessor.transform(df)
        pred = int(model.predict(scaled)[0])
        proba = model.predict_proba(scaled)[0].tolist() if hasattr(model, "predict_proba") else None
        return {
            "prediction": pred,
            "label": "Suffering from heart disease" if pred != 0 else "No heart disease detected",
            "probabilities": proba,
            "model_type": type(model).__name__,
        }
    except Exception as exc:
        return _error_response(500, "INFERENCE_FAILED", "Heart disease prediction failed.", {"reason": str(exc)})


@app.post("/predict/flight")
def predict_flight(payload: dict[str, Any]) -> Any:
    preproc_path, model_path = _resolve_flight_paths()
    if not preproc_path.exists() or not model_path.exists():
        return _error_response(
            503,
            "MODEL_NOT_AVAILABLE",
            "Flight Fare Prediction artifacts are missing on disk.",
            {"missing_files": ["Artifacts/Preprocessor.pkl", "Artifacts/Model.pkl"]},
        )
    try:
        preprocessor, model = get_flight_artifacts()
        cols = [
            "duration",
            "days_left",
            "airline",
            "source_city",
            "departure_time",
            "stops",
            "arrival_time",
            "destination_city",
            "classs",
        ]
        df = pd.DataFrame([{c: payload[c] for c in cols}])
        scaled = preprocessor.transform(df)
        pred = round(float(model.predict(scaled)[0]), 2)
        return {
            "predicted_fare": max(0.0, pred),
            "currency": "INR",
            "model_type": type(model).__name__,
        }
    except FileNotFoundError as exc:
        return _error_response(503, "MODEL_NOT_AVAILABLE", str(exc))
    except Exception as exc:
        traceback.print_exc()
        return _error_response(500, "INFERENCE_FAILED", f"Flight fare prediction failed: {exc}", {"reason": str(exc)})


@app.post("/predict/diabetes")
def predict_diabetes(payload: dict[str, Any]) -> Any:
    scaler_path, model_path = _resolve_diabetes_paths()
    if not scaler_path.exists() or not model_path.exists():
        return _error_response(
            503,
            "MODEL_NOT_AVAILABLE",
            "Diabetes Prediction has no saved model artifact in the cloned repository.",
            {"missing_files": ["model.pkl", "scaler.pkl"]},
        )
    try:
        scaler, model = get_diabetes_artifacts()
        cols = [
            "Pregnancies",
            "Glucose",
            "BloodPressure",
            "SkinThickness",
            "Insulin",
            "BMI",
            "DiabetesPedigreeFunction",
            "Age",
        ]
        df = pd.DataFrame([[payload[c] for c in cols]], columns=cols)
        scaled = scaler.transform(df)
        pred = int(model.predict(scaled)[0])
        proba = model.predict_proba(scaled)[0].tolist() if hasattr(model, "predict_proba") else None
        return {
            "prediction": pred,
            "label": "Diabetic" if pred == 1 else "Non-Diabetic",
            "probabilities": proba,
            "model_type": type(model).__name__,
        }
    except Exception as exc:
        return _error_response(500, "INFERENCE_FAILED", "Diabetes prediction failed.", {"reason": str(exc)})
