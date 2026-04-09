"""
tests/test_change_detection.py
Unit tests for the change detection service.
"""
import numpy as np
import pytest

from app.services.change_detection import (
    CloudMaskError,
    calculate_change_detection,
)


def _solid_image(color: tuple[int, int, int]) -> np.ndarray:
    """Return a solid-colour 512×512 BGR image."""
    img = np.zeros((512, 512, 3), dtype=np.uint8)
    img[:] = color
    return img


def test_zero_change_identical_images():
    img = _solid_image((100, 100, 100))
    result = calculate_change_detection(img, img.copy())
    assert result.percent_change == 0.0
    assert result.new_construction is False
    assert result.cloud_masked is False


def test_large_change_detected():
    img_baseline = _solid_image((50, 50, 50))
    # Current image has a bright white 400×400 block inserted
    img_current = _solid_image((50, 50, 50))
    img_current[50:450, 50:450] = (255, 255, 255)

    result = calculate_change_detection(img_current, img_baseline)
    assert result.percent_change > 10.0
    assert result.new_construction is True


def test_cloud_mask_error_on_extreme_diff():
    """When >50% of pixels differ drastically, raise CloudMaskError."""
    img_current = np.ones((512, 512, 3), dtype=np.uint8) * 255  # pure white
    img_baseline = np.zeros((512, 512, 3), dtype=np.uint8)       # pure black
    with pytest.raises(CloudMaskError):
        calculate_change_detection(img_current, img_baseline)


def test_no_construction_on_minor_diff():
    """Small noise should not trigger new_construction."""
    img = _solid_image((120, 120, 120))
    img_noisy = img.copy()
    # Add tiny noise (±5) within threshold
    img_noisy[:10, :10] = (125, 125, 125)

    result = calculate_change_detection(img_noisy, img)
    assert result.new_construction is False
