from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services.ml_proxy import post_ml_service, to_json_response
from services.registry import get_project_meta

router = APIRouter(prefix="/api/diamond", tags=["diamond"])


class DiamondInput(BaseModel):
    carat: float = Field(..., gt=0.0, le=20.0)
    cut: Literal["Fair", "Good", "Very Good", "Premium", "Ideal"]
    color: Literal["D", "E", "F", "G", "H", "I", "J"]
    clarity: Literal["I1", "SI2", "SI1", "VS2", "VS1", "VVS2", "VVS1", "IF"]
    depth: float = Field(..., gt=20.0, le=90.0)
    table: float = Field(..., gt=20.0, le=95.0)
    x: float = Field(..., ge=0.0, le=30.0)
    y: float = Field(..., ge=0.0, le=30.0)
    z: float = Field(..., ge=0.0, le=50.0)


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("diamond-price-prediction").model_dump()


@router.post("/predict")
async def predict(payload: DiamondInput) -> Any:
    status_code, data = await post_ml_service("/predict/diamond", payload.model_dump())
    return to_json_response(status_code, data)
