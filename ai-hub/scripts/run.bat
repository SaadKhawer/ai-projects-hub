@echo off
setlocal
set ROOT=%~dp0..
set PYTHONUNBUFFERED=1

echo Starting AI Projects Hub services...
start "AI Hub ML Service (8001)" cmd /k "cd /d "%ROOT%\ml-service" && .venv\Scripts\python.exe -u -m uvicorn main:app --host 127.0.0.1 --port 8001"
start "AI Hub Chest Service (8002)" cmd /k "cd /d "%ROOT%\chest-service" && .venv\Scripts\python.exe -u -m uvicorn main:app --host 127.0.0.1 --port 8002"
start "AI Hub Backend (8000)" cmd /k "cd /d "%ROOT%\backend" && .venv\Scripts\python.exe -u -m uvicorn main:app --host 127.0.0.1 --port 8000"
start "AI Hub Frontend (5173)" cmd /k "cd /d "%ROOT%\frontend" && npm run dev"

echo All services launched:
echo   Frontend UI   : http://localhost:5173
echo   FastAPI API   : http://127.0.0.1:8000/docs
echo   ML Service    : http://127.0.0.1:8001/health
echo   Chest Service : http://127.0.0.1:8002/health
endlocal
