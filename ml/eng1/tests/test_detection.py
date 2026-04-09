"""
tests/test_detection.py
Unit tests for the detection service.
"""
import math
import numpy as np
import pytest
from unittest.mock import MagicMock, patch


def _make_mock_model(num_vehicles: int = 10, include_building: bool = False):
    boxes = []

    for _ in range(num_vehicles):
        b = MagicMock()
        b.cls = [MagicMock(item=lambda: 2)]
        b.conf = [MagicMock(item=lambda: 0.85)]
        b.xyxy = [MagicMock(tolist=lambda: [0.0, 0.0, 50.0, 50.0])]
        boxes.append(b)

    if include_building:
        b = MagicMock()
        b.cls = [MagicMock(item=lambda: 99)]
        b.conf = [MagicMock(item=lambda: 0.72)]
        b.xyxy = [MagicMock(tolist=lambda: [100.0, 100.0, 200.0, 200.0])]
        boxes.append(b)

    result = MagicMock()
    result.boxes = boxes

    model = MagicMock()
    model.return_value = [result]
    model.names = {2: "car", 5: "bus", 7: "truck", 99: "building"}
    return model


def test_vehicle_count_correct():
    image = np.zeros((512, 512, 3), dtype=np.uint8)
    model = _make_mock_model(num_vehicles=20)

    with patch("app.services.detection._load_model", return_value=model):
        from app.services.detection import run_object_detection
        result = run_object_detection(image)

    assert result.vehicles == 20
    assert result.buildings == 0


def test_activity_score_in_range():
    image = np.zeros((512, 512, 3), dtype=np.uint8)
    model = _make_mock_model(num_vehicles=30)

    with patch("app.services.detection._load_model", return_value=model):
        from app.services.detection import run_object_detection
        result = run_object_detection(image)

    assert 0.0 <= result.activity_score <= 1.0


def test_building_count_with_capable_model():
    image = np.zeros((512, 512, 3), dtype=np.uint8)
    model = _make_mock_model(num_vehicles=5, include_building=True)

    with patch("app.services.detection._load_model", return_value=model):
        from app.services.detection import run_object_detection
        result = run_object_detection(image)

    assert result.buildings == 1
    assert result.vehicles == 5


def test_zero_vehicles_low_activity():
    image = np.zeros((512, 512, 3), dtype=np.uint8)
    model = _make_mock_model(num_vehicles=0)

    with patch("app.services.detection._load_model", return_value=model):
        from app.services.detection import run_object_detection
        result = run_object_detection(image)

    assert result.vehicles == 0
    # With 0 vehicles the sigmoid will return a low score
    assert result.activity_score < 0.5
