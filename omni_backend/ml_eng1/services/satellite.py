"""
app/services/satellite.py
Sentinel Hub client with:
  - OAuth2 authentication via the sentinelhub SDK
  - tenacity retries (3 attempts, exponential backoff)
  - Cloud-coverage filtering (rejects tiles above threshold)
  - SHA256-keyed disk cache (never re-downloads the same tile)
  - Typed SatelliteUnavailableError for clean API error propagation
"""
import hashlib
import os
from datetime import datetime, timedelta
from pathlib import Path

import cv2
import numpy as np
import structlog
from sentinelhub import (
    BBox,
    CRS,
    DataCollection,
    MimeType,
    SentinelHubRequest,
    SHConfig,
)
from tenacity import (
    retry,
    retry_if_exception_type,
    stop_after_attempt,
    wait_exponential,
)

from ml_eng1.core.config import get_settings

logger = structlog.get_logger(__name__)


class SatelliteUnavailableError(Exception):
    """Raised when we cannot obtain a usable satellite tile after all retries."""


def _build_sh_config() -> SHConfig:
    settings = get_settings()
    cfg = SHConfig()
    cfg.sh_client_id = settings.sh_client_id
    cfg.sh_client_secret = settings.sh_client_secret
    return cfg


def _make_bbox(lat: float, lng: float, offset: float = 0.01) -> BBox:
    return BBox(
        bbox=[lng - offset, lat - offset, lng + offset, lat + offset],
        crs=CRS.WGS84,
    )


def _cache_key(lat: float, lng: float, date_str: str) -> str:
    raw = f"{lat:.6f}_{lng:.6f}_{date_str}"
    return hashlib.sha256(raw.encode()).hexdigest()


def _load_from_cache(cache_dir: Path, key: str) -> np.ndarray | None:
    path = cache_dir / f"{key}.png"
    if path.exists():
        img = cv2.imread(str(path))
        if img is not None:
            logger.debug("satellite_cache_hit", key=key)
            return img
    return None


def _save_to_cache(cache_dir: Path, key: str, img: np.ndarray) -> None:
    cache_dir.mkdir(parents=True, exist_ok=True)
    cv2.imwrite(str(cache_dir / f"{key}.png"), img)
    logger.debug("satellite_cache_save", key=key)


# ── Evalscript: True Colour (RGB) ────────────────────────────────────────────
_EVALSCRIPT_TRUE_COLOR = """
//VERSION=3
function setup() {
    return {
        input: ["B04", "B03", "B02"],
        output: { bands: 3, sampleType: "FLOAT32" }
    };
}
function evaluatePixel(sample) {
    return [3.5 * sample.B04, 3.5 * sample.B03, 3.5 * sample.B02];
}
"""


@retry(
    retry=retry_if_exception_type(Exception),
    stop=stop_after_attempt(3),
    wait=wait_exponential(multiplier=2, min=2, max=16),
    reraise=False,
)
def _request_image(
    bbox: BBox, time_interval: tuple[str, str], config: SHConfig
) -> np.ndarray | None:
    settings = get_settings()
    request = SentinelHubRequest(
        evalscript=_EVALSCRIPT_TRUE_COLOR,
        input_data=[
            SentinelHubRequest.input_data(
                data_collection=DataCollection.SENTINEL2_L2A,
                time_interval=time_interval,
                maxcc=settings.max_cloud_coverage,
            )
        ],
        responses=[SentinelHubRequest.output_response("default", MimeType.TIFF)],
        bbox=bbox,
        size=[512, 512],
        config=config,
    )
    data = request.get_data()
    if not data or data[0] is None:
        return None

    # Convert float [0,1] → uint8 [0,255], RGB → BGR for OpenCV
    img_f32 = np.clip(data[0], 0.0, 1.0) * 255.0
    img_u8 = img_f32.astype(np.uint8)
    img_bgr = cv2.cvtColor(img_u8, cv2.COLOR_RGB2BGR)
    return img_bgr


def fetch_satellite_image(lat: float, lng: float, date_str: str) -> np.ndarray:
    """
    Fetch (or load from cache) a 512×512 Sentinel-2 true-colour image.

    Args:
        lat:      Latitude of the point of interest.
        lng:      Longitude of the point of interest.
        date_str: Target date in 'YYYY-MM-DD'. A 30-day window ending on
                  this date is used to find the least-cloudy tile.

    Returns:
        uint8 BGR NumPy array [512, 512, 3].

    Raises:
        SatelliteUnavailableError: if Sentinel Hub returns no usable tile.
    """
    settings = get_settings()
    cache_dir = settings.image_cache_dir
    cache_key = _cache_key(lat, lng, date_str)

    cached = _load_from_cache(cache_dir, cache_key)
    if cached is not None:
        return cached

    end_dt = datetime.strptime(date_str, "%Y-%m-%d")
    start_dt = end_dt - timedelta(days=30)
    time_interval = (start_dt.strftime("%Y-%m-%d"), end_dt.strftime("%Y-%m-%d"))

    bbox = _make_bbox(lat, lng)
    config = _build_sh_config()

    logger.info("sentinel_hub_request", lat=lat, lng=lng, interval=time_interval)

    from tenacity import RetryError
    try:
        img = _request_image(bbox, time_interval, config)
    except RetryError as exc:
        # If tenacity gave up, grab the underlying exception (e.g., InvalidClientError)
        reason = exc.last_attempt.exception() if exc.last_attempt else exc
        raise SatelliteUnavailableError(f"Sentinel Hub API failed: {reason}") from exc
    except Exception as exc:
        raise SatelliteUnavailableError(f"Sentinel Hub request exception: {exc}") from exc

    if img is None:
        raise SatelliteUnavailableError(
            f"No cloud-free tile available for ({lat}, {lng}) in {time_interval}"
        )

    _save_to_cache(cache_dir, cache_key, img)
    return img
