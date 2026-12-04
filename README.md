# 🚀 AI Projects Hub

### One Platform. Nine AI Projects. Endless Possibilities.

**AI Projects Hub** is a unified web workspace that brings together 9 Machine Learning, Deep Learning, Generative AI, and Agentic AI projects into a single interactive platform.

Instead of running multiple repositories independently, this platform provides a centralized dashboard where users can explore, interact with, and execute different AI applications through a consistent interface.

Built with **React, TypeScript, FastAPI, TensorFlow, Scikit-learn, and LangGraph**, the platform combines traditional machine learning with modern AI-powered applications.

---

## ✨ Key Highlights

- 🧠 **9 Integrated AI Projects** across four major AI categories.
- 📊 **Unified Dashboard** with project discovery, search, and category filtering.
- 🔬 **Machine Learning Predictions** using trained Scikit-learn models.
- 🏥 **Medical AI Applications** for chest disease, diabetes, and heart disease prediction.
- 🤖 **Multi-Agent AI Systems** powered by LangGraph and LLMs.
- 📈 **Live Financial Intelligence** with Yahoo Finance integration.
- ✈️ **AI Travel Planning** with multi-agent workflows.
- 📄 **AI Document Generation** with automated README synthesis.
- ⚡ **Real-Time Updates** using Server-Sent Events (SSE).
- 🎨 **Modern UI** with dark/light mode, responsive layouts, and interactive charts.
- 🛡️ **Isolated Inference Services** to maintain compatibility between different ML dependencies.

---

## 🧩 Projects Included

The platform integrates 9 AI/ML applications organized into four categories.

### 🏥 1. Medical AI

| Project | Description |
|---|---|
| Chest Disease Detection | Deep learning-based chest CT scan classification using a VGG16 model. |
| Diabetes Risk Prediction | Predicts diabetes risk using a trained machine learning model. |
| Heart Disease Prediction | Estimates heart disease risk using clinical input features. |

*Note: Medical predictions are intended for educational and research purposes only. They are not a substitute for professional medical diagnosis.*

### 📊 2. Machine Learning & Regression

| Project | Description |
|---|---|
| Diamond Price Prediction | Estimates diamond prices in USD using a trained regression model. |
| Flight Fare Prediction | Predicts flight ticket prices using machine learning. |

### 🤖 3. Generative AI

| Project | Description |
|---|---|
| Multi-Agent Blog Generation | Generates structured blog content through collaborative AI agents with a live execution timeline. |
| Doclify – AI Documentation Generator | Analyzes project folders and generates README documentation using Groq-powered AI. |

### 🌐 4. Agentic AI

| Project | Description |
|---|---|
| TravelBrain | Multi-agent AI travel planner that generates structured day-by-day travel itineraries. |
| MarketInsight | AI-powered stock explorer with financial charts, company metrics, market news, and analyst commentary. |

---

## 🏗️ System Architecture

The platform follows a modular architecture with isolated inference services.

This approach allows legacy machine learning models to run alongside modern AI frameworks without dependency conflicts.

```text
                    AI PROJECTS HUB
                           |
                           |
                  React + Vite Frontend
                       Port 5173
                           |
                           |
                  FastAPI Main Backend
                       Port 8000
                           |
             +-------------+-------------+
             |             |             |
             |             |             |
          ML Proxy      CV Proxy      AI Services
             |             |             |
             |             |             |
       ML Inference   Chest TF       LangGraph
       Service        Service       Groq / APIs
       Port 8001      Port 8002
             |             |
             |             |
       Scikit-learn    TensorFlow
       Models          VGG16 Model
```

### Backend Services

**1. ML Inference Service**

- Python 3.11
- Scikit-learn 1.3.2
- NumPy 1.26.4
- Handles tabular ML predictions.
- Supports Diabetes, Heart Disease, Diamond, and Flight Fare models.

**2. Chest TensorFlow Service**

- Python 3.11
- TensorFlow CPU 2.15.0
- VGG16-based chest CT classification.
- Loads the trained `.h5` model.

**3. Main FastAPI Backend**

- Python 3.13
- FastAPI
- Pydantic v2
- Groq
- LangGraph
- HTTPX

Responsible for API routing, project registration, AI workflows, and communication with isolated inference services.

**4. Frontend**

- React
- TypeScript
- Vite
- Tailwind CSS
- Recharts
- Framer Motion
- Phosphor Icons

---

## 🛠️ Technology Stack

| Category | Technologies |
|---|---|
| Frontend | React, TypeScript, Vite |
| Styling | Tailwind CSS |
| Backend | Python, FastAPI |
| Machine Learning | Scikit-learn, NumPy |
| Deep Learning | TensorFlow, VGG16 |
| Generative AI | Groq, LLMs |
| Agentic AI | LangGraph |
| Financial Data | Yahoo Finance |
| Visualization | Recharts |
| Real-Time Communication | Server-Sent Events |
| API Communication | HTTPX |
| Version Control | Git, GitHub, Git LFS |

---

## 📂 Project Structure

```text
ai-hub/
│
├── .env.example
├── README.md
│
├── docs/
│   ├── PROJECT_ANALYSIS.md
│   └── screenshots/
│
├── ml-service/
│   ├── main.py
│   ├── artifacts/
│   │   ├── diabetes/
│   │   ├── heart/
│   │   └── flight/
│   └── requirements.txt
│
├── chest-service/
│   ├── main.py
│   ├── train_from_config.py
│   ├── artifacts/
│   │   └── Trained_Model.h5
│   └── requirements.txt
│
├── backend/
│   ├── main.py
│   ├── core/
│   ├── schemas/
│   ├── services/
│   ├── routers/
│   └── tests/
│
├── frontend/
│   └── src/
│       ├── components/
│       ├── pages/
│       ├── lib/
│       ├── types/
│       └── test/
│
└── scripts/
    ├── setup.bat
    ├── run.bat
    └── run.sh
```

---

## ⚙️ Installation & Setup

### Prerequisites

Make sure you have installed:

- Python 3.11
- Python 3.13
- Node.js and npm
- Git
- Git LFS

**Note:** Python 3.11 is required for the isolated ML and TensorFlow services, while Python 3.13 is used by the main backend.

### 1. Clone the Repository

```bash
git clone https://github.com/SaadKhawer/ai-projects-hub.git
```

```bash
cd ai-projects-hub
```

### 2. Download Git LFS Models

If Git LFS is installed:

```bash
git lfs install
git lfs pull
```

This downloads the trained machine learning and deep learning model artifacts.

### 3. Configure Environment Variables

Create a `.env` file inside the `ai-hub/` directory.

Copy the example configuration:

```bash
copy ai-hub\.env.example ai-hub\.env
```

Configure the required API keys:

| Variable | Purpose |
|---|---|
| GROQ_API_KEY | Blog generation, Doclify, and TravelBrain |
| OPENAI_API_KEY | MarketInsight AI commentary |
| DATABASE_URL | TravelBrain database integration |
| TAVILY_API_KEY | TravelBrain web search |
| AVIATIONSTACK_API_KEY | Flight information |
| OPENWEATHER_API_KEY | Weather information |

Some projects require external API keys for their complete functionality. Other features, including local ML predictions, can operate without LLM API keys.

### 4. Install Dependencies

Run the setup script from the repository's parent directory:

**Windows:**

```bat
ai-hub\scripts\setup.bat
```

### 5. Start All Services

**Windows:**

```bat
ai-hub\scripts\run.bat
```

**Linux/macOS:**

```bash
bash ai-hub/scripts/run.sh
```

### 6. Open the Application

Once all services are running, open:

```text
http://localhost:5173
```

Backend API:

```text
http://localhost:8000
```

---

## 🔌 API Overview

The FastAPI backend exposes centralized API endpoints.

| Endpoint | Description |
|---|---|
| `/api/health` | Backend health status |
| `/api/projects` | Available project registry |
| `/api/<project>/meta` | Project metadata and readiness |
| `/api/<project>/predict` | Project prediction endpoint |

Individual AI applications also expose their respective specialized endpoints.

---

## 🛡️ Reliability & Error Handling

The platform includes several mechanisms to improve reliability:

- Structured JSON error responses.
- Missing-model detection.
- Missing API key notifications.
- Input file type and size validation.
- Offline retry notifications.
- Server-Sent Events cancellation.
- Isolated inference services.
- Project readiness indicators.

These features help users identify configuration problems without unnecessarily crashing the entire application.

---

## 📸 Screenshots

Screenshots of the application will be available in:

```text
ai-hub/docs/screenshots/
```

Planned screenshots:

- Unified Dashboard
- Medical AI Workspaces
- Regression Prediction Interface
- Multi-Agent Blog Generator
- Doclify Documentation Generator
- TravelBrain Planner
- MarketInsight Dashboard

---

## 🔐 Security & Configuration

- Keep API keys inside `.env`.
- Never commit secrets or credentials.
- Use `.env.example` for documenting required environment variables.
- Keep large trained model artifacts managed through Git LFS.
- Validate uploaded files before processing.

---

## 🎯 Future Improvements

- [ ] Cloud deployment with production-ready infrastructure.
- [ ] User authentication and personalized workspaces.
- [ ] Persistent prediction history.
- [ ] More integrated ML and AI projects.
- [ ] Advanced agent observability.
- [ ] Model performance monitoring.
- [ ] Docker-based service orchestration.
- [ ] Automated CI/CD testing and deployment.

---

## 👨‍💻 Author

**Muhammad Saad**

AI/ML Developer | Generative AI | Agentic AI | Machine Learning

Interested in building intelligent applications that combine machine learning, automation, and modern AI technologies.

### Connect With Me

- GitHub: [@SaadKhawer](https://github.com/SaadKhawer)

---

## ⭐ Support

If you find this project interesting or useful, consider giving the repository a ⭐ on GitHub.

Contributions, suggestions, and feedback are always welcome!

---

**Built with curiosity, experimentation, and a passion for Artificial Intelligence.** 🚀
