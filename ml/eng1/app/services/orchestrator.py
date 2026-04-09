"""
app/services/orchestrator.py
Async orchestrator for the geospatial pipeline.

Runs satellite image fetching concurrently for current and baseline tiles,
then offloads CPU-bound inference (YOLO, OpenCV) to a thread pool executor
so the FastAPI event loop stays unblocked.
"""
import asyncio
import datetime
from functools import partial

import structlog

from app.core.config import get_settings
from app.models.schemas import GeospatialPayload, GeospatialRequest, Location
from app.services.change_detection import CloudMaskError, calculate_change_detection
from app.services.detection import run_object_detection
from app.services.satellite import SatelliteUnavailableError, fetch_satellite_image

logger = structlog.get_logger(__name__)


async def run_geospatial_analysis(req: GeospatialRequest) -> GeospatialPayload:
    """
    Full async pipeline:
      1. Fetch current + baseline satellite tiles concurrently.
      2. Run YOLO detection on current tile (CPU-bound, in executor).
      3. Run change detection (CPU-bound, in executor).
      4. Compose and return GeospatialPayload.

    Raises:
        SatelliteUnavailableError: propagated to API layer → 503.
    """
    settings = get_settings()
    loop = asyncio.get_running_loop()

    today = datetime.date.today().isoformat()
    baseline = (
        datetime.date.today() - datetime.timedelta(days=settings.baseline_days)
    ).isoformat()

    logger.info(
        "orchestrator_start",
        entity=req.entity_name,
        lat=req.lat,
        lng=req.lng,
        today=today,
        baseline=baseline,
    )

    # 1. Fetch both tiles concurrently
    fetch_current = partial(fetch_satellite_image, req.lat, req.lng, today)
    fetch_baseline = partial(fetch_satellite_image, req.lat, req.lng, baseline)

    img_current, img_baseline = await asyncio.gather(
        loop.run_in_executor(None, fetch_current),
        loop.run_in_executor(None, fetch_baseline),
    )

    # 2. Object detection on current tile (CPU-bound)
    detection_result = await loop.run_in_executor(
        None, partial(run_object_detection, img_current)
    )

    # 3. Change detection (CPU-bound) — handle cloud contamination gracefully
    try:
        change_result = await loop.run_in_executor(
            None, partial(calculate_change_detection, img_current, img_baseline)
        )
    except CloudMaskError as exc:
        logger.warning("cloud_mask_fallback", reason=str(exc))
        from app.models.schemas import ChangeDetectionResult
        change_result = ChangeDetectionResult(
            new_construction=False,
            percent_change=0.0,
            cloud_masked=True,
        )

    # Build image URL — in production this would be a signed S3/GCS URL.
    # We reference the cached file via the mounted StaticFiles route.
    import hashlib
    cache_key = hashlib.sha256(f"{req.lat:.6f}_{req.lng:.6f}_{today}".encode()).hexdigest()
    image_url = f"http://localhost:8001/images/{cache_key}.png"

    logger.info("orchestrator_complete", entity=req.entity_name)

    return GeospatialPayload(
        location=Location(lat=req.lat, lng=req.lng),
        image_url=image_url,
        detections=detection_result,
        change_detection=change_result,
    )
