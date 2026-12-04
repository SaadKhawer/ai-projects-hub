from __future__ import annotations

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services.ml_proxy import post_ml_service, to_json_response
from services.registry import get_project_meta

router = APIRouter(prefix="/api/heart", tags=["heart"])


class HeartInput(BaseModel):
    age: int = Field(..., ge=20, le=100)
    sex: int = Field(..., ge=0, le=1)
    cp: int = Field(..., ge=0, le=3)
    trestbps: int = Field(..., ge=80, le=220)
    chol: int = Field(..., ge=100, le=600)
    fbs: int = Field(..., ge=0, le=1)
    restecg: int = Field(..., ge=0, le=2)
    thalach: int = Field(..., ge=60, le=220)
    exang: int = Field(..., ge=0, le=1)
    oldpeak: float = Field(..., ge=0.0, le=7.0)
    slope: int = Field(..., ge=0, le=2)
    ca: int = Field(..., ge=0, le=4)
    thal: int = Field(..., ge=0, le=3)


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("heart-disease-prediction").model_dump()


@router.post("/predict")
async def predict(payload: HeartInput) -> Any:
    status_code, data = await post_ml_service("/predict/heart", payload.model_dump())
    return to_json_response(status_code, data)
