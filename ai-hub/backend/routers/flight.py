from __future__ import annotations

from typing import Any, Literal

from fastapi import APIRouter
from pydantic import BaseModel, Field

from services.ml_proxy import post_ml_service, to_json_response
from services.registry import get_project_meta

router = APIRouter(prefix="/api/flight", tags=["flight"])


class FlightInput(BaseModel):
    airline: Literal["SpiceJet", "AirAsia", "Vistara", "GO_FIRST", "Indigo", "Air_India"]
    source_city: Literal["Delhi", "Mumbai", "Bangalore", "Kolkata", "Hyderabad", "Chennai"]
    destination_city: Literal["Mumbai", "Bangalore", "Kolkata", "Hyderabad", "Chennai", "Delhi"]
    departure_time: Literal["Evening", "Early_Morning", "Morning", "Afternoon", "Night", "Late_Night"]
    arrival_time: Literal["Night", "Morning", "Early_Morning", "Afternoon", "Evening", "Late_Night"]
    stops: Literal["zero", "one", "two_or_more"]
    classs: Literal["Economy", "Business"]
    duration: float = Field(..., gt=0.0, le=60.0)
    days_left: int = Field(..., ge=1, le=365)


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("flight-fare-prediction").model_dump()


@router.post("/predict")
async def predict(payload: FlightInput) -> Any:
    status_code, data = await post_ml_service("/predict/flight", payload.model_dump())
    return to_json_response(status_code, data)
