from __future__ import annotations

from fastapi import FastAPI, Request
from fastapi.exceptions import RequestValidationError
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from core.config import settings
from routers import blog, chest, diabetes, diamond, doclify, flight, heart, market, system, travel

app = FastAPI(
    title="AI Projects Hub API",
    description="Unified FastAPI backend exposing all 9 AI project pipelines.",
    version="1.0.0",
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins_list,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


@app.exception_handler(RequestValidationError)
async def validation_exception_handler(_request: Request, exc: RequestValidationError) -> JSONResponse:
    return JSONResponse(
        status_code=422,
        content={
            "error": "VALIDATION_ERROR",
            "message": "One or more input fields failed validation.",
            "details": {"errors": exc.errors()},
        },
    )


@app.exception_handler(Exception)
async def unhandled_exception_handler(_request: Request, exc: Exception) -> JSONResponse:
    return JSONResponse(
        status_code=500,
        content={
            "error": "INTERNAL_SERVER_ERROR",
            "message": "An unexpected server error occurred.",
            "details": {"reason": str(exc)},
        },
    )


app.include_router(system.router)
app.include_router(chest.router)
app.include_router(diabetes.router)
app.include_router(heart.router)
app.include_router(diamond.router)
app.include_router(flight.router)
app.include_router(blog.router)
app.include_router(doclify.router)
app.include_router(travel.router)
app.include_router(market.router)
