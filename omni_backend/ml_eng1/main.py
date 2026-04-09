"""
app/main.py
FastAPI application factory.
Configures logging and routes at startup.
"""
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI

from ml_eng1.api.routes import router
from ml_eng1.core.config import get_settings
from ml_eng1.core.logging import configure_logging


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: configure logging and warm up the YOLO model singleton."""
    settings = get_settings()
    configure_logging(settings.log_level)
    log = structlog.get_logger("lifespan")

    log.info("startup_begin", model_weights=settings.model_weights)

    # Eagerly load YOLO so the first request is not slow
    from ml_eng1.services.detection import _load_model
    _load_model()

    log.info("startup_complete")
    yield
    log.info("shutdown")


def create_app() -> FastAPI:
    app = FastAPI(
        title="OMNI Terminal — ML Engineer 1: Vision & Geospatial",
        version="1.0.0",
        description=(
            "Production-grade satellite imagery analysis microservice. "
            "Fetches Sentinel-2 tiles, runs YOLOv8 object detection, "
            "and performs cloud-robust structural change detection."
        ),
        lifespan=lifespan,
    )
    app.include_router(router)
    return app


app = create_app()
