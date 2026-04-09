"""
app/models/schemas.py
Strict Pydantic I/O models for the geospatial API.
All fields are required and validated — no silent None values.
"""
from typing import Annotated

from pydantic import BaseModel, Field


# ── Request ──────────────────────────────────────────────────────────────────

class GeospatialRequest(BaseModel):
    entity_name: Annotated[str, Field(min_length=1, max_length=200)]
    lat: Annotated[float, Field(ge=-90.0, le=90.0)]
    lng: Annotated[float, Field(ge=-180.0, le=180.0)]


# ── Sub-models ────────────────────────────────────────────────────────────────

class BoundingBox(BaseModel):
    class_label: str
    confidence: Annotated[float, Field(ge=0.0, le=1.0)]
    x_min: float
    y_min: float
    x_max: float
    y_max: float


class DetectionResult(BaseModel):
    vehicles: Annotated[int, Field(ge=0)]
    buildings: Annotated[int, Field(ge=0)]
    activity_score: Annotated[float, Field(ge=0.0, le=1.0)]
    raw_boxes: list[BoundingBox]


class ChangeDetectionResult(BaseModel):
    new_construction: bool
    percent_change: Annotated[float, Field(ge=0.0, le=100.0)]
    cloud_masked: bool  # True if one of the tiles was cloud-affected


class Location(BaseModel):
    lat: float
    lng: float


class GeospatialPayload(BaseModel):
    location: Location
    image_url: str          # Signed / local URL to the current satellite tile
    annotated_image_url: str # YOLO boxed image
    baseline_image_url: str  # 30-day old baseline image
    detections: DetectionResult
    change_detection: ChangeDetectionResult


# ── Response wrapper ─────────────────────────────────────────────────────────

class GeospatialResponse(BaseModel):
    """Outer envelope that matches the OMNI API contract."""
    geospatial: GeospatialPayload


# ── Health / Readiness ───────────────────────────────────────────────────────

class HealthResponse(BaseModel):
    status: str


class ReadinessResponse(BaseModel):
    status: str
    model_loaded: bool
    cache_dir_writable: bool
