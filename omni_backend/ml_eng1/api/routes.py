"""
app/api/routes.py
FastAPI route definitions.

Endpoints:
  POST /ml/geospatial  — main intelligence analysis endpoint
  GET  /health         — lightweight liveness probe
  GET  /readiness      — checks model loaded + cache dir writable
"""
import os
import uuid
from pathlib import Path

import structlog
from fastapi import APIRouter, HTTPException, Request
from fastapi.responses import JSONResponse

from ml_eng1.core.config import get_settings
from ml_eng1.core.logging import bind_request_id
from ml_eng1.models.schemas import (
    GeospatialRequest,
    GeospatialResponse,
    HealthResponse,
    ReadinessResponse,
)
from ml_eng1.services.orchestrator import run_geospatial_analysis
from ml_eng1.services.satellite import SatelliteUnavailableError

router = APIRouter()
logger = structlog.get_logger(__name__)


@router.post("/ml/geospatial", response_model=GeospatialResponse, status_code=200)
async def geospatial_intelligence(body: GeospatialRequest, request: Request):
    """
    Returns geospatial intelligence for a given lat/lng.

    - 200: Success with full GeospatialPayload.
    - 422: Invalid request body (handled automatically by FastAPI/Pydantic).
    - 503: Satellite imagery unavailable after all retries.
    - 500: Unexpected internal error (logged with full traceback).
    """
    request_id = str(uuid.uuid4())
    bind_request_id(request_id)

    logger.info(
        "geospatial_request",
        entity=body.entity_name,
        lat=body.lat,
        lng=body.lng,
    )

    try:
        payload = await run_geospatial_analysis(body)
    except SatelliteUnavailableError as exc:
        logger.error("satellite_unavailable", error=str(exc))
        raise HTTPException(
            status_code=503,
            detail=f"Satellite imagery unavailable: {exc}",
        )
    except Exception as exc:
        logger.exception("unexpected_error", error=str(exc))
        raise HTTPException(status_code=500, detail="Internal server error")

    return GeospatialResponse(geospatial=payload)


@router.get("/health", response_model=HealthResponse)
async def health():
    """Lightweight liveness probe — always returns 200 if the process is up."""
    return HealthResponse(status="ok")


@router.get("/readiness", response_model=ReadinessResponse)
async def readiness():
    """
    Readiness probe:
      - Checks YOLO model is loaded (imports it; loading it triggers lru_cache).
      - Checks the image cache directory is writable.
    Returns 503 if not ready.
    """
    settings = get_settings()
    model_ok = False
    cache_ok = False

    try:
        from ml_eng1.services.detection import _load_model
        _load_model()
        model_ok = True
    except Exception as exc:
        logger.warning("readiness_model_not_loaded", error=str(exc))

    try:
        cache_dir: Path = settings.image_cache_dir
        cache_dir.mkdir(parents=True, exist_ok=True)
        probe_file = cache_dir / ".write_probe"
        probe_file.write_text("ok")
        probe_file.unlink()
        cache_ok = True
    except Exception as exc:
        logger.warning("readiness_cache_not_writable", error=str(exc))

    body = ReadinessResponse(
        status="ready" if (model_ok and cache_ok) else "not_ready",
        model_loaded=model_ok,
        cache_dir_writable=cache_ok,
    )

    if not (model_ok and cache_ok):
        return JSONResponse(status_code=503, content=body.model_dump())

    return body
