from __future__ import annotations

from pathlib import Path
from typing import Any

from core.config import WORKSPACE_ROOT, get_env_value
from schemas.common import FieldOption, FieldSchema, ProjectMeta, ProjectStatus, ProjectSummary


def _missing_files(paths: list[Path]) -> list[str]:
    return [str(p.relative_to(WORKSPACE_ROOT)).replace("\\", "/") for p in paths if not p.exists()]


def _missing_env(keys: list[str]) -> list[str]:
    return [k for k in keys if not get_env_value(k)]


def _is_valid_binary(path: Path, min_bytes: int = 256) -> bool:
    if not path.is_file() or path.stat().st_size < min_bytes:
        return False
    try:
        with open(path, "rb") as f:
            head = f.read(40)
        return not head.startswith(b"version https://git-lfs.github.com")
    except OSError:
        return False


def _chest_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    hub_path = Path(__file__).resolve().parents[2] / "chest-service" / "artifacts" / "Trained_Model.h5"
    repo_path = WORKSPACE_ROOT / "Medical" / "Chest-Disease-Detection" / "Artifacts" / "Model_Training" / "Trained_Model.h5"
    if _is_valid_binary(hub_path, 1_000_000) or _is_valid_binary(repo_path, 1_000_000):
        return ("ready", "Ready", None, [], [])
    return (
        "missing_model",
        "Model missing",
        "Trained VGG16 model is missing or is an unpulled Git LFS pointer. Run ai-hub/scripts/fix_models.ps1.",
        ["ai-hub/chest-service/artifacts/Trained_Model.h5"],
        [],
    )


def _diabetes_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    hub_dir = Path(__file__).resolve().parents[2] / "ml-service" / "artifacts" / "diabetes"
    repo_dir = WORKSPACE_ROOT / "Medical" / "Diabetes-Disease-Prediction"
    if (_is_valid_binary(hub_dir / "model.pkl") and _is_valid_binary(hub_dir / "scaler.pkl")) or (
        _is_valid_binary(repo_dir / "model.pkl") and _is_valid_binary(repo_dir / "scaler.pkl")
    ):
        return ("ready", "Ready", None, [], [])
    return (
        "missing_model",
        "Model missing",
        "Repository contains training notebook and CSV data only without exported pickle artifacts.",
        ["Medical/Diabetes-Disease-Prediction/model.pkl", "Medical/Diabetes-Disease-Prediction/scaler.pkl"],
        [],
    )


def _heart_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    hub_dir = Path(__file__).resolve().parents[2] / "ml-service" / "artifacts" / "heart"
    repo_dir = WORKSPACE_ROOT / "Medical" / "Heart-Disease-Prediction" / "Artifacts"
    if (_is_valid_binary(hub_dir / "Model.pkl") and _is_valid_binary(hub_dir / "Preprocessor.pkl")) or (
        _is_valid_binary(repo_dir / "Model.pkl") and _is_valid_binary(repo_dir / "Preprocessor.pkl")
    ):
        return ("ready", "Ready", None, [], [])
    return (
        "missing_model",
        "Model missing",
        "Preprocessor.pkl (StandardScaler) and Model.pkl are missing or unpulled LFS pointers.",
        ["Medical/Heart-Disease-Prediction/Artifacts/Model.pkl", "Medical/Heart-Disease-Prediction/Artifacts/Preprocessor.pkl"],
        [],
    )


def _diamond_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    base = WORKSPACE_ROOT / "Regression" / "Diamond-Price-Prediction" / "Artifacts"
    missing = [str(p.relative_to(WORKSPACE_ROOT)).replace("\\", "/") for p in [base / "model.pkl", base / "preprocessor.pkl"] if not _is_valid_binary(p)]
    if missing:
        return ("missing_model", "Model missing", "Diamond model artifacts are missing.", missing, [])
    return ("ready", "Ready", None, [], [])


def _flight_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    hub_dir = Path(__file__).resolve().parents[2] / "ml-service" / "artifacts" / "flight"
    repo_dir = WORKSPACE_ROOT / "Regression" / "Flight-Fare-Prediction" / "Artifacts"
    if (_is_valid_binary(hub_dir / "Model.pkl", 50_000) and _is_valid_binary(hub_dir / "Preprocessor.pkl")) or (
        _is_valid_binary(repo_dir / "Model.pkl", 50_000) and _is_valid_binary(repo_dir / "Preprocessor.pkl")
    ):
        return ("ready", "Ready", None, [], [])
    return (
        "missing_model",
        "Model missing",
        "Flight RandomForestRegressor Model.pkl is missing or an unpulled Git LFS pointer. Run ai-hub/scripts/fix_models.ps1.",
        ["ai-hub/ml-service/artifacts/flight/Model.pkl"],
        [],
    )


def _blog_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    missing_keys = _missing_env(["GROQ_API_KEY"])
    if missing_keys:
        return (
            "missing_api_key",
            "Needs setup",
            "Add GROQ_API_KEY in ai-hub/.env to run the LangGraph writer and validator agents.",
            [],
            missing_keys,
        )
    return ("ready", "Ready", None, [], [])


def _doclify_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    missing_keys = _missing_env(["GROQ_API_KEY"])
    if missing_keys:
        return (
            "missing_api_key",
            "Needs setup",
            "Code tree scanning works now; add GROQ_API_KEY in ai-hub/.env to generate AI file summaries and README outlines.",
            [],
            missing_keys,
        )
    return ("ready", "Ready", None, [], [])


def _travel_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    required = ["GROQ_API_KEY", "TAVILY_API_KEY", "OPENWEATHER_API_KEY"]
    missing_keys = _missing_env(required)
    if missing_keys:
        return (
            "missing_api_key",
            "Needs setup",
            "TravelBrain requires GROQ_API_KEY, TAVILY_API_KEY, and OPENWEATHER_API_KEY in ai-hub/.env.",
            [],
            missing_keys,
        )
    return ("ready", "Ready", None, [], [])


def _market_status() -> tuple[ProjectStatus, str, str | None, list[str], list[str]]:
    if get_env_value("OPENAI_API_KEY") or get_env_value("GROQ_API_KEY"):
        return ("ready", "Ready", None, [], [])
    return (
        "ready",
        "Ready (Charts + News)",
        "Live stock prices, historical OHLCV charts, and Yahoo Finance news work without keys; add GROQ_API_KEY or OPENAI_API_KEY for AI forecast commentary.",
        [],
        ["GROQ_API_KEY"],
    )


PROJECT_DEFINITIONS: dict[str, dict[str, Any]] = {
    "chest-disease-detection": {
        "title": "Chest Disease Detection",
        "category": "Medical",
        "description": "Classify chest CT scan images into Normal or Adenocarcinoma Cancer using a VGG16 transfer learning model.",
        "repo_url": "https://github.com/KalyanM45/End-to-End-Chest-Disease-Classification",
        "repo_path": "Medical/Chest-Disease-Detection",
        "icon": "Heartbeat",
        "required_env_keys": [],
        "medical_disclaimer": True,
        "setup_instructions": "Run `dvc pull` (with configured remote) or execute `python main.py` inside `Medical/Chest-Disease-Detection` to produce `Artifacts/Model_Training/Trained_Model.h5`.",
        "status_fn": _chest_status,
        "fields": [
            FieldSchema(
                name="image",
                label="Chest CT Scan Image",
                type="file",
                required=True,
                helper="Accepted formats: PNG, JPG, JPEG up to 10 MB. Resized to 224 by 224 RGB.",
            )
        ],
        "sample_data": {},
        "about": {
            "architecture": "VGG16 convolutional base with Flatten and Dense softmax output (2 classes)",
            "input_spec": "RGB image tensor of shape (1, 224, 224, 3)",
            "output_spec": "Predicted class (Adenocarcinoma Cancer or Normal) with softmax confidence bars",
            "artifacts": "Artifacts/Model_Training/Trained_Model.h5 (DVC tracked)",
        },
    },
    "diabetes-prediction": {
        "title": "Diabetes Risk Prediction",
        "category": "Medical",
        "description": "Evaluate diabetes risk from 8 clinical diagnostic indicators using a linear Support Vector Machine classifier.",
        "repo_url": "https://github.com/KalyanM45/Diabetes-Prediction-using-Machine-Learning",
        "repo_path": "Medical/Diabetes-Disease-Prediction",
        "icon": "Drop",
        "required_env_keys": [],
        "medical_disclaimer": True,
        "setup_instructions": "Open `Diabetes Prediction using Support Vector Machines.ipynb` and export `scaler.pkl` and `model.pkl` into `Medical/Diabetes-Disease-Prediction/`.",
        "status_fn": _diabetes_status,
        "fields": [
            FieldSchema(name="Pregnancies", label="Pregnancies", type="integer", min=0, max=20, step=1, default=2),
            FieldSchema(name="Glucose", label="Glucose Level (mg/dL)", type="integer", min=0, max=250, step=1, default=138),
            FieldSchema(name="BloodPressure", label="Blood Pressure (mm Hg)", type="integer", min=0, max=160, step=1, default=74),
            FieldSchema(name="SkinThickness", label="Skin Thickness (mm)", type="integer", min=0, max=100, step=1, default=29),
            FieldSchema(name="Insulin", label="Insulin (mu U/mL)", type="integer", min=0, max=900, step=1, default=125),
            FieldSchema(name="BMI", label="Body Mass Index (BMI)", type="number", min=0, max=70, step=0.1, default=31.6),
            FieldSchema(name="DiabetesPedigreeFunction", label="Diabetes Pedigree Function", type="number", min=0.05, max=2.5, step=0.01, default=0.52),
            FieldSchema(name="Age", label="Age (years)", type="integer", min=18, max=100, step=1, default=36),
        ],
        "sample_data": {
            "Pregnancies": 6,
            "Glucose": 148,
            "BloodPressure": 72,
            "SkinThickness": 35,
            "Insulin": 0,
            "BMI": 33.6,
            "DiabetesPedigreeFunction": 0.627,
            "Age": 50,
        },
        "about": {
            "architecture": "StandardScaler preprocessing + Linear SVM (SVC kernel='linear')",
            "input_spec": "8 clinical measurements from the Pima Indians Diabetes dataset (768 samples)",
            "output_spec": "Binary risk classification (Diabetic / Non Diabetic) with confidence score",
            "artifacts": "model.pkl and scaler.pkl (not saved in repository)",
        },
    },
    "heart-disease-prediction": {
        "title": "Heart Disease Prediction",
        "category": "Medical",
        "description": "Assess cardiovascular disease likelihood across 13 clinical and ECG parameters using a Random Forest classifier.",
        "repo_url": "https://github.com/KalyanM45/Heart-Disease-Prediction",
        "repo_path": "Medical/Heart-Disease-Prediction",
        "icon": "Heart",
        "required_env_keys": [],
        "medical_disclaimer": True,
        "setup_instructions": "Run `dvc pull` or execute `src/Heart/pipeline/Training_pipeline.py` inside `Medical/Heart-Disease-Prediction` to restore `Artifacts/Preprocessor.pkl` and `Artifacts/Model.pkl`.",
        "status_fn": _heart_status,
        "fields": [
            FieldSchema(name="age", label="Age (years)", type="integer", min=20, max=100, step=1, default=54),
            FieldSchema(name="sex", label="Biological Sex", type="select", default=1, options=[FieldOption(label="Male", value=1), FieldOption(label="Female", value=0)]),
            FieldSchema(name="cp", label="Chest Pain Type", type="select", default=2, options=[
                FieldOption(label="Typical Angina (0)", value=0),
                FieldOption(label="Atypical Angina (1)", value=1),
                FieldOption(label="Non Anginal Pain (2)", value=2),
                FieldOption(label="Asymptomatic (3)", value=3),
            ]),
            FieldSchema(name="trestbps", label="Resting Blood Pressure (mm Hg)", type="integer", min=80, max=220, step=1, default=130),
            FieldSchema(name="chol", label="Serum Cholesterol (mg/dL)", type="integer", min=100, max=600, step=1, default=246),
            FieldSchema(name="fbs", label="Fasting Blood Sugar > 120 mg/dL", type="select", default=0, options=[FieldOption(label="No (0)", value=0), FieldOption(label="Yes (1)", value=1)]),
            FieldSchema(name="restecg", label="Resting ECG Result", type="select", default=1, options=[
                FieldOption(label="Normal (0)", value=0),
                FieldOption(label="ST T Wave Abnormality (1)", value=1),
                FieldOption(label="Left Ventricular Hypertrophy (2)", value=2),
            ]),
            FieldSchema(name="thalach", label="Max Heart Rate Achieved", type="integer", min=60, max=220, step=1, default=152),
            FieldSchema(name="exang", label="Exercise Induced Angina", type="select", default=0, options=[FieldOption(label="No (0)", value=0), FieldOption(label="Yes (1)", value=1)]),
            FieldSchema(name="oldpeak", label="ST Depression (Oldpeak)", type="number", min=0.0, max=7.0, step=0.1, default=1.2),
            FieldSchema(name="slope", label="Peak Exercise ST Slope", type="select", default=2, options=[
                FieldOption(label="Upsloping (0)", value=0),
                FieldOption(label="Flat (1)", value=1),
                FieldOption(label="Downsloping (2)", value=2),
            ]),
            FieldSchema(name="ca", label="Major Vessels Colored (0 to 4)", type="select", default=0, options=[
                FieldOption(label="0", value=0), FieldOption(label="1", value=1), FieldOption(label="2", value=2), FieldOption(label="3", value=3), FieldOption(label="4", value=4),
            ]),
            FieldSchema(name="thal", label="Thalassemia", type="select", default=2, options=[
                FieldOption(label="Normal (0)", value=0),
                FieldOption(label="Fixed Defect (1)", value=1),
                FieldOption(label="Reversible Defect (2)", value=2),
                FieldOption(label="Other (3)", value=3),
            ]),
        ],
        "sample_data": {
            "age": 58, "sex": 1, "cp": 0, "trestbps": 140, "chol": 254,
            "fbs": 0, "restecg": 0, "thalach": 146, "exang": 1,
            "oldpeak": 2.0, "slope": 1, "ca": 2, "thal": 3,
        },
        "about": {
            "architecture": "Median Imputation + StandardScaler ColumnTransformer + RandomForestClassifier (86.6% test accuracy)",
            "input_spec": "13 standardized clinical, demographic, and ECG attributes",
            "output_spec": "Binary classification (No heart disease detected / Suffering from heart disease)",
            "artifacts": "Artifacts/Preprocessor.pkl and Artifacts/Model.pkl (DVC tracked; mlruns model.pkl present)",
        },
    },
    "diamond-price-prediction": {
        "title": "Diamond Price Prediction",
        "category": "Regression",
        "description": "Estimate gemstone retail value in USD from carat weight, cut, color, clarity, and physical dimensions.",
        "repo_url": "https://github.com/KalyanM45/Diamond-Price-Prediction",
        "repo_path": "Regression/Diamond-Price-Prediction",
        "icon": "Diamond",
        "required_env_keys": [],
        "medical_disclaimer": False,
        "setup_instructions": None,
        "status_fn": _diamond_status,
        "fields": [
            FieldSchema(name="carat", label="Carat Weight", type="number", min=0.2, max=5.0, step=0.01, default=1.01, helper="Typical range: 0.20 to 3.50 ct"),
            FieldSchema(name="cut", label="Cut Quality", type="select", default="Ideal", options=[
                FieldOption(label="Fair", value="Fair"),
                FieldOption(label="Good", value="Good"),
                FieldOption(label="Very Good", value="Very Good"),
                FieldOption(label="Premium", value="Premium"),
                FieldOption(label="Ideal", value="Ideal"),
            ]),
            FieldSchema(name="color", label="Color Grade", type="select", default="E", options=[
                FieldOption(label="D (Colorless)", value="D"),
                FieldOption(label="E", value="E"),
                FieldOption(label="F", value="F"),
                FieldOption(label="G", value="G"),
                FieldOption(label="H", value="H"),
                FieldOption(label="I", value="I"),
                FieldOption(label="J (Light Tint)", value="J"),
            ]),
            FieldSchema(name="clarity", label="Clarity Grade", type="select", default="VS1", options=[
                FieldOption(label="I1 (Included)", value="I1"),
                FieldOption(label="SI2", value="SI2"),
                FieldOption(label="SI1", value="SI1"),
                FieldOption(label="VS2", value="VS2"),
                FieldOption(label="VS1", value="VS1"),
                FieldOption(label="VVS2", value="VVS2"),
                FieldOption(label="VVS1", value="VVS1"),
                FieldOption(label="IF (Internally Flawless)", value="IF"),
            ]),
            FieldSchema(name="depth", label="Total Depth (%)", type="number", min=45.0, max=80.0, step=0.1, default=61.8),
            FieldSchema(name="table", label="Table Width (%)", type="number", min=45.0, max=85.0, step=0.1, default=57.0),
            FieldSchema(name="x", label="Length x (mm)", type="number", min=0.0, max=15.0, step=0.01, default=6.42),
            FieldSchema(name="y", label="Width y (mm)", type="number", min=0.0, max=15.0, step=0.01, default=6.45),
            FieldSchema(name="z", label="Depth z (mm)", type="number", min=0.0, max=15.0, step=0.01, default=3.98),
        ],
        "sample_data": {
            "carat": 1.52,
            "cut": "Premium",
            "color": "F",
            "clarity": "VS2",
            "depth": 62.2,
            "table": 58.0,
            "x": 7.27,
            "y": 7.33,
            "z": 4.55,
        },
        "about": {
            "architecture": "ColumnTransformer (Median Imputer + OrdinalEncoder + StandardScaler) + Lasso Regression",
            "input_spec": "6 numeric measurements and 3 ordinal quality grades trained on 193,573 gemstone records",
            "output_spec": "Predicted market price in USD",
            "artifacts": "Artifacts/preprocessor.pkl and Artifacts/model.pkl (scikit learn 1.3.2)",
        },
    },
    "flight-fare-prediction": {
        "title": "Flight Fare Prediction",
        "category": "Regression",
        "description": "Forecast domestic airfare based on carrier, route cities, departure slot, stops, cabin class, and lead days.",
        "repo_url": "https://github.com/KalyanM45/Flight-Fare-Prediction",
        "repo_path": "Regression/Flight-Fare-Prediction",
        "icon": "AirplaneTilt",
        "required_env_keys": [],
        "medical_disclaimer": False,
        "setup_instructions": "Run `dvc pull` or execute `src/FlightPricePrediction/pipeline/Training_pipeline.py` with `Notebook_Experiments/Data/data.csv` to build `Artifacts/Preprocessor.pkl` and `Artifacts/Model.pkl`.",
        "status_fn": _flight_status,
        "fields": [
            FieldSchema(name="airline", label="Airline Carrier", type="select", default="Vistara", options=[
                FieldOption(label="Vistara", value="Vistara"),
                FieldOption(label="Air India", value="Air_India"),
                FieldOption(label="Indigo", value="Indigo"),
                FieldOption(label="GO FIRST", value="GO_FIRST"),
                FieldOption(label="AirAsia", value="AirAsia"),
                FieldOption(label="SpiceJet", value="SpiceJet"),
            ]),
            FieldSchema(name="source_city", label="Origin City", type="select", default="Delhi", options=[
                FieldOption(label="Delhi", value="Delhi"),
                FieldOption(label="Mumbai", value="Mumbai"),
                FieldOption(label="Bangalore", value="Bangalore"),
                FieldOption(label="Kolkata", value="Kolkata"),
                FieldOption(label="Hyderabad", value="Hyderabad"),
                FieldOption(label="Chennai", value="Chennai"),
            ]),
            FieldSchema(name="destination_city", label="Destination City", type="select", default="Mumbai", options=[
                FieldOption(label="Mumbai", value="Mumbai"),
                FieldOption(label="Delhi", value="Delhi"),
                FieldOption(label="Bangalore", value="Bangalore"),
                FieldOption(label="Kolkata", value="Kolkata"),
                FieldOption(label="Hyderabad", value="Hyderabad"),
                FieldOption(label="Chennai", value="Chennai"),
            ]),
            FieldSchema(name="departure_time", label="Departure Window", type="select", default="Morning", options=[
                FieldOption(label="Early Morning", value="Early_Morning"),
                FieldOption(label="Morning", value="Morning"),
                FieldOption(label="Afternoon", value="Afternoon"),
                FieldOption(label="Evening", value="Evening"),
                FieldOption(label="Night", value="Night"),
                FieldOption(label="Late Night", value="Late_Night"),
            ]),
            FieldSchema(name="arrival_time", label="Arrival Window", type="select", default="Afternoon", options=[
                FieldOption(label="Early Morning", value="Early_Morning"),
                FieldOption(label="Morning", value="Morning"),
                FieldOption(label="Afternoon", value="Afternoon"),
                FieldOption(label="Evening", value="Evening"),
                FieldOption(label="Night", value="Night"),
                FieldOption(label="Late Night", value="Late_Night"),
            ]),
            FieldSchema(name="stops", label="Number of Stops", type="select", default="zero", options=[
                FieldOption(label="Nonstop (0)", value="zero"),
                FieldOption(label="1 Stop", value="one"),
                FieldOption(label="2 or More Stops", value="two_or_more"),
            ]),
            FieldSchema(name="classs", label="Cabin Class", type="select", default="Economy", options=[
                FieldOption(label="Economy", value="Economy"),
                FieldOption(label="Business", value="Business"),
            ]),
            FieldSchema(name="duration", label="Flight Duration (hours)", type="number", min=0.5, max=40.0, step=0.1, default=2.25),
            FieldSchema(name="days_left", label="Days Until Departure", type="integer", min=1, max=90, step=1, default=14),
        ],
        "sample_data": {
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
        "about": {
            "architecture": "OneHotEncoder + OrdinalEncoder + MinMaxScaler pipeline with RandomForestRegressor (R2 = 0.982)",
            "input_spec": "7 route and schedule categorical fields plus duration and booking lead time",
            "output_spec": "Predicted ticket fare",
            "artifacts": "Artifacts/Preprocessor.pkl and Artifacts/Model.pkl (DVC tracked)",
        },
    },
    "multi-agent-blog-generation": {
        "title": "Multi Agent Blog Generation",
        "category": "Generative AI",
        "description": "Orchestrate LangGraph writer and validator agents powered by Groq to author, critique, and publish Markdown posts.",
        "repo_url": "https://github.com/KalyanM45/Multi-Agentic-Blog-Generation",
        "repo_path": "Generative-AI/Multi-Agent-Blog-Generation",
        "icon": "Article",
        "required_env_keys": ["GROQ_API_KEY"],
        "medical_disclaimer": False,
        "setup_instructions": "Set `GROQ_API_KEY` inside `ai-hub/.env` and restart the backend to enable live LangGraph blog generation.",
        "status_fn": _blog_status,
        "fields": [
            FieldSchema(name="topic", label="Article Topic", type="text", default="Understanding Transformer Attention Mechanisms from Scratch", placeholder="Enter a technical AI or engineering topic"),
            FieldSchema(name="domain", label="Knowledge Domain", type="select", default="genai", options=[
                FieldOption(label="Generative AI", value="genai"),
                FieldOption(label="Machine Learning", value="ml"),
                FieldOption(label="Deep Learning", value="dl"),
                FieldOption(label="Natural Language Processing", value="nlp"),
                FieldOption(label="Computer Vision", value="cv"),
                FieldOption(label="Statistics for AI", value="statistics"),
            ]),
            FieldSchema(name="subtopics", label="Focus Subtopics (optional)", type="text", required=False, default="Scaled dot product attention, multi head projection, positional encoding", placeholder="Comma separated subtopics"),
        ],
        "sample_data": {
            "topic": "Retrieval Augmented Generation Architecture Patterns",
            "domain": "genai",
            "subtopics": "Chunking strategies, hybrid dense and sparse retrieval, reranking evaluation",
        },
        "about": {
            "architecture": "LangGraph StateGraph combining Tutorial/News Agent + Validator Agent with iterative revision loop",
            "input_spec": "Technical topic, domain tag, and optional focus subtopics",
            "output_spec": "Streaming agent progress events, validated Markdown article, SEO title, slug, and read time",
            "artifacts": "blogboard/graph/graph.py and blogboard/agents/*/prompts.py",
        },
    },
    "doclify": {
        "title": "Doclify Docs Generator",
        "category": "Generative AI",
        "description": "Scan any repository folder or zip archive respecting gitignore rules and synthesize structured README documentation.",
        "repo_url": "https://github.com/KalyanM45/Doclify",
        "repo_path": "Generative-AI/CLI-for-Docs-Doclify",
        "icon": "FileCode",
        "required_env_keys": ["GROQ_API_KEY"],
        "medical_disclaimer": False,
        "setup_instructions": "Tree scanning works immediately. Add `GROQ_API_KEY` inside `ai-hub/.env` to enable AI file summarization and README synthesis.",
        "status_fn": _doclify_status,
        "fields": [
            FieldSchema(name="folder_path", label="Workspace or Local Folder Path", type="text", required=False, default="Generative-AI/CLI-for-Docs-Doclify", placeholder="Relative workspace path or full local directory"),
            FieldSchema(name="model", label="Groq Model", type="select", default="openai/gpt-oss-20b", options=[
                FieldOption(label="GPT OSS 20B (Fast)", value="openai/gpt-oss-20b"),
                FieldOption(label="GPT OSS 120B (High Quality)", value="openai/gpt-oss-120b"),
                FieldOption(label="Qwen 3.8 27B", value="qwen/qwen3.8-27b"),
            ]),
        ],
        "sample_data": {
            "folder_path": "Generative-AI/CLI-for-Docs-Doclify",
            "model": "openai/gpt-oss-20b",
        },
        "about": {
            "architecture": "Pathspec gitignore scanner + two stage Groq LLM summarization (batch_summary -> final_summary)",
            "input_spec": "Project directory path or uploaded .zip archive (up to 20 MB)",
            "output_spec": "Interactive repository file tree, per file documentation summaries, and downloadable README.md",
            "artifacts": "doclify/utils/scanner.py, doclify/prompts/batch_summary.txt, doclify/prompts/final_summary.txt",
        },
    },
    "travel-planning-agent": {
        "title": "TravelBrain Trip Planner",
        "category": "Agentic AI",
        "description": "Coordinate flight, hotel, weather, and itinerary specialist agents via LangGraph and MCP servers for complete trip plans.",
        "repo_url": "https://github.com/KalyanM45/TravelBrain-Multi-Agent-AI-Travel-Planner",
        "repo_path": "Agentic-AI/Travel-Planning-Agent",
        "icon": "Airplane",
        "required_env_keys": ["GROQ_API_KEY", "DATABASE_URL", "TAVILY_API_KEY", "AVIATIONSTACK_API_KEY", "OPENWEATHER_API_KEY"],
        "medical_disclaimer": False,
        "setup_instructions": "Set `GROQ_API_KEY`, `DATABASE_URL` (PostgreSQL), `TAVILY_API_KEY`, `AVIATIONSTACK_API_KEY`, and `OPENWEATHER_API_KEY` in `ai-hub/.env`.",
        "status_fn": _travel_status,
        "fields": [
            FieldSchema(name="destination", label="Destination City or Country", type="text", default="Kyoto, Japan", placeholder="e.g. Lisbon, Portugal"),
            FieldSchema(name="origin", label="Departure City", type="text", default="London", placeholder="e.g. New York"),
            FieldSchema(name="start_date", label="Start Date", type="date", default="2026-12-18"),
            FieldSchema(name="days", label="Trip Duration (days)", type="integer", min=1, max=21, step=1, default=4),
            FieldSchema(name="budget", label="Total Budget (USD)", type="number", min=200, max=50000, step=50, default=2400),
            FieldSchema(name="preferences", label="Travel Style & Preferences", type="textarea", required=False, default="Cultural landmarks, local food markets, boutique hotels near transit, balanced pace"),
        ],
        "sample_data": {
            "destination": "Paris, France",
            "origin": "New York",
            "start_date": "2027-04-12",
            "days": 5,
            "budget": 3200,
            "preferences": "Museums, historic neighborhoods, direct flights, mid range boutique stay",
        },
        "about": {
            "architecture": "5 node sequential LangGraph pipeline (flight, hotel, weather, itinerary, final) with MCP tool servers and PostgresSaver",
            "input_spec": "Destination, origin, travel dates, duration, budget, and personal preferences",
            "output_spec": "Live agent activity timeline plus day by day structured itinerary cards",
            "artifacts": "src/graph/graph.py, src/agents/*.py, src/mcp_servers/*.py",
        },
    },
    "market-insight": {
        "title": "MarketInsight Stock Explorer",
        "category": "Agentic AI",
        "description": "Combine live Yahoo Finance price charts, company fundamentals, and news feeds with agentic financial commentary.",
        "repo_url": "https://github.com/KalyanM45/MarketInsight",
        "repo_path": "Agentic-AI/Market-Insight",
        "icon": "ChartLineUp",
        "required_env_keys": ["OPENAI_API_KEY"],
        "medical_disclaimer": False,
        "setup_instructions": "Live stock charts, company metrics, and Yahoo Finance news work immediately. Add `OPENAI_API_KEY` in `ai-hub/.env` for Thesys C1 AI agent analysis.",
        "status_fn": _market_status,
        "fields": [
            FieldSchema(name="ticker", label="Ticker Symbol", type="text", default="AAPL", placeholder="e.g. AAPL, MSFT, NVDA, TSLA"),
            FieldSchema(name="period", label="Historical Range", type="select", default="3mo", options=[
                FieldOption(label="1 Month", value="1mo"),
                FieldOption(label="3 Months", value="3mo"),
                FieldOption(label="6 Months", value="6mo"),
                FieldOption(label="1 Year", value="1y"),
            ]),
            FieldSchema(name="question", label="AI Analyst Question (optional)", type="text", required=False, default="Summarize recent price momentum, valuation metrics, and key news catalysts."),
        ],
        "sample_data": {
            "ticker": "NVDA",
            "period": "3mo",
            "question": "Analyze recent revenue momentum, analyst sentiment, and volatility risks.",
        },
        "about": {
            "architecture": "16 Yahoo Finance tools paired with LangChain create_agent and MemorySaver",
            "input_spec": "Equity ticker symbol, lookback range, and optional natural language analysis question",
            "output_spec": "Interactive OHLCV price and volume charts, latest news cards, valuation KPIs, and AI summary",
            "artifacts": "MarketInsight/utils/tools.py and MarketInsight/components/agent.py",
        },
    },
}


def get_project_summary(slug: str) -> ProjectSummary:
    cfg = PROJECT_DEFINITIONS[slug]
    status, status_label, status_reason, missing_models, missing_env = cfg["status_fn"]()
    return ProjectSummary(
        slug=slug,
        title=cfg["title"],
        category=cfg["category"],
        description=cfg["description"],
        status=status,
        status_label=status_label,
        status_reason=status_reason,
        repo_url=cfg["repo_url"],
        repo_path=cfg["repo_path"],
        icon=cfg["icon"],
        required_env_keys=cfg["required_env_keys"],
        missing_env_keys=missing_env,
        missing_models=missing_models,
        setup_instructions=cfg["setup_instructions"],
        medical_disclaimer=cfg["medical_disclaimer"],
    )


def get_project_meta(slug: str) -> ProjectMeta:
    summary = get_project_summary(slug)
    cfg = PROJECT_DEFINITIONS[slug]
    return ProjectMeta(
        **summary.model_dump(),
        fields=cfg["fields"],
        sample_data=cfg["sample_data"],
        about=cfg["about"],
    )


def list_all_projects() -> list[ProjectSummary]:
    return [get_project_summary(slug) for slug in PROJECT_DEFINITIONS]
