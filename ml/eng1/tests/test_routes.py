"""
tests/test_routes.py
Integration tests for the FastAPI routes.
Uses the `client` fixture from conftest.py which fully mocks satellite + YOLO.
"""
import pytest


def test_health_endpoint(client):
    resp = client.get("/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok"}


def test_geospatial_endpoint_returns_200(client):
    payload = {
        "entity_name": "NVIDIA",
        "lat": 24.7833,
        "lng": 120.9833,
    }
    resp = client.post("/ml/geospatial", json=payload)
    assert resp.status_code == 200

    data = resp.json()
    geo = data["geospatial"]

    assert "location" in geo
    assert geo["location"]["lat"] == pytest.approx(24.7833)
    assert "detections" in geo
    assert "change_detection" in geo
    assert isinstance(geo["detections"]["activity_score"], float)


def test_geospatial_invalid_lat(client):
    """Pydantic should reject lat=999."""
    payload = {"entity_name": "Test", "lat": 999.0, "lng": 0.0}
    resp = client.post("/ml/geospatial", json=payload)
    assert resp.status_code == 422


def test_geospatial_missing_entity(client):
    payload = {"lat": 24.7833, "lng": 120.9833}
    resp = client.post("/ml/geospatial", json=payload)
    assert resp.status_code == 422


def test_geospatial_503_on_satellite_error(mock_yolo):
    """When satellite fetch raises SatelliteUnavailableError, expect a 503."""
    from unittest.mock import patch
    from app.main import create_app
    from fastapi.testclient import TestClient
    from app.services.satellite import SatelliteUnavailableError

    app = create_app()
    with patch(
        "app.services.satellite.fetch_satellite_image",
        side_effect=SatelliteUnavailableError("no tile"),
    ):
        with TestClient(app) as c:
            resp = c.post(
                "/ml/geospatial",
                json={"entity_name": "X", "lat": 0.0, "lng": 0.0},
            )
    assert resp.status_code == 503
