# AI Projects Hub — Repository Analysis

This document records the verified structure, inputs, outputs, model artifacts, dependencies, environment variables, and runtime readiness for each of the 9 cloned repositories.

---

## Readiness Summary

| # | Project | Category | Status | Reason / Notes |
|---|---|---|---|---|
| 1 | Chest Disease Detection | Medical | `missing_model` | `Artifacts/Model_Training/Trained_Model.h5` is gitignored & DVC-tracked with no DVC remote configured. |
| 2 | Diabetes Prediction | Medical | `missing_model` | Repo contains only Jupyter notebook + `diabetesdata.csv`; no saved `.pkl`/`.joblib` model or scaler artifact exists. |
| 3 | Heart Disease Prediction | Medical | `missing_model` | `mlruns/.../model.pkl` (`RandomForestClassifier`) exists, but `Artifacts/Preprocessor.pkl` (`StandardScaler`) is missing (model thresholds are standardized). |
| 4 | Diamond Price Prediction | Regression | `ready` | `Artifacts/model.pkl` (`Lasso`) and `Artifacts/preprocessor.pkl` (`ColumnTransformer`) are both present on disk (`scikit-learn==1.3.2`). |
| 5 | Flight Fare Prediction | Regression | `missing_model` | `Artifacts/Model.pkl` and `Artifacts/Preprocessor.pkl` are gitignored & DVC-tracked with no DVC remote; `mlruns` has only metadata. |
| 6 | Multi-Agentic Blog Generation | Generative AI | `missing_api_key` | Code complete (`blogboard/`). Requires `GROQ_API_KEY` (and optionally R2/Tavily/Guardian keys for full R2/news mode). |
| 7 | Doclify (CLI for Docs) | Generative AI | `missing_api_key` | Code complete (`doclify/`). Folder/zip tree scanning works without keys; AI documentation generation requires `GROQ_API_KEY`. |
| 8 | TravelBrain Travel Planner | Agentic AI | `missing_api_key` | Code complete (`src/`). Requires `GROQ_API_KEY`, `DATABASE_URL` (PostgreSQL), `TAVILY_API_KEY`, `AVIATIONSTACK_API_KEY`, `OPENWEATHER_API_KEY`. |
| 9 | MarketInsight | Agentic AI | `ready` (data) / `missing_api_key` (AI chat) | Live stock prices, historical OHLCV charts, company info, and Yahoo Finance news work out of the box via `yfinance`; LLM agent commentary requires `OPENAI_API_KEY` (Thesys C1). |

---

## 1. Chest Disease Detection
- **Repo Path:** `Medical/Chest-Disease-Detection`
- **Entry Points:** `app.py` (Flask `/predict`), `Respire/Pipeline/Prediction_Pipeline.py` (`PredictionPipeline.predict`), `main.py` (DVC training pipeline)
- **Model File:**
  - Expected: `Artifacts/Model_Training/Trained_Model.h5` (VGG16 + Flatten + Dense(2, softmax), `59,337,520` bytes per `dvc.lock`).
  - **On-disk status:** Missing (gitignored via `Artifacts/*/.gitignore`; `.dvc/config` is empty).
- **Inputs:**
  - `POST /predict` JSON `{"image": "<base64 string>"}` (Chest CT scan image, RGB resized to `224 x 224 x 3`).
- **Outputs:**
  - Class index `0` -> `"Adenocarcinoma Cancer"`, `1` -> `"Normal"` (with softmax class probabilities from the 2-unit output layer).
- **Dependencies:** `tensorflow==2.12.0`, `numpy`, `pillow`, `scipy`, `Flask`, `Flask-Cors`, `python-box==6.0.2`, `pyYAML`, `mlflow==2.2.2`, `dvc`.
- **Environment Variables:** None strictly required for local inference (`LANG`/`LC_ALL` set in `app.py`).
- **How to Fix Missing Model:** Run `dvc pull` (if remote configured) or run `python main.py` inside `Medical/Chest-Disease-Detection` to train and produce `Artifacts/Model_Training/Trained_Model.h5`.

---

## 2. Diabetes Disease Prediction
- **Repo Path:** `Medical/Diabetes-Disease-Prediction`
- **Entry Points:** `Diabetes Prediction using Support Vector Machines.ipynb` (no `.py` app or pipeline exists)
- **Model File:**
  - **On-disk status:** Missing. No `.pkl` or `.joblib` file exists in the repository; the notebook trains `SVC(kernel='linear')` + `StandardScaler()` in memory on `diabetesdata.csv` (768 rows).
- **Inputs (8 numerical features in exact column order):**
  1. `Pregnancies` (int, 0–17)
  2. `Glucose` (int, 0–199)
  3. `BloodPressure` (int, 0–122)
  4. `SkinThickness` (int, 0–99)
  5. `Insulin` (int, 0–846)
  6. `BMI` (float, 0.0–67.1)
  7. `DiabetesPedigreeFunction` (float, 0.078–2.42)
  8. `Age` (int, 21–81)
- **Outputs:** Binary class (`0` = `"Non-Diabetic"`, `1` = `"Diabetic"`).
- **Dependencies:** `scikit-learn`, `pandas`, `numpy`, `matplotlib`, `seaborn`.
- **Environment Variables:** None.
- **How to Fix Missing Model:** Export the fitted `StandardScaler` and `SVC` model from `Diabetes Prediction using Support Vector Machines.ipynb` (e.g., `scaler.pkl` and `model.pkl`).

---

## 3. Heart Disease Prediction
- **Repo Path:** `Medical/Heart-Disease-Prediction`
- **Entry Points:** `app.py` (Flask `/`), `src/Heart/pipeline/Prediction_pipeline.py` (`CustomData`, `PredictPipeline.predict`)
- **Model File:**
  - Expected by `PredictPipeline`: `Artifacts/Model.pkl` and `Artifacts/Preprocessor.pkl`.
  - **On-disk status:** `Artifacts/Model.pkl` and `Artifacts/Preprocessor.pkl` are **missing** (gitignored, DVC-tracked with empty `.dvc/config`). `mlruns/0/71cad82f89db4f018e762bc49d2b3f87/artifacts/Model/model.pkl` (`RandomForestClassifier`, `scikit-learn==1.3.2`) **is** present on disk, and direct tree inspection confirms its split thresholds are standardized (`[0.197, -0.268, -0.135, -0.419, -1.424]`), so it cannot produce valid predictions without `Artifacts/Preprocessor.pkl` (`SimpleImputer(median)` + `StandardScaler`).
- **Inputs (13 numeric/encoded features):**
  `age` (int, 29–77), `sex` (0/1), `cp` (0–3), `trestbps` (int, 94–200), `chol` (int, 126–564), `fbs` (0/1), `restecg` (0–2), `thalach` (int, 71–202), `exang` (0/1), `oldpeak` (float, 0.0–6.2), `slope` (0–2), `ca` (0–4), `thal` (0–3).
- **Outputs:** Binary class (`0` = `"No heart disease detected"`, `1` = `"Suffering from heart disease"`).
- **Dependencies:** `scikit-learn==1.3.2`, `pandas`, `numpy`, `flask`, `dvc`, `mlflow==2.2.2`, `xgboost`, `catboost`.
- **Environment Variables:** None for inference; `MLFLOW_TRACKING_*` only for training/evaluation.
- **How to Fix Missing Model:** Run `dvc pull` or execute `src/Heart/pipeline/Training_pipeline.py` to generate both `Artifacts/Preprocessor.pkl` and `Artifacts/Model.pkl`.

---

## 4. Diamond Price Prediction
- **Repo Path:** `Regression/Diamond-Price-Prediction`
- **Entry Points:** `app.py` (Flask `/`), `src/DiamondPricePrediction/pipelines/Prediction_Pipeline.py` (`CustomData`, `PredictPipeline.predict`)
- **Model File:**
  - `Artifacts/model.pkl` (`Lasso` regressor, 591 bytes) — **PRESENT**
  - `Artifacts/preprocessor.pkl` (`ColumnTransformer`: numerical median imputer + `StandardScaler`; categorical mode imputer + `OrdinalEncoder` + `StandardScaler`, 3,025 bytes) — **PRESENT**
  - Serialized with `scikit-learn==1.3.2`.
- **Inputs (9 features):**
  - Numerical: `carat` (float, 0.2–3.5), `depth` (float, 52.1–71.6), `table` (float, 49.0–79.0), `x` (float, 0.0–9.65), `y` (float, 0.0–10.01), `z` (float, 0.0–31.30)
  - Categorical (ordinal):
    - `cut`: `['Fair', 'Good', 'Very Good', 'Premium', 'Ideal']`
    - `color`: `['D', 'E', 'F', 'G', 'H', 'I', 'J']`
    - `clarity`: `['I1', 'SI2', 'SI1', 'VS2', 'VS1', 'VVS2', 'VVS1', 'IF']`
- **Outputs:** Predicted diamond price in USD (`float`, rounded to 2 decimal places).
- **Dependencies:** `scikit-learn==1.3.2`, `pandas`, `numpy` (isolated venv/sub-service recommended if main backend uses newer scikit-learn, or pin `scikit-learn==1.3.2` in the ML inference service).
- **Environment Variables:** None required for inference.

---

## 5. Flight Fare Prediction
- **Repo Path:** `Regression/Flight-Fare-Prediction`
- **Entry Points:** `app.py` (Flask `/`), `src/FlightPricePrediction/pipeline/Prediction_pipeline.py` (`CustomData`, `PredictPipeline.predict`)
- **Model File:**
  - Expected: `Artifacts/Model.pkl` (`RandomForestRegressor`, ~288 MB in `dvc.lock`) and `Artifacts/Preprocessor.pkl` (`3,750` bytes).
  - **On-disk status:** Missing (gitignored, DVC-tracked with empty `.dvc/config`). `mlruns/0/*` contains run metrics/metadata only, with no `.pkl` files.
- **Inputs (9 features — exact column name `classs`):**
  1. `airline`: `['SpiceJet', 'AirAsia', 'Vistara', 'GO_FIRST', 'Indigo', 'Air_India']`
  2. `source_city`: `['Delhi', 'Mumbai', 'Bangalore', 'Kolkata', 'Hyderabad', 'Chennai']`
  3. `departure_time`: `['Evening', 'Early_Morning', 'Morning', 'Afternoon', 'Night', 'Late_Night']`
  4. `stops`: `['zero', 'one', 'two_or_more']`
  5. `arrival_time`: `['Night', 'Morning', 'Early_Morning', 'Afternoon', 'Evening', 'Late_Night']`
  6. `destination_city`: `['Mumbai', 'Bangalore', 'Kolkata', 'Hyderabad', 'Chennai', 'Delhi']`
  7. `classs`: `['Economy', 'Business']`
  8. `duration` (`float`, hours)
  9. `days_left` (`int`)
- **Outputs:** Predicted flight fare (`float`, rounded to 2 decimals).
- **Dependencies:** `scikit-learn==1.3.2`, `pandas`, `numpy`, `flask`, `dvc`, `mlflow==2.2.2`.
- **Environment Variables:** None required for inference.
- **How to Fix Missing Model:** Run `dvc pull` or execute `src/FlightPricePrediction/pipeline/Training_pipeline.py` with `Notebook_Experiments/Data/data.csv` present to regenerate `Artifacts/Model.pkl` and `Artifacts/Preprocessor.pkl`.

---

## 6. Multi-Agentic Blog Generation (BlogBoard)
- **Repo Path:** `Generative-AI/Multi-Agent-Blog-Generation`
- **Entry Points:** `blogboard/run.py`, `blogboard/graph/graph.py` (`build_graph`, `graph`), agents in `blogboard/agents/{tutorial_agent,news_agent,validator_agent}/`
- **Model / Pipeline:** LangGraph `StateGraph` (`tutorial_agent` / `news_agent` -> `validator` with up to 3 revision loops) powered by `ChatGroq` (`llama-3.3-70b-versatile`).
- **Inputs:** Topic, domain/category (`ml`, `dl`, `statistics`, `nlp`, `cv`, `genai`, `ainews`), optional subtopics, dry-run/local-only flag.
- **Outputs:** Structured Markdown blog post, title, description, slug, estimated read time, validator feedback/revision count, and step-by-step agent progress events.
- **Dependencies:** `langgraph`, `langchain-core`, `langchain-groq`, `pydantic-settings`, `python-dotenv`, `boto3` (optional R2 storage).
- **Environment Variables:**
  - `GROQ_API_KEY` (also accepted as `llm__api_key` in original `Settings`) — **required** for generation.
  - Optional for full R2/news mode: `r2__account_id`, `r2__access_key_id`, `r2__secret_access_key`, `r2__bucket_name`, `content__tavily_api_key`, `content__guardian_api_key`, `content__unsplash_api_key`.
- **Integration Note:** Original `blogboard/config/settings.py` instantiates `Settings()` at import time requiring all R2 & content keys. Our `ai-hub` adapter loads the repo's exact prompts (`TUTORIAL_GENERATION_PROMPT`, `VALIDATOR_PROMPT`) and runs the LangGraph generator/validator loop with `GROQ_API_KEY` directly (and skips R2 upload unless R2 keys are configured).

---

## 7. Doclify (CLI for Docs)
- **Repo Path:** `Generative-AI/CLI-for-Docs-Doclify`
- **Entry Points:** `main.py`, `doclify/pipelines/supervisor.py` (`cli`), `doclify/utils/scanner.py` (`scan_repo`), `doclify/utils/extract.py` (`extract_file_content`), `doclify/utils/llm.py` (`generate_doc`), `doclify/utils/readme.py` (`generate_readme_file`)
- **Model / Pipeline:** Uses `groq.Groq` client (default model `qwen/qwen3-32b`) with prompts `doclify/prompts/batch_summary.txt` and `doclify/prompts/final_summary.txt`.
- **Inputs:** Local project directory path or uploaded `.zip` archive (extracted into a temporary sandboxed folder). Scans `.py`, `.md`, `.txt`, `.ipynb` files while honoring `.gitignore` and `Python.gitignore`.
- **Outputs:** File structure tree, per-file summaries, and synthesized Markdown `README.md` outline (viewable and downloadable).
- **Dependencies:** `groq>=1.1.1`, `pathspec>=1.0.3`, `pyyaml`, `click`, `rich`, `python-dotenv`.
- **Environment Variables:**
  - `GROQ_API_KEY` — **required** for LLM summarization/README generation (folder/zip scanning & tree preview work without it).

---

## 8. TravelBrain Multi-Agent Travel Planner
- **Repo Path:** `Agentic-AI/Travel-Planning-Agent`
- **Entry Points:** `app.py` (FastAPI `/api/travel`, `/api/config`, `/health`), `src/graph/runner.py` (`run_travel_agent`), `src/graph/graph.py` (`get_travel_graph`)
- **Model / Pipeline:** Sequential LangGraph workflow (`flight_agent -> hotel_agent -> weather_agent -> itinerary_agent -> final_agent`) using `ChatGroq` (`openai/gpt-oss-20b`), `PostgresSaver`, and MCP tool servers (`aviationstack-mcp`, remote Tavily MCP, local `weather_server.py`).
- **Inputs:** Destination, dates/duration, budget, travelers/preferences (combined into user travel query + optional `thread_id`).
- **Outputs:** `answer` (final itinerary Markdown), `flight_results`, `hotel_results`, `weather_results`, `itinerary` (day-by-day), `llm_calls`.
- **Dependencies:** `langgraph`, `langchain`, `langchain-groq`, `langchain-mcp-adapters`, `mcp`, `langgraph-checkpoint-postgres`, `psycopg[binary]`, `psycopg-pool`, `tavily`, `airportsdata`, `pycountry`, `redis`, `nest-asyncio`.
- **Environment Variables:**
  - Required by original pipeline: `GROQ_API_KEY`, `DATABASE_URL` (PostgreSQL), `TAVILY_API_KEY`, `AVIATIONSTACK_API_KEY`, `OPENWEATHER_API_KEY`.
  - Optional: `GROQ_MODEL`, `REDIS_URL`, `CACHE_ENABLED`.

---

## 9. MarketInsight (Stock Analysis + News)
- **Repo Path:** `Agentic-AI/Market-Insight`
- **Entry Points:** `main.py` (FastAPI `/api/chat`, `/health`), `MarketInsight/components/agent.py` (`agent`), `MarketInsight/utils/tools.py` (16 `yfinance` `@tool` functions)
- **Model / Pipeline:** `yfinance` live market data tools + LangChain `create_agent` (`MemorySaver`) using `ChatOpenAI(model="c1/openai/gpt-5/v-20250930", base_url="https://api.thesys.dev/v1/embed/")` (plus optional Langfuse tracing).
- **Inputs:** Stock ticker symbol (e.g., `AAPL`, `MSFT`, `NVDA`), date range/period, and optional natural-language analysis prompt.
- **Outputs:** Current quote/company metrics, historical OHLCV time series (for interactive charts), stock news feed, analyst recommendations, and AI insights/forecast summary.
- **Dependencies:** `yfinance>=0.2.66`, `langchain>=1.1.3`, `langchain-openai>=1.1.3`, `langgraph>=1.0.5`, `langfuse`, `fastapi`, `pydantic`.
- **Environment Variables:**
  - `OPENAI_API_KEY` — required for Thesys C1 / OpenAI agent commentary (live charts, company fundamentals, analyst summary, and news via `yfinance` work without any API key).
  - Optional: `LANGFUSE_PUBLIC_KEY`, `LANGFUSE_SECRET_KEY`, `LANGFUSE_HOST`.

---

## Dependency & Virtual Environment Strategy

1. **Main Backend (`ai-hub/backend/.venv`)**:
   - Python 3.13 (or 3.11 via `uv`) with FastAPI, Uvicorn, Pydantic v2, `python-dotenv`, `python-multipart`, `yfinance`, `groq`, `langchain-core`, `langchain-groq`, `langchain-openai`, `langgraph`, `pathspec`, `pyyaml`, `httpx`, `pytest`.
2. **ML Inference Sub-Service (`ai-hub/ml-service/.venv`, Python 3.11 + `scikit-learn==1.3.2`)**:
   - Why: `Diamond-Price-Prediction/Artifacts/model.pkl` and `preprocessor.pkl` (as well as `Heart-Disease-Prediction/mlruns/.../model.pkl`) were serialized with **`scikit-learn==1.3.2`** (`numpy==1.24.4`), which emits `InconsistentVersionWarning` / potential breakage on Python 3.13 + `scikit-learn 1.8.0`.
   - Running a lightweight FastAPI ML inference sub-service in `ai-hub/ml-service` (port `8001`) pinned to Python 3.11 + `scikit-learn==1.3.2` + `pandas` + `numpy==1.26.4` ensures exact binary compatibility with the original pickled pipelines while keeping the main FastAPI backend (`8000`) free to run modern LangGraph/LangChain/Groq/yfinance packages without conflicts! The main backend proxies ML predictions/health checks to `ml-service` cleanly (with fallback error handling if the sub-service is down).
3. **Frontend (`ai-hub/frontend`)**:
   - React 19 + Vite + TypeScript + Tailwind CSS v4 (or v3) + `@phosphor-icons/react` + `recharts` + `react-markdown` + `framer-motion`, served via Vite dev server (`5173`) with `/api` proxy to FastAPI (`8000`).
