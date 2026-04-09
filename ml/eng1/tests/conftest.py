"""
tests/conftest.py
Shared fixtures for the entire test suite.
Patches satellite fetching and YOLO model to avoid any network or GPU calls.
"""
import os
import numpy as np
import pytest
from fastapi.testclient import TestClient
from unittest.mock import MagicMock, patch

from app.main import create_app
from app.models.schemas import (
    BoundingBox,
    ChangeDetectionResult,
    DetectionResult,
)


# ── Inject required env vars for the whole test session ──────────────────────
# This prevents pydantic_settings from raising ValidationError when
# SH_CLIENT_ID / SH_CLIENT_SECRET are not in the environment.
@pytest.fixture(autouse=True)
def inject_test_env(monkeypatch):
    """Set fake Sentinel Hub credentials for every test."""
    monkeypatch.setenv("SH_CLIENT_ID", "test-client-id")
    monkeypatch.setenv("SH_CLIENT_SECRET", "test-client-secret")

    # Clear lru_cache singletons so each test starts clean
    from app.core.config import get_settings
    from app.services.detection import _load_model
    get_settings.cache_clear()
    _load_model.cache_clear()

    yield

    # Clear again after test to prevent cross-test pollution
    get_settings.cache_clear()
    _load_model.cache_clear()


@pytest.fixture()
def mock_image() -> np.ndarray:
    """512×512 synthetic BGR image used as a stand-in for satellite tiles."""
    return np.random.randint(0, 255, (512, 512, 3), dtype=np.uint8)


@pytest.fixture(autouse=False)
def mock_yolo():
    """
    Patches _load_model() to return a mock that reports 10 cars and 0 buildings,
    regardless of what image is passed.
    """
    mock_box = MagicMock()
    mock_box.cls = [MagicMock(item=lambda: 2)]  # class 2 = car
    mock_box.conf = [MagicMock(item=lambda: 0.85)]
    mock_box.xyxy = [MagicMock(tolist=lambda: [10.0, 10.0, 50.0, 50.0])]

    mock_result = MagicMock()
    mock_result.boxes = [mock_box] * 10  # 10 cars

    mock_model = MagicMock()
    mock_model.return_value = [mock_result]
    mock_model.names = {2: "car", 5: "bus", 7: "truck"}

    with patch("app.services.detection._load_model", return_value=mock_model):
        yield mock_model


@pytest.fixture(autouse=False)
def mock_satellite(mock_image):
    """
    Patches fetch_satellite_image to return the synthetic image immediately
    without making any Sentinel Hub API calls.
    """
    with patch(
        "app.services.satellite.fetch_satellite_image", return_value=mock_image
    ):
        yield


@pytest.fixture()
def client(mock_satellite, mock_yolo):
    """FastAPI TestClient with satellite + YOLO fully mocked."""
    app = create_app()
    with TestClient(app) as c:
        yield c
