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

from ml_eng1.core.config import get_settings
from ml_eng1.models.schemas import GeospatialPayload, GeospatialRequest, Location
from ml_eng1.services.change_detection import CloudMaskError, calculate_change_detection
from ml_eng1.services.detection import run_object_detection
from ml_eng1.services.satellite import SatelliteUnavailableError, fetch_satellite_image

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
    detection_result, annotated_img = await loop.run_in_executor(
        None, partial(run_object_detection, img_current)
    )

    # 3. Change detection (CPU-bound) — handle cloud contamination gracefully
    try:
        change_result = await loop.run_in_executor(
            None, partial(calculate_change_detection, img_current, img_baseline)
        )
    except CloudMaskError as exc:
        logger.warning("cloud_mask_fallback", reason=str(exc))
        from ml_eng1.models.schemas import ChangeDetectionResult
        change_result = ChangeDetectionResult(
            new_construction=False,
            percent_change=0.0,
            cloud_masked=True,
        )

    # 4. Save images to Django MEDIA dir and return HTTP paths
    import os
    import cv2
    import hashlib
    media_dir = os.path.join(settings.image_cache_dir.parent.parent, "media", "satellite_cache")
    os.makedirs(media_dir, exist_ok=True)
    
    cache_key = hashlib.sha256(f"{req.lat:.6f}_{req.lng:.6f}_{today}".encode()).hexdigest()
    
    current_path = os.path.join(media_dir, f"{cache_key}.png")
    annotated_path = os.path.join(media_dir, f"{cache_key}_annotated.png")
    baseline_path = os.path.join(media_dir, f"{cache_key}_baseline.png")
    
    # Save the images using cv2
    loop.run_in_executor(None, partial(cv2.imwrite, current_path, img_current))
    loop.run_in_executor(None, partial(cv2.imwrite, annotated_path, annotated_img))
    loop.run_in_executor(None, partial(cv2.imwrite, baseline_path, img_baseline))
    
    base_url = f"/media/satellite_cache"

    logger.info("orchestrator_complete", entity=req.entity_name)

    return GeospatialPayload(
        location=Location(lat=req.lat, lng=req.lng),
        image_url=f"{base_url}/{cache_key}.png",
        annotated_image_url=f"{base_url}/{cache_key}_annotated.png",
        baseline_image_url=f"{base_url}/{cache_key}_baseline.png",
        detections=detection_result,
        change_detection=change_result,
    )
