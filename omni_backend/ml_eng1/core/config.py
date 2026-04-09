"""
app/core/config.py
Pydantic BaseSettings — loaded once at startup.
Any missing required variable causes an immediate, clear startup error.
"""
from functools import lru_cache
from pathlib import Path
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        case_sensitive=False,
        extra="ignore"
    )

    # ── Sentinel Hub ────────────────────────────────────────────────────────
    sh_client_id: str = ""
    sh_client_secret: str = ""

    # ── Object Detection ────────────────────────────────────────────────────
    # Path to YOLO weights. Override with a fine-tuned xView/DOTA checkpoint.
    model_weights: str = "yolov8s.pt"
    detection_confidence: float = 0.40  # YOLO box confidence threshold

    # ── Satellite caching ───────────────────────────────────────────────────
    image_cache_dir: Path = Path("data/image_cache")
    max_cloud_coverage: float = 0.20   # Reject tiles with >20 % cloud cover
    baseline_days: int = 30            # How many days back to fetch baseline

    # ── Change detection thresholds ─────────────────────────────────────────
    change_pixel_threshold: int = 30   # Min intensity delta to count as changed
    change_contour_min_area: float = 50.0  # Ignore diff blobs smaller than this px²

    # ── Logging ─────────────────────────────────────────────────────────────
    log_level: str = "INFO"

    # ── Server ──────────────────────────────────────────────────────────────
    port: int = 8001
    workers: int = 1


@lru_cache(maxsize=1)
def get_settings() -> Settings:
    """Return the singleton Settings instance parsed from the environment."""
    return Settings()
