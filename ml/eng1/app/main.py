"""
app/main.py
FastAPI application factory.
Configures logging and routes at startup.
"""
from contextlib import asynccontextmanager

import structlog
from fastapi import FastAPI

from app.api.routes import router
from app.core.config import get_settings
from app.core.logging import configure_logging


@asynccontextmanager
async def lifespan(app: FastAPI):
    """Startup: configure logging and warm up the YOLO model singleton."""
    settings = get_settings()
    configure_logging(settings.log_level)
    log = structlog.get_logger("lifespan")

    log.info("startup_begin", model_weights=settings.model_weights)

    # Eagerly load YOLO so the first request is not slow
    from app.services.detection import _load_model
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
    from fastapi.staticfiles import StaticFiles
    import os
    os.makedirs("data/image_cache", exist_ok=True)
    app.mount("/images", StaticFiles(directory="data/image_cache"), name="images")
    return app


app = create_app()
