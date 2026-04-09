import json
from fastapi.testclient import TestClient
from ml_server import app

client = TestClient(app)

print("Starting test...")

response = client.post("/ml/geospatial", json={
    "entity_name": "NVIDIA",
    "lat": 24.7833,
    "lng": 120.9833
})

print(f"Status Code: {response.status_code}")
print("Response Body:")
print(json.dumps(response.json(), indent=2))
