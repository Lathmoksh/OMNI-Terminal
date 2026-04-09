from fastapi.testclient import TestClient
from app.main import app

def test_health_endpoint():
    with TestClient(app) as client:
        res = client.get("/health")
        assert res.status_code == 200
        assert res.json() == {"status": "ok"}

def test_text_predictions_integration_schema(mock_sentiment, mock_insider, mock_llm):
    """
    Tests that the master /ml/text endpoint strictly returns the JSON
    schema agreed upon with Group A frontend in OMNI.md
    """
    with TestClient(app) as client:
        res = client.post("/ml/text", json={"entity_name": "NVIDIA"})
        
        # Test routing and exception handling is 200 OK
        assert res.status_code == 200
        data = res.json()
        
        # Test required keys are present
        assert "sentimentScore" in data
        assert "liveFeed" in data
        assert "predictions" in data
        assert "aiSummary" in data
        
        # Test prediction block
        preds = data["predictions"]
        assert "earningsBeat" in preds
        assert "priceTarget" in preds
        assert preds["earningsBeat"]["confidence"] in ["low", "medium", "high", "very_high"]
        
        # Test AI block
        ai = data["aiSummary"]
        assert ai["recommendation"] == "BUY"
        assert ai["confidence"] == 8.0
        assert type(ai["text"]) == str
