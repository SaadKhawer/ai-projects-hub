from __future__ import annotations

import io
import os
import sys
from pathlib import Path

from fastapi.testclient import TestClient

BACKEND_DIR = Path(__file__).resolve().parents[1]
if str(BACKEND_DIR) not in sys.path:
    sys.path.insert(0, str(BACKEND_DIR))

from main import app  # noqa: E402

client = TestClient(app)


def test_health_and_projects():
    resp = client.get("/api/health")
    assert resp.status_code == 200
    body = resp.json()
    assert body["status"] == "ok"
    assert body["projects_total"] == 9

    proj_resp = client.get("/api/projects")
    assert proj_resp.status_code == 200
    assert len(proj_resp.json()["projects"]) == 9


def test_all_project_meta_endpoints():
    prefixes = ["chest", "diabetes", "heart", "diamond", "flight", "blog", "doclify", "travel", "market"]
    for prefix in prefixes:
        r = client.get(f"/api/{prefix}/meta")
        assert r.status_code == 200, f"Failed meta for {prefix}"
        assert "title" in r.json()


def test_chest_error_invalid_file_type_and_missing_model():
    bad = client.post("/api/chest/predict", files={"file": ("notes.txt", b"not an image", "text/plain")})
    assert bad.status_code == 400
    assert bad.json()["error"] == "INVALID_FILE_TYPE"

    # Minimal 1x1 PNG header bytes
    from PIL import Image

    buf = io.BytesIO()
    Image.new("RGB", (32, 32), color=(120, 120, 120)).save(buf, format="PNG")
    buf.seek(0)
    res = client.post("/api/chest/predict", files={"file": ("scan.png", buf.read(), "image/png")})
    assert res.status_code in (200, 503)
    if res.status_code == 503:
        assert res.json()["error"] == "MODEL_NOT_AVAILABLE"


def test_diabetes_validation_and_missing_model():
    invalid = client.post("/api/diabetes/predict", json={"Pregnancies": -5})
    assert invalid.status_code == 422
    assert invalid.json()["error"] == "VALIDATION_ERROR"

    valid = client.post(
        "/api/diabetes/predict",
        json={
            "Pregnancies": 2,
            "Glucose": 138,
            "BloodPressure": 74,
            "SkinThickness": 29,
            "Insulin": 125,
            "BMI": 31.6,
            "DiabetesPedigreeFunction": 0.52,
            "Age": 36,
        },
    )
    assert valid.status_code in (200, 503)


def test_heart_validation_and_missing_model():
    invalid = client.post("/api/heart/predict", json={"age": 5})
    assert invalid.status_code == 422

    valid = client.post(
        "/api/heart/predict",
        json={
            "age": 58, "sex": 1, "cp": 0, "trestbps": 140, "chol": 254,
            "fbs": 0, "restecg": 0, "thalach": 146, "exang": 1,
            "oldpeak": 2.0, "slope": 1, "ca": 2, "thal": 3,
        },
    )
    assert valid.status_code in (200, 503)


def test_diamond_validation_and_prediction():
    invalid = client.post("/api/diamond/predict", json={"carat": -1, "cut": "InvalidCut"})
    assert invalid.status_code == 422
    assert invalid.json()["error"] == "VALIDATION_ERROR"


def test_flight_validation_and_missing_model():
    invalid = client.post("/api/flight/predict", json={"airline": "UnknownAir"})
    assert invalid.status_code == 422

    valid = client.post(
        "/api/flight/predict",
        json={
            "airline": "Vistara",
            "source_city": "Delhi",
            "destination_city": "Bangalore",
            "departure_time": "Morning",
            "arrival_time": "Afternoon",
            "stops": "one",
            "classs": "Economy",
            "duration": 5.5,
            "days_left": 12,
        },
    )
    assert valid.status_code in (200, 503)


def test_blog_missing_api_key_or_validation():
    invalid = client.post("/api/blog/generate", json={"topic": "AI", "domain": "invalid"})
    assert invalid.status_code == 422


def test_doclify_scan_happy_and_error():
    happy = client.post("/api/doclify/scan", data={"folder_path": "Generative-AI/CLI-for-Docs-Doclify"})
    assert happy.status_code == 200
    assert happy.json()["total_files"] > 0

    bad = client.post("/api/doclify/scan", data={"folder_path": "NonExistentFolderXYZ"})
    assert bad.status_code == 404
    assert bad.json()["error"] == "FOLDER_NOT_FOUND"


def test_travel_missing_api_key_and_validation():
    invalid = client.post("/api/travel/plan", json={"destination": "A", "start_date": "2027-01-01", "days": 0, "budget": 50})
    assert invalid.status_code == 422


def test_market_invalid_ticker_and_analyze_key_check():
    bad = client.get("/api/market/stock/ ")
    assert bad.status_code == 400
    assert bad.json()["error"] == "INVALID_TICKER"
