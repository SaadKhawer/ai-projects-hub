from __future__ import annotations

from typing import Any

import httpx
from fastapi.responses import JSONResponse

from core.config import settings


async def post_ml_service(endpoint: str, payload: dict[str, Any], timeout: float = 20.0) -> tuple[int, dict[str, Any]]:
    url = f"{settings.ML_SERVICE_URL.rstrip('/')}{endpoint}"
    try:
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.post(url, json=payload)
            try:
                data = resp.json()
            except Exception:
                data = {"error": "INVALID_ML_RESPONSE", "message": resp.text, "details": {}}
            return resp.status_code, data
    except httpx.ConnectError:
        return 503, {
            "error": "ML_SERVICE_UNAVAILABLE",
            "message": "The isolated ML inference service (port 8001) is not running.",
            "details": {"ml_service_url": settings.ML_SERVICE_URL},
        }
    except httpx.TimeoutException:
        return 504, {
            "error": "ML_SERVICE_TIMEOUT",
            "message": "The ML inference request timed out.",
            "details": {},
        }
    except Exception as exc:
        return 500, {
            "error": "ML_PROXY_ERROR",
            "message": "Unexpected error communicating with ML inference service.",
            "details": {"reason": str(exc)},
        }


async def check_ml_service_health() -> dict[str, Any]:
    url = f"{settings.ML_SERVICE_URL.rstrip('/')}/health"
    try:
        async with httpx.AsyncClient(timeout=3.0) as client:
            resp = await client.get(url)
            if resp.status_code == 200:
                return {"reachable": True, **resp.json()}
            return {"reachable": False, "status_code": resp.status_code}
    except Exception as exc:
        return {"reachable": False, "reason": str(exc)}


def to_json_response(status_code: int, data: dict[str, Any]) -> JSONResponse:
    return JSONResponse(status_code=status_code, content=data)
