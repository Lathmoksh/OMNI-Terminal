"""
app/services/detection.py
YOLOv8 object detection service.

Key production decisions:
  - Model is loaded ONCE at startup via a module-level singleton (lru_cache).
    No per-request model loading — avoids multi-second latency and OOM risk.
  - Weights path is driven by the MODEL_WEIGHTS env var, making it trivial
    to swap in a checkpoint fine-tuned on xView / DOTA aerial imagery.
  - Vehicle classes: COCO IDs 2 (car), 5 (bus), 7 (truck).
  - Building counting: only activates when the model exposes a 'building' class
    (e.g. xView label 73). Logs a warning on standard COCO weights.
  - Activity score: sigmoid of vehicle-density-per-km² — not a raw ratio.
"""
import math
from functools import lru_cache
from pathlib import Path

import numpy as np
import structlog
import torch
from ultralytics import YOLO
from ultralytics.nn.tasks import DetectionModel

# PyTorch 2.6+ security fix for loading YOLOv8 models
torch.serialization.add_safe_globals([DetectionModel])

from app.core.config import get_settings
from app.models.schemas import BoundingBox, DetectionResult

logger = structlog.get_logger(__name__)

# COCO class IDs we consider "vehicles"
_VEHICLE_CLASS_IDS: set[int] = {2, 5, 7}

# Approximate bounding-box area in km² for a ±0.01° offset around a lat/lng point
# at mid-latitudes. Used to normalise vehicle density.
# Area ≈ (0.02° lat × 111 km/°) × (0.02° lng × 111 km/°) ≈ 4.93 km²
_APPROX_BBOX_AREA_KM2: float = 4.93


@lru_cache(maxsize=1)
def _load_model() -> YOLO:
    """Singleton YOLO model — loaded once, shared across all requests."""
    weights = get_settings().model_weights
    logger.info("yolo_model_loading", weights=weights)
    
    # Bypass PyTorch 2.6 weights_only=True default which breaks ultralytics
    _old_load = torch.load
    def _safe_load(*args, **kwargs):
        kwargs["weights_only"] = False
        return _old_load(*args, **kwargs)
        
    torch.load = _safe_load
    try:
        model = YOLO(weights)
    finally:
        torch.load = _old_load
        
    logger.info("yolo_model_ready", weights=weights)
    return model


def _sigmoid(x: float) -> float:
    """Maps any real number to (0, 1). Used to normalise vehicle density."""
    return 1.0 / (1.0 + math.exp(-x))


def _activity_score_from_density(vehicle_count: int) -> float:
    """
    Convert raw vehicle count to an activity score in [0, 1].
    Uses a sigmoid centred at ~50 vehicles/km² (mid-activity reference point).
    Score ≈ 0.5 at 50 v/km², ≈ 0.95 at 150 v/km².
    """
    density = vehicle_count / _APPROX_BBOX_AREA_KM2
    # Shift so that 50 vehicles/km² maps to sigmoid input ≈ 0
    return round(_sigmoid((density - 50) / 20), 4)


def run_object_detection(image: np.ndarray) -> DetectionResult:
    """
    Run YOLOv8 on the given BGR uint8 image array.

    Args:
        image: uint8 BGR NumPy array from the satellite service.

    Returns:
        DetectionResult with vehicle + building counts, activity score,
        and raw bounding boxes.
    """
    model = _load_model()
    settings = get_settings()

    results = model(image, conf=settings.detection_confidence, verbose=False)

    vehicle_count = 0
    building_count = 0
    boxes_out: list[BoundingBox] = []
    building_class_available = False

    for r in results:
        for box in r.boxes:
            cls_id = int(box.cls[0].item())
            conf = float(box.conf[0].item())
            class_name: str = model.names.get(cls_id, str(cls_id))
            x1, y1, x2, y2 = [round(v, 2) for v in box.xyxy[0].tolist()]

            if cls_id in _VEHICLE_CLASS_IDS:
                vehicle_count += 1
                boxes_out.append(
                    BoundingBox(
                        class_label=class_name,
                        confidence=round(conf, 4),
                        x_min=x1,
                        y_min=y1,
                        x_max=x2,
                        y_max=y2,
                    )
                )
            # Check for 'building' class (present in xView/DOTA fine-tunes)
            elif class_name.lower() == "building":
                building_class_available = True
                building_count += 1
                boxes_out.append(
                    BoundingBox(
                        class_label=class_name,
                        confidence=round(conf, 4),
                        x_min=x1,
                        y_min=y1,
                        x_max=x2,
                        y_max=y2,
                    )
                )

    if not building_class_available:
        logger.warning(
            "building_class_not_available",
            model_weights=settings.model_weights,
            note="Use an xView/DOTA fine-tuned checkpoint for building detection.",
        )

    activity = _activity_score_from_density(vehicle_count)

    logger.info(
        "detection_complete",
        vehicles=vehicle_count,
        buildings=building_count,
        activity_score=activity,
    )

    return DetectionResult(
        vehicles=vehicle_count,
        buildings=building_count,
        activity_score=activity,
        raw_boxes=boxes_out,
    )
