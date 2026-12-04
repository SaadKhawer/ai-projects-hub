from __future__ import annotations

from typing import Any

from fastapi import APIRouter

from services.ml_proxy import check_ml_service_health
from services.registry import list_all_projects

router = APIRouter(prefix="/api", tags=["system"])


@router.get("/health")
async def health() -> dict[str, Any]:
    ml_health = await check_ml_service_health()
    projects = list_all_projects()
    ready_count = sum(1 for p in projects if p.status == "ready")
    return {
        "status": "ok",
        "service": "ai-hub-backend",
        "projects_total": len(projects),
        "projects_ready": ready_count,
        "ml_service": ml_health,
    }


@router.get("/projects")
async def get_projects() -> dict[str, Any]:
    projects = list_all_projects()
    return {
        "projects": [p.model_dump() for p in projects],
        "categories": ["Medical", "Regression", "Generative AI", "Agentic AI"],
    }
