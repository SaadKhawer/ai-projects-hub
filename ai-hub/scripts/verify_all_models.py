from __future__ import annotations

import io
import json
import sys
import httpx
from PIL import Image

BASE = "http://127.0.0.1:8000"


def check_sse_complete(client: httpx.Client, path: str, payload: dict, timeout: float = 90.0) -> dict:
    with client.stream("POST", f"{BASE}{path}", json=payload, timeout=timeout) as resp:
        assert resp.status_code == 200, f"HTTP {resp.status_code}"
        event_name = None
        for line in resp.iter_lines():
            if line.startswith("event:"):
                event_name = line[6:].strip()
            elif line.startswith("data:"):
                data = json.loads(line[5:].strip())
                if event_name == "error":
                    raise RuntimeError(f"SSE error: {data}")
                if event_name == "complete":
                    return data
    raise RuntimeError("SSE stream ended without a complete event")


def main() -> int:
    results: list[tuple[str, bool, str]] = []
    with httpx.Client(timeout=30.0) as client:
        # Health + Projects
        h = client.get(f"{BASE}/api/health").json()
        print(f"Health: {h['status']} | Ready: {h['projects_ready']}/{h['projects_total']}")

        # 1. Chest Disease Detection
        try:
            buf = io.BytesIO()
            Image.new("RGB", (224, 224), color=(64, 64, 64)).save(buf, format="PNG")
            r = client.post(
                f"{BASE}/api/chest/predict",
                files={"file": ("sample.png", buf.getvalue(), "image/png")},
                timeout=60.0,
            )
            assert r.status_code == 200, r.text
            d = r.json()
            results.append(("1. Chest Disease Detection", True, f"class={d['predicted_class']}"))
        except Exception as exc:
            results.append(("1. Chest Disease Detection", False, str(exc)))

        # 2. Diabetes Risk Prediction
        try:
            r = client.post(
                f"{BASE}/api/diabetes/predict",
                json={"Pregnancies": 6, "Glucose": 148, "BloodPressure": 72, "SkinThickness": 35, "Insulin": 0, "BMI": 33.6, "DiabetesPedigreeFunction": 0.627, "Age": 50},
            )
            assert r.status_code == 200, r.text
            d = r.json()
            results.append(("2. Diabetes Risk Prediction", True, f"label={d['label']}"))
        except Exception as exc:
            results.append(("2. Diabetes Risk Prediction", False, str(exc)))

        # 3. Heart Disease Prediction
        try:
            r = client.post(
                f"{BASE}/api/heart/predict",
                json={"age": 58, "sex": 1, "cp": 0, "trestbps": 140, "chol": 254, "fbs": 0, "restecg": 0, "thalach": 146, "exang": 1, "oldpeak": 2.0, "slope": 1, "ca": 2, "thal": 3},
            )
            assert r.status_code == 200, r.text
            d = r.json()
            results.append(("3. Heart Disease Prediction", True, f"label={d['label']}"))
        except Exception as exc:
            results.append(("3. Heart Disease Prediction", False, str(exc)))

        # 4. Diamond Price Prediction
        try:
            r = client.post(
                f"{BASE}/api/diamond/predict",
                json={"carat": 1.52, "cut": "Premium", "color": "F", "clarity": "VS2", "depth": 62.2, "table": 58.0, "x": 7.27, "y": 7.33, "z": 4.55},
            )
            assert r.status_code == 200, r.text
            d = r.json()
            results.append(("4. Diamond Price Prediction", True, f"price=${d['predicted_price']}"))
        except Exception as exc:
            results.append(("4. Diamond Price Prediction", False, str(exc)))

        # 5. Flight Fare Prediction
        try:
            r = client.post(
                f"{BASE}/api/flight/predict",
                json={"airline": "Vistara", "source_city": "Delhi", "destination_city": "Bangalore", "departure_time": "Morning", "arrival_time": "Afternoon", "stops": "one", "classs": "Economy", "duration": 5.5, "days_left": 12},
            )
            assert r.status_code == 200, r.text
            d = r.json()
            results.append(("5. Flight Fare Prediction", True, f"fare={d['predicted_fare']} {d.get('currency', 'INR')}"))
        except Exception as exc:
            results.append(("5. Flight Fare Prediction", False, str(exc)))

        # 6. Multi Agent Blog Generation
        try:
            d = check_sse_complete(client, "/api/blog/generate", {"topic": "Transformer Attention", "domain": "genai", "subtopics": "QKV projections"})
            results.append(("6. Multi Agent Blog Generation", True, f"words={d.get('word_count')}"))
        except Exception as exc:
            results.append(("6. Multi Agent Blog Generation", False, str(exc)))

        # 7. Doclify Docs Generator
        try:
            d = check_sse_complete(client, "/api/doclify/generate", {"folder_path": "Regression/Diamond-Price-Prediction/src", "model": "openai/gpt-oss-20b"}, timeout=120.0)
            results.append(("7. Doclify Docs Generator", True, f"files={d.get('total_files')}"))
        except Exception as exc:
            results.append(("7. Doclify Docs Generator", False, str(exc)))

        # 8. TravelBrain Trip Planner
        try:
            d = check_sse_complete(client, "/api/travel/plan", {"destination": "Kyoto, Japan", "origin": "London", "start_date": "2026-12-18", "days": 4, "budget": 2400, "preferences": "Museums"})
            results.append(("8. TravelBrain Trip Planner", True, f"itinerary_len={len(d.get('itinerary', ''))}"))
        except Exception as exc:
            results.append(("8. TravelBrain Trip Planner", False, str(exc)))

        # 9. MarketInsight Stock Explorer
        try:
            q = client.get(f"{BASE}/api/market/stock/AAPL?period=3mo").json()
            a = client.post(f"{BASE}/api/market/analyze", json={"ticker": "AAPL", "question": "Summarize momentum."}, timeout=60.0).json()
            results.append(("9. MarketInsight Stock Explorer", True, f"price=${q['current_price']}, analysis_len={len(a['analysis'])}"))
        except Exception as exc:
            results.append(("9. MarketInsight Stock Explorer", False, str(exc)))

    print("\n=== 9-MODEL VERIFICATION REPORT ===")
    passed = 0
    for name, ok, info in results:
        tag = "PASS" if ok else "FAIL"
        if ok:
            passed += 1
        print(f"[{tag}] {name} -> {info}")
    print(f"Total: {passed}/{len(results)} passed")
    return 0 if passed == len(results) else 1


if __name__ == "__main__":
    sys.exit(main())
