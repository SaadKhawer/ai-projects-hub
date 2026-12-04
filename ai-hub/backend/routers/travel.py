from __future__ import annotations

import asyncio
import json
import sys
from typing import Any, AsyncGenerator

import httpx
from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from core.config import WORKSPACE_ROOT, get_env_value, settings
from services.registry import get_project_meta

router = APIRouter(prefix="/api/travel", tags=["travel"])

TRAVEL_REPO = WORKSPACE_ROOT / "Agentic-AI" / "Travel-Planning-Agent"
PROMPTS_FILE = TRAVEL_REPO / "src" / "agents" / "prompts.py"
REQUIRED_KEYS = ["GROQ_API_KEY", "TAVILY_API_KEY", "OPENWEATHER_API_KEY"]


def _load_travel_prompts() -> dict[str, str]:
    ns: dict[str, Any] = {}
    if PROMPTS_FILE.exists():
        try:
            exec(PROMPTS_FILE.read_text(encoding="utf-8"), ns)
        except Exception:
            pass
    return {
        "FLIGHT_AGENT_PROMPT": ns.get("FLIGHT_AGENT_PROMPT", "Provide flight guidance for: {query}\n{airport_data}\n{airline_data}"),
        "ITINERARY_AGENT_PROMPT": ns.get("ITINERARY_AGENT_PROMPT", "Create an itinerary for {user_query}\n{flight_results}\n{hotel_results}\n{weather_results}"),
        "FINAL_AGENT_PROMPT": ns.get("FINAL_AGENT_PROMPT", "Format final response for {user_query}\n{itinerary}"),
    }


class TravelPlanRequest(BaseModel):
    destination: str = Field(..., min_length=2, max_length=120)
    origin: str = Field(default="New York", min_length=2, max_length=120)
    start_date: str = Field(..., min_length=4, max_length=32)
    days: int = Field(..., ge=1, le=21)
    budget: float = Field(..., ge=100, le=100000)
    preferences: str = Field(default="", max_length=600)


async def _fetch_tavily_hotels(tavily_key: str, query: str) -> str:
    try:
        async with httpx.AsyncClient(timeout=20.0) as client:
            resp = await client.post(
                "https://api.tavily.com/search",
                json={
                    "api_key": tavily_key,
                    "query": query,
                    "search_depth": "basic",
                    "max_results": 4,
                    "include_answer": True,
                },
            )
            if resp.status_code != 200:
                return f"Tavily hotel search returned HTTP {resp.status_code}."
            data = resp.json()
            lines = []
            if data.get("answer"):
                lines.append(data["answer"])
            for item in data.get("results", [])[:4]:
                lines.append(f"- **{item.get('title', 'Hotel')}**: {item.get('content', '')[:220]} ({item.get('url', '')})")
            return "\n".join(lines) or "No hotel listings returned."
    except Exception as exc:
        return f"Hotel search unavailable: {exc}"


async def _fetch_openweather(api_key: str, city: str) -> str:
    clean_city = city.split(",")[0].strip()
    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            cur_resp, fc_resp = await asyncio.gather(
                client.get("https://api.openweathermap.org/data/2.5/weather", params={"q": clean_city, "appid": api_key, "units": "metric"}),
                client.get("https://api.openweathermap.org/data/2.5/forecast", params={"q": clean_city, "appid": api_key, "units": "metric", "cnt": 8}),
                return_exceptions=True,
            )
        lines = []
        if not isinstance(cur_resp, Exception) and cur_resp.status_code == 200:
            c = cur_resp.json()
            desc = (c.get("weather") or [{}])[0].get("description", "clear")
            temp = (c.get("main") or {}).get("temp")
            feels = (c.get("main") or {}).get("feels_like")
            hum = (c.get("main") or {}).get("humidity")
            lines.append(f"**Current in {c.get('name', clean_city)}**: {temp}°C (feels like {feels}°C), {desc}, humidity {hum}%.")
        else:
            lines.append(f"Current weather lookup for '{clean_city}' did not return live data.")

        if not isinstance(fc_resp, Exception) and fc_resp.status_code == 200:
            entries = fc_resp.json().get("list", [])[:5]
            if entries:
                lines.append("**Upcoming Forecast:**")
                for e in entries:
                    dt_txt = e.get("dt_txt", "")
                    t = (e.get("main") or {}).get("temp")
                    w = (e.get("weather") or [{}])[0].get("description", "")
                    lines.append(f"- {dt_txt}: {t}°C, {w}")
        return "\n".join(lines)
    except Exception as exc:
        return f"Weather lookup unavailable: {exc}"


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("travel-planning-agent").model_dump()


@router.post("/plan")
async def plan_trip(payload: TravelPlanRequest, request: Request) -> Any:
    groq_key = get_env_value("GROQ_API_KEY")
    tavily_key = get_env_value("TAVILY_API_KEY")
    weather_key = get_env_value("OPENWEATHER_API_KEY")
    missing = [k for k in REQUIRED_KEYS if not get_env_value(k)]
    if missing:
        return JSONResponse(
            status_code=428,
            content={
                "error": "API_KEY_REQUIRED",
                "message": "TravelBrain requires GROQ_API_KEY, TAVILY_API_KEY, and OPENWEATHER_API_KEY in ai-hub/.env.",
                "details": {
                    "missing_keys": missing,
                    "instructions": "Configure the missing keys inside ai-hub/.env and restart the backend.",
                },
            },
        )

    async def event_stream() -> AsyncGenerator[str, None]:
        def _sse(event: str, data: dict[str, Any]) -> str:
            return f"event: {event}\ndata: {json.dumps(data)}\n\n"

        try:
            query = (
                f"Plan a {payload.days}-day trip from {payload.origin} to {payload.destination} "
                f"starting {payload.start_date} with a budget of ${payload.budget:.0f} USD. "
                f"Preferences: {payload.preferences or 'balanced sightseeing and comfort'}."
            )

            # Full repo runner if optional DATABASE_URL & AVIATIONSTACK_API_KEY are also set
            if get_env_value("DATABASE_URL") and get_env_value("AVIATIONSTACK_API_KEY"):
                yield _sse("progress", {
                    "step": "full_graph",
                    "status": "running",
                    "label": "TravelBrain MCP Graph",
                    "detail": "Running full Postgres + AviationStack + Tavily + Weather MCP graph...",
                })
                if str(TRAVEL_REPO) not in sys.path:
                    sys.path.insert(0, str(TRAVEL_REPO))
                from src.graph.runner import run_travel_agent  # type: ignore

                result = await asyncio.wait_for(asyncio.to_thread(run_travel_agent, query), timeout=180.0)
                if not await request.is_disconnected():
                    yield _sse("complete", result)
                return

            from langchain_groq import ChatGroq

            prompts = _load_travel_prompts()
            llm = ChatGroq(api_key=groq_key, model=settings.GROQ_MODEL, temperature=0.4)

            # 1. Flight Agent
            yield _sse("progress", {
                "step": "flight_agent",
                "status": "running",
                "label": "Flight Route Agent",
                "detail": f"Estimating route options from {payload.origin} to {payload.destination}...",
            })
            flight_prompt = prompts["FLIGHT_AGENT_PROMPT"].format(
                query=query,
                airport_data=f"Origin: {payload.origin}, Destination: {payload.destination}",
                airline_data="Major international and regional carriers serving this corridor.",
            )
            flight_res = await asyncio.wait_for(asyncio.to_thread(llm.invoke, flight_prompt), timeout=45.0)
            flight_results = str(flight_res.content).strip()
            yield _sse("progress", {
                "step": "flight_agent",
                "status": "completed",
                "label": "Flight Route Agent",
                "detail": "Flight route and fare range prepared.",
            })

            if await request.is_disconnected():
                return

            # 2. Hotel & Weather Agents (parallel live API calls)
            yield _sse("progress", {
                "step": "hotel_agent",
                "status": "running",
                "label": "Hotel & Weather Agents",
                "detail": f"Fetching live Tavily stays and OpenWeather forecast for {payload.destination}...",
            })
            hotel_results, weather_results = await asyncio.gather(
                _fetch_tavily_hotels(str(tavily_key), f"Best hotels in {payload.destination} budget ${payload.budget:.0f} {payload.preferences}"),
                _fetch_openweather(str(weather_key), payload.destination),
            )
            yield _sse("progress", {
                "step": "hotel_agent",
                "status": "completed",
                "label": "Hotel & Weather Agents",
                "detail": "Retrieved live accommodation options and weather conditions.",
            })

            if await request.is_disconnected():
                return

            # 3. Itinerary Agent
            yield _sse("progress", {
                "step": "itinerary_agent",
                "status": "running",
                "label": "Itinerary Planner Agent",
                "detail": f"Building {payload.days}-day schedule within ${payload.budget:.0f} budget...",
            })
            itin_prompt = prompts["ITINERARY_AGENT_PROMPT"].format(
                user_query=query,
                flight_results=flight_results,
                hotel_results=hotel_results,
                weather_results=weather_results,
            )
            itin_res = await asyncio.wait_for(asyncio.to_thread(llm.invoke, itin_prompt), timeout=60.0)
            itinerary = str(itin_res.content).strip()
            yield _sse("progress", {
                "step": "itinerary_agent",
                "status": "completed",
                "label": "Itinerary Planner Agent",
                "detail": "Day by day itinerary assembled.",
            })

            yield _sse("complete", {
                "flight_results": flight_results,
                "hotel_results": hotel_results,
                "weather_results": weather_results,
                "itinerary": itinerary,
                "answer": itinerary,
            })
        except Exception as exc:
            yield _sse("error", {
                "error": "TRAVEL_PLAN_FAILED",
                "message": "TravelBrain agent execution failed.",
                "details": {"reason": str(exc)},
            })

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
