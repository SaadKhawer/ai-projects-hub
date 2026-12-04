from __future__ import annotations

from typing import Any

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services.ml_proxy import post_ml_service, to_json_response
from services.registry import get_project_meta

router = APIRouter(prefix="/api/diabetes", tags=["diabetes"])


class DiabetesInput(BaseModel):
    Pregnancies: int = Field(..., ge=0, le=20)
    Glucose: int = Field(..., ge=0, le=250)
    BloodPressure: int = Field(..., ge=0, le=160)
    SkinThickness: int = Field(..., ge=0, le=100)
    Insulin: int = Field(..., ge=0, le=900)
    BMI: float = Field(..., ge=0.0, le=70.0)
    DiabetesPedigreeFunction: float = Field(..., ge=0.05, le=2.5)
    Age: int = Field(..., ge=18, le=100)


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("diabetes-prediction").model_dump()


@router.post("/predict")
async def predict(payload: DiabetesInput) -> Any:
    status_code, data = await post_ml_service("/predict/diabetes", payload.model_dump())
    return to_json_response(status_code, data)
