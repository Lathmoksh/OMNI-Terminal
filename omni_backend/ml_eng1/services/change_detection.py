"""
app/services/change_detection.py
Structural change detection between two satellite images.

Pipeline:
  1. CLAHE  — normalises local contrast, making the diff lighting-invariant.
  2. Gaussian blur — reduces per-pixel sensor noise before differencing.
  3. AbsDiff + threshold — isolates pixels that changed by a meaningful amount.
  4. Morphological opening — removes salt-and-pepper noise artefacts.
  5. Contour-area filter — ignores tiny change blobs (atmospheric / JPEG artefacts).
  6. Cloud masking — raises CloudMaskError when data quality is too poor to trust.
"""
import numpy as np
import cv2
import structlog

from ml_eng1.core.config import get_settings
from ml_eng1.models.schemas import ChangeDetectionResult

logger = structlog.get_logger(__name__)


class CloudMaskError(Exception):
    """
    Raised when the difference between images is so high that it is
    almost certainly caused by cloud coverage rather than structural change.
    Callers should set cloud_masked=True and return the last reliable result.
    """


# ── Constants ─────────────────────────────────────────────────────────────────
# Above this fraction of changed pixels we conclude it's cloud contamination
_CLOUD_CONTAMINATION_THRESHOLD = 0.50

# Morphological kernel size (pixels)
_MORPH_KERNEL_SIZE = 5

# Construction threshold — above this % we flag new_construction = True
_CONSTRUCTION_THRESHOLD_PCT = 10.0


def _apply_clahe(gray: np.ndarray) -> np.ndarray:
    """Apply CLAHE to a greyscale image to normalise local illumination."""
    clahe = cv2.createCLAHE(clipLimit=2.0, tileGridSize=(8, 8))
    return clahe.apply(gray)


def _to_gray_clahe(img: np.ndarray) -> np.ndarray:
    gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
    return _apply_clahe(gray)


def calculate_change_detection(
    img_current: np.ndarray,
    img_baseline: np.ndarray,
) -> ChangeDetectionResult:
    """
    Compare two Sentinel-2 tiles to detect structural change.

    Args:
        img_current:  uint8 BGR array — today's image.
        img_baseline: uint8 BGR array — baseline (30 days ago) image.

    Returns:
        ChangeDetectionResult with new_construction flag, percent_change,
        and cloud_masked indicator.

    Raises:
        CloudMaskError: if the apparent change is so large it is likely
                        clouds, not construction. Caller should mark result
                        as cloud_masked=True.
    """
    settings = get_settings()

    # Align dimensions (both should be 512×512 from the satellite service)
    if img_current.shape != img_baseline.shape:
        img_baseline = cv2.resize(
            img_baseline, (img_current.shape[1], img_current.shape[0])
        )

    # 1. Convert to CLAHE-normalised greyscale
    g1 = _to_gray_clahe(img_current)
    g2 = _to_gray_clahe(img_baseline)

    # 2. Gaussian blur to suppress per-pixel sensor noise
    g1 = cv2.GaussianBlur(g1, (5, 5), sigmaX=1.0)
    g2 = cv2.GaussianBlur(g2, (5, 5), sigmaX=1.0)

    # 3. Pixel-wise absolute difference + binary threshold
    diff = cv2.absdiff(g1, g2)
    _, thresh = cv2.threshold(
        diff, settings.change_pixel_threshold, 255, cv2.THRESH_BINARY
    )

    # 4. Morphological opening — erodes then dilates to kill isolated noise pixels
    kernel = cv2.getStructuringElement(
        cv2.MORPH_RECT, (_MORPH_KERNEL_SIZE, _MORPH_KERNEL_SIZE)
    )
    cleaned = cv2.morphologyEx(thresh, cv2.MORPH_OPEN, kernel)

    # 5a. Cloud contamination guard — if >50% of pixels are flagged, it's clouds
    total_pixels = cleaned.size
    changed_pixels_raw = int(np.count_nonzero(cleaned))
    raw_fraction = changed_pixels_raw / total_pixels

    if raw_fraction > _CLOUD_CONTAMINATION_THRESHOLD:
        logger.warning(
            "cloud_contamination_detected",
            raw_fraction=round(raw_fraction, 3),
        )
        raise CloudMaskError(
            f"Change fraction {raw_fraction:.2%} exceeds cloud contamination threshold."
        )

    # 5b. Contour-area filter — ignore diff blobs smaller than min_area px²
    contours, _ = cv2.findContours(cleaned, cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    meaningful_area = 0.0
    for cnt in contours:
        area = cv2.contourArea(cnt)
        if area >= settings.change_contour_min_area:
            meaningful_area += area

    percent_change = round((meaningful_area / total_pixels) * 100, 2)
    new_construction = percent_change > _CONSTRUCTION_THRESHOLD_PCT

    logger.info(
        "change_detection_complete",
        percent_change=percent_change,
        new_construction=new_construction,
        contour_count=len(contours),
    )

    return ChangeDetectionResult(
        new_construction=new_construction,
        percent_change=percent_change,
        cloud_masked=False,
    )
