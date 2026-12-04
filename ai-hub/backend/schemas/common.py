from __future__ import annotations

from typing import Any, Literal
from pydantic import BaseModel, Field


ProjectStatus = Literal["ready", "missing_model", "missing_api_key", "partial"]


class ErrorResponse(BaseModel):
    error: str
    message: str
    details: dict[str, Any] = Field(default_factory=dict)


class FieldOption(BaseModel):
    label: str
    value: str | int | float


class FieldSchema(BaseModel):
    name: str
    label: str
    type: Literal["number", "integer", "select", "text", "textarea", "date", "file"]
    required: bool = True
    min: float | None = None
    max: float | None = None
    step: float | None = None
    default: Any = None
    placeholder: str | None = None
    helper: str | None = None
    options: list[FieldOption] | None = None


class ProjectSummary(BaseModel):
    slug: str
    title: str
    category: Literal["Medical", "Regression", "Generative AI", "Agentic AI"]
    description: str
    status: ProjectStatus
    status_label: str
    status_reason: str | None = None
    repo_url: str
    repo_path: str
    icon: str
    required_env_keys: list[str] = Field(default_factory=list)
    missing_env_keys: list[str] = Field(default_factory=list)
    missing_models: list[str] = Field(default_factory=list)
    setup_instructions: str | None = None
    medical_disclaimer: bool = False


class ProjectMeta(ProjectSummary):
    fields: list[FieldSchema] = Field(default_factory=list)
    sample_data: dict[str, Any] = Field(default_factory=dict)
    about: dict[str, Any] = Field(default_factory=dict)
