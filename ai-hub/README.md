# AI Projects Hub

Unified web workspace for exploring and running the 9 cloned AI/ML, Generative AI, and Agentic AI repositories without modifying their core codebases.

## Features

- **Unified Dashboard (`/`)**: Search, category filters (`Medical`, `Regression`, `Generative AI`, `Agentic AI`), live readiness badges, dark/light mode toggle (dark by default), collapsible sidebar, and local prediction history.
- **Dedicated Project Pages (`/project/<slug>`)**:
  - **Medical**: Chest Disease Detection (image upload + confidence bars), Diabetes Risk Prediction, Heart Disease Prediction (all with explicit educational disclaimer).
  - **Regression**: Diamond Price Prediction (live USD valuation + chart), Flight Fare Prediction.
  - **Generative AI**: Multi-Agent Blog Generation (SSE agent timeline + Markdown renderer + download), Doclify Docs Generator (folder/`.zip` tree scanner + Groq README synthesis).
  - **Agentic AI**: TravelBrain Multi-Agent Trip Planner (SSE timeline + day-by-day cards), MarketInsight Stock Explorer (live Yahoo Finance charts, company metrics, news feed, and AI analyst commentary).
- **Zero-Crash Error Handling**: Structured `{error, message, details}` JSON responses, missing-model/missing-key state banners, file size/type validation, offline retry banner, and SSE cancellation.

## Architecture & Dependency Strategy

To preserve the original pickled models (`scikit-learn==1.3.2`) and TensorFlow `.h5` CNN (`tensorflow-cpu==2.15.0`) while supporting modern LangGraph/LangChain/Groq/Yahoo Finance libraries in Python 3.13, the backend uses isolated inference sub-services:

1. **ML Inference Sub-Service (`ai-hub/ml-service/`, port `8001`)**: Python 3.11 + `scikit-learn==1.3.2` + `numpy==1.26.4`. Serves Diamond, Diabetes, Heart, and Flight tabular models.
2. **Chest TensorFlow Sub-Service (`ai-hub/chest-service/`, port `8002`)**: Python 3.11 + `tensorflow-cpu==2.15.0`. Serves the VGG16 Chest CT scan classifier (`Trained_Model.h5`).
3. **Main FastAPI Backend (`ai-hub/backend/`, port `8000`)**: Python 3.13 + FastAPI + Pydantic v2 + `groq` + `langgraph` + `httpx`. Exposes `/api/health`, `/api/projects`, and `/api/<project>/{meta,predict,...}`, proxying ML/CV requests to ports `8001` and `8002`.
4. **Frontend (`ai-hub/frontend/`, port `5173`)**: React + Vite + TypeScript + Tailwind CSS + Recharts + Framer Motion + Phosphor Icons.

## Folder Structure

```text
ai-hub/
├── .env.example
├── README.md
├── docs/PROJECT_ANALYSIS.md
├── ml-service/
│   ├── main.py
│   ├── artifacts/{diabetes,heart,flight}/
│   └── requirements.txt
├── chest-service/
│   ├── main.py
│   ├── train_from_config.py
│   ├── artifacts/Trained_Model.h5
│   └── requirements.txt
├── backend/
│   ├── main.py
│   ├── core/config.py
│   ├── schemas/common.py
│   ├── services/{registry.py,ml_proxy.py}
│   ├── routers/{system,chest,diabetes,heart,diamond,flight,blog,doclify,travel,market}.py
│   └── tests/test_api.py
├── frontend/
│   └── src/{components,pages,lib,types,test}
└── scripts/{setup.bat,run.bat,run.sh}
```

## Setup & Environment Keys

1. Copy `.env.example` to `.env` inside `ai-hub/`:
   - `GROQ_API_KEY`: Required for Multi-Agent Blog Generation, Doclify AI README generation, and TravelBrain.
   - `OPENAI_API_KEY`: Required for MarketInsight Thesys C1 AI commentary (live charts and Yahoo Finance news work without any key).
   - `DATABASE_URL`, `TAVILY_API_KEY`, `AVIATIONSTACK_API_KEY`, `OPENWEATHER_API_KEY`: Required for full TravelBrain MCP execution.
2. Run initial installation (Windows):
   ```bat
   ai-hub\scripts\setup.bat
   ```
3. Start all services with one command:
   ```bat
   ai-hub\scripts\run.bat
   ```
   Or on Linux/macOS:
   ```bash
   bash ai-hub/scripts/run.sh
   ```

Open **http://localhost:5173** in your browser.

## Screenshots

Captured during end-to-end browser verification in `ai-hub/docs/screenshots/` (or conversation artifacts).

## How to Add a New Project (Plugin Style)

1. **Backend**:
   - Create `ai-hub/backend/routers/<slug>.py` exposing `GET /api/<slug>/meta` and `POST /api/<slug>/predict`.
   - Register the project metadata, fields, and readiness check inside `ai-hub/backend/services/registry.py` (`PROJECT_DEFINITIONS`).
   - Include the router in `ai-hub/backend/main.py`.
2. **Frontend**:
   - Add the slug mapping in `slugToApiPrefix` (`ai-hub/frontend/src/lib/api.ts`) and `knownSlugs` (`ai-hub/frontend/src/pages/ProjectPage.tsx`).
   - Optionally add a custom workspace view under `ai-hub/frontend/src/components/workspaces/`; standard tabular models automatically render via `TabularWorkspace`.
