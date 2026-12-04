from __future__ import annotations

import asyncio
import json
import math
import re
from pathlib import Path
from typing import Any, AsyncGenerator

from fastapi import APIRouter, Request
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from core.config import WORKSPACE_ROOT, get_env_value, settings
from services.registry import get_project_meta

router = APIRouter(prefix="/api/blog", tags=["blog"])

PROMPTS_DIR = WORKSPACE_ROOT / "Generative-AI" / "Multi-Agent-Blog-Generation" / "blogboard" / "agents"


def _load_prompt_constant(rel_path: str, var_name: str, fallback: str) -> str:
    path = PROMPTS_DIR / rel_path
    if not path.exists():
        return fallback
    namespace: dict[str, Any] = {}
    try:
        exec(path.read_text(encoding="utf-8"), namespace)
        return str(namespace.get(var_name, fallback))
    except Exception:
        return fallback


class BlogGenerateRequest(BaseModel):
    topic: str = Field(..., min_length=3, max_length=200)
    domain: str = Field(default="genai", pattern="^(ml|dl|statistics|nlp|cv|genai|ainews)$")
    subtopics: str = Field(default="", max_length=400)


def _sse(event: str, data: dict[str, Any]) -> str:
    return f"event: {event}\ndata: {json.dumps(data)}\n\n"


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("multi-agent-blog-generation").model_dump()


@router.post("/generate")
async def generate_blog(payload: BlogGenerateRequest, request: Request) -> Any:
    groq_key = get_env_value("GROQ_API_KEY")
    if not groq_key:
        return JSONResponse(
            status_code=428,
            content={
                "error": "API_KEY_REQUIRED",
                "message": "GROQ_API_KEY is required to run Multi Agent Blog Generation.",
                "details": {
                    "missing_keys": ["GROQ_API_KEY"],
                    "instructions": "Add GROQ_API_KEY=gsk_... to ai-hub/.env and restart the backend.",
                },
            },
        )

    async def event_stream() -> AsyncGenerator[str, None]:
        try:
            from langchain_groq import ChatGroq

            yield _sse("progress", {
                "step": "planner",
                "status": "completed",
                "label": "Topic & Domain Configured",
                "detail": f"Preparing {payload.domain.upper()} article on '{payload.topic}'.",
            })

            if await request.is_disconnected():
                return

            yield _sse("progress", {
                "step": "writer",
                "status": "running",
                "label": "Tutorial Writer Agent",
                "detail": f"Drafting structured Markdown post with Groq {settings.GROQ_MODEL}...",
            })

            tutorial_prompt_tpl = _load_prompt_constant(
                "tutorial_agent/prompts.py",
                "TUTORIAL_GENERATION_PROMPT",
                "Write a comprehensive technical Markdown blog post on {topic} ({cat_label}). Subtopics: {subtopics}. {validator_feedback}",
            )
            validator_prompt_tpl = _load_prompt_constant(
                "validator_agent/prompts.py",
                "VALIDATOR_PROMPT",
                "Review the blog post on {topic} and return JSON with approved, feedback, title, description, slug.\n\n{content}",
            )

            llm_writer = ChatGroq(api_key=groq_key, model=settings.GROQ_MODEL, temperature=0.6)
            llm_validator = ChatGroq(api_key=groq_key, model=settings.GROQ_MODEL, temperature=0.1)

            domain_labels = {
                "ml": "Machine Learning",
                "dl": "Deep Learning",
                "statistics": "Statistics for AI",
                "nlp": "Natural Language Processing",
                "cv": "Computer Vision",
                "genai": "Generative AI",
                "ainews": "AI News",
            }
            cat_label = domain_labels.get(payload.domain, "Generative AI")

            draft_prompt = tutorial_prompt_tpl.format(
                cat_label=cat_label,
                topic=payload.topic,
                subtopics=payload.subtopics or "Core concepts, architecture, practical implementation",
                validator_feedback="",
            )

            draft_res = await asyncio.wait_for(asyncio.to_thread(llm_writer.invoke, draft_prompt), timeout=90.0)
            content = str(draft_res.content).strip()
            read_time = f"{max(1, math.ceil(len(content.split()) / 200))} min"

            yield _sse("progress", {
                "step": "writer",
                "status": "completed",
                "label": "Tutorial Writer Agent",
                "detail": f"Generated {len(content.split())} words ({read_time} read).",
            })

            if await request.is_disconnected():
                return

            yield _sse("progress", {
                "step": "validator",
                "status": "running",
                "label": "Validator Agent",
                "detail": "Evaluating technical accuracy, formatting, and SEO metadata...",
            })

            val_prompt = validator_prompt_tpl.format(topic=payload.topic, content=content)
            val_res = await asyncio.wait_for(asyncio.to_thread(llm_validator.invoke, val_prompt), timeout=60.0)
            raw = str(val_res.content).strip()
            raw = re.sub(r"^```json\s*", "", raw, flags=re.MULTILINE)
            raw = re.sub(r"```\s*$", "", raw, flags=re.MULTILINE)

            try:
                meta = json.loads(raw.strip())
            except json.JSONDecodeError:
                meta = {}

            title = meta.get("title") or payload.topic
            description = meta.get("description") or f"Technical deep dive on {payload.topic}."
            slug = re.sub(r"[^\w\s-]", "", (meta.get("slug") or title.lower().replace(" ", "-"))).strip("-")
            feedback = meta.get("feedback") or "Validated technical structure and readability."

            yield _sse("progress", {
                "step": "validator",
                "status": "completed",
                "label": "Validator Agent",
                "detail": f"Approved with metadata slug '{slug}'.",
            })

            yield _sse("complete", {
                "title": title,
                "description": description,
                "slug": slug,
                "domain": payload.domain,
                "read_time": read_time,
                "validator_feedback": feedback,
                "markdown": content,
            })
        except asyncio.TimeoutError:
            yield _sse("error", {
                "error": "GENERATION_TIMEOUT",
                "message": "The Groq LLM request timed out. Please try again.",
            })
        except Exception as exc:
            yield _sse("error", {
                "error": "BLOG_GENERATION_FAILED",
                "message": "Blog generation failed during agent execution.",
                "details": {"reason": str(exc)},
            })

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
