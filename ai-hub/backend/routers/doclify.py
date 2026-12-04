from __future__ import annotations

import asyncio
import io
import json
import os
import re
import shutil
import tempfile
import zipfile
from pathlib import Path
from typing import Any, AsyncGenerator

import pathspec
from fastapi import APIRouter, File, Form, Request, UploadFile
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field

from core.config import WORKSPACE_ROOT, get_env_value
from services.registry import get_project_meta

router = APIRouter(prefix="/api/doclify", tags=["doclify"])

DOCLIFY_ROOT = WORKSPACE_ROOT / "Generative-AI" / "CLI-for-Docs-Doclify" / "doclify"
MAX_ZIP_BYTES = 20 * 1024 * 1024
ALLOWED_SUFFIXES = {".py", ".md", ".txt", ".ipynb", ".ts", ".tsx", ".js", ".json", ".yaml", ".yml"}


def _error(status_code: int, error: str, message: str, details: dict[str, Any] | None = None) -> JSONResponse:
    return JSONResponse(status_code=status_code, content={"error": error, "message": message, "details": details or {}})


def _load_gitignore_spec(base_dir: Path) -> pathspec.PathSpec:
    patterns: list[str] = [".git/", ".venv/", "node_modules/", "__pycache__/"]
    builtin_ignore = DOCLIFY_ROOT / "resources" / "Python.gitignore"
    if builtin_ignore.is_file():
        patterns.extend(builtin_ignore.read_text(encoding="utf-8", errors="ignore").splitlines())
    user_ignore = base_dir / ".gitignore"
    if user_ignore.is_file():
        patterns.extend(user_ignore.read_text(encoding="utf-8", errors="ignore").splitlines())
    return pathspec.PathSpec.from_lines("gitignore", patterns)


def _scan_directory(base_dir: Path) -> dict[str, Any]:
    spec = _load_gitignore_spec(base_dir)
    files: list[dict[str, Any]] = []
    for p in sorted(base_dir.rglob("*")):
        if not p.is_file():
            continue
        rel = p.relative_to(base_dir).as_posix()
        if spec.match_file(rel):
            continue
        size = p.stat().st_size
        if size == 0:
            continue
        if p.suffix.lower() in ALLOWED_SUFFIXES:
            files.append({"path": rel, "size": size, "ext": p.suffix.lower()})
        if len(files) >= 300:
            break

    tree: dict[str, Any] = {"name": base_dir.name, "type": "dir", "children": []}
    for item in files:
        parts = item["path"].split("/")
        cursor = tree
        for idx, part in enumerate(parts):
            is_last = idx == len(parts) - 1
            if is_last:
                cursor["children"].append({"name": part, "type": "file", "path": item["path"], "size": item["size"]})
            else:
                nxt = next((c for c in cursor["children"] if c["type"] == "dir" and c["name"] == part), None)
                if nxt is None:
                    nxt = {"name": part, "type": "dir", "children": []}
                    cursor["children"].append(nxt)
                cursor = nxt

    return {
        "project_name": base_dir.name,
        "total_files": len(files),
        "files": files,
        "tree": tree,
    }


def _resolve_folder(folder_path: str) -> Path:
    raw = folder_path.strip()
    if not raw:
        raise ValueError("Folder path cannot be empty.")
    candidate = Path(raw)
    if not candidate.is_absolute():
        candidate = (WORKSPACE_ROOT / raw).resolve()
    else:
        candidate = candidate.resolve()
    if not candidate.exists() or not candidate.is_dir():
        raise FileNotFoundError(f"Directory does not exist: {candidate}")
    return candidate


def _extract_zip_safely(zip_bytes: bytes, dest_dir: Path) -> None:
    with zipfile.ZipFile(io.BytesIO(zip_bytes)) as zf:
        for member in zf.infolist():
            member_path = (dest_dir / member.filename).resolve()
            if not str(member_path).startswith(str(dest_dir.resolve())):
                raise ValueError("Unsafe zip archive path detected.")
        zf.extractall(dest_dir)


@router.get("/meta")
async def get_meta() -> dict[str, Any]:
    return get_project_meta("doclify").model_dump()


@router.post("/scan")
async def scan_project(
    folder_path: str | None = Form(default=None),
    archive: UploadFile | None = File(default=None),
) -> Any:
    if archive is not None and archive.filename:
        if not archive.filename.lower().endswith(".zip"):
            return _error(400, "INVALID_FILE_TYPE", "Only .zip project archives are supported.")
        raw = await archive.read()
        if not raw:
            return _error(400, "EMPTY_FILE", "The uploaded zip archive is empty.")
        if len(raw) > MAX_ZIP_BYTES:
            return _error(413, "FILE_TOO_LARGE", "Zip archive exceeds the 20 MB limit.")
        temp_dir = Path(tempfile.mkdtemp(prefix="doclify_scan_"))
        try:
            _extract_zip_safely(raw, temp_dir)
            roots = [p for p in temp_dir.iterdir() if p.is_dir() and p.name != "__MACOSX"]
            scan_root = roots[0] if len(roots) == 1 else temp_dir
            result = _scan_directory(scan_root)
            result["project_name"] = Path(archive.filename).stem
            return result
        except zipfile.BadZipFile:
            return _error(400, "INVALID_ZIP", "The uploaded file is not a valid zip archive.")
        except Exception as exc:
            return _error(400, "SCAN_FAILED", "Failed to scan uploaded zip archive.", {"reason": str(exc)})
        finally:
            shutil.rmtree(temp_dir, ignore_errors=True)

    if not folder_path or not folder_path.strip():
        return _error(400, "MISSING_INPUT", "Provide a folder path or upload a .zip project archive.")
    try:
        resolved = _resolve_folder(folder_path)
        return _scan_directory(resolved)
    except FileNotFoundError as exc:
        return _error(404, "FOLDER_NOT_FOUND", str(exc))
    except Exception as exc:
        return _error(400, "SCAN_FAILED", "Failed to scan directory.", {"reason": str(exc)})


class DoclifyGenerateRequest(BaseModel):
    folder_path: str = Field(..., min_length=1)
    model: str = Field(default="openai/gpt-oss-20b")


@router.post("/generate")
async def generate_docs(payload: DoclifyGenerateRequest, request: Request) -> Any:
    groq_key = get_env_value("GROQ_API_KEY")
    if not groq_key:
        return _error(
            428,
            "API_KEY_REQUIRED",
            "GROQ_API_KEY is required to generate AI documentation with Doclify.",
            {
                "missing_keys": ["GROQ_API_KEY"],
                "instructions": "Add GROQ_API_KEY=gsk_... to ai-hub/.env and restart the backend.",
            },
        )

    try:
        target_dir = _resolve_folder(payload.folder_path)
    except FileNotFoundError as exc:
        return _error(404, "FOLDER_NOT_FOUND", str(exc))
    except Exception as exc:
        return _error(400, "INVALID_PATH", str(exc))

    scan_result = _scan_directory(target_dir)
    if scan_result["total_files"] == 0:
        return _error(400, "NO_SUPPORTED_FILES", "No supported source or documentation files were found in that folder.")

    async def event_stream() -> AsyncGenerator[str, None]:
        def _sse(event: str, data: dict[str, Any]) -> str:
            return f"event: {event}\ndata: {json.dumps(data)}\n\n"

        try:
            from groq import Groq

            client = Groq(api_key=groq_key)
            batch_prompt_path = DOCLIFY_ROOT / "prompts" / "batch_summary.txt"
            final_prompt_path = DOCLIFY_ROOT / "prompts" / "final_summary.txt"
            batch_tpl = batch_prompt_path.read_text(encoding="utf-8") if batch_prompt_path.exists() else "Summarize this file:\n{code}"
            final_tpl = final_prompt_path.read_text(encoding="utf-8") if final_prompt_path.exists() else "Create a README for {project_name}:\n{summaries}"

            selected_files = scan_result["files"][:8]
            yield _sse("progress", {
                "step": "scan",
                "status": "completed",
                "label": "Scanned Repository",
                "detail": f"Found {scan_result['total_files']} files; summarizing top {len(selected_files)} source files.",
            })

            def _read_clean_content(fp: Path) -> str:
                raw_text = fp.read_text(encoding="utf-8", errors="ignore")
                if fp.suffix.lower() == ".ipynb":
                    try:
                        nb = json.loads(raw_text)
                        cells = []
                        for cell in nb.get("cells", []):
                            src = "".join(cell.get("source", []))
                            if src.strip():
                                cells.append(f"[{cell.get('cell_type', 'code')}]\n{src}")
                        return "\n\n".join(cells)[:4000]
                    except Exception:
                        pass
                return raw_text[:4000]

            async def _groq_complete(prompt_text: str, timeout_sec: float = 45.0) -> str:
                for attempt in range(2):
                    try:
                        resp = await asyncio.wait_for(
                            asyncio.to_thread(
                                client.chat.completions.create,
                                model=payload.model,
                                messages=[{"role": "user", "content": prompt_text}],
                                temperature=0,
                            ),
                            timeout=timeout_sec,
                        )
                        return re.sub(r"<think>.*?</think>", "", resp.choices[0].message.content or "", flags=re.DOTALL).strip()
                    except Exception as err:
                        if "429" in str(err) and attempt == 0:
                            await asyncio.sleep(3.0)
                            continue
                        raise
                return ""

            summaries: list[dict[str, str]] = []
            for idx, item in enumerate(selected_files, start=1):
                if await request.is_disconnected():
                    return
                file_path = target_dir / item["path"]
                content = _read_clean_content(file_path)
                yield _sse("progress", {
                    "step": f"file-{idx}",
                    "status": "running",
                    "label": f"Summarizing {item['path']}",
                    "detail": f"File {idx} of {len(selected_files)}",
                })
                prompt = batch_tpl.replace("{file_path}", item["path"]).replace("{code}", content)
                if content not in prompt:
                    prompt = f"File: {item['path']}\n\n{prompt}\n\n```text\n{content}\n```"
                summary_text = await _groq_complete(prompt, timeout_sec=45.0)
                summaries.append({"path": item["path"], "summary": summary_text})

            yield _sse("progress", {
                "step": "readme",
                "status": "running",
                "label": "Synthesizing README Outline",
                "detail": "Combining file summaries into project documentation...",
            })

            joined = "\n\n".join(f"### {s['path']}\n{s['summary']}" for s in summaries)
            final_prompt = final_tpl.replace("{project_name}", scan_result["project_name"]).replace("{summaries}", joined)
            if joined not in final_prompt:
                final_prompt = f"Project: {scan_result['project_name']}\n\n{final_prompt}\n\n{joined}"

            readme_md = await _groq_complete(final_prompt, timeout_sec=60.0)

            yield _sse("complete", {
                "project_name": scan_result["project_name"],
                "total_files": scan_result["total_files"],
                "tree": scan_result["tree"],
                "file_summaries": summaries,
                "readme_markdown": readme_md,
            })
        except Exception as exc:
            yield _sse("error", {
                "error": "DOCLIFY_FAILED",
                "message": "Doclify documentation generation failed.",
                "details": {"reason": str(exc)},
            })

    return StreamingResponse(
        event_stream(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "Connection": "keep-alive"},
    )
