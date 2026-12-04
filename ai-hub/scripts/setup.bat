@echo off
setlocal
set ROOT=%~dp0..

echo [AI Hub] Setting up ML Inference Service (Python 3.11 + scikit-learn 1.3.2)...
pushd "%ROOT%\ml-service"
if not exist ".venv" uv venv --python 3.11 .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
popd

echo [AI Hub] Setting up Chest TensorFlow Service (Python 3.11 + tensorflow-cpu 2.15)...
pushd "%ROOT%\chest-service"
if not exist ".venv" uv venv --python 3.11 .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
popd

echo [AI Hub] Setting up FastAPI Backend...
pushd "%ROOT%\backend"
if not exist ".venv" uv venv --python 3.13 .venv
uv pip install --python .venv\Scripts\python.exe -r requirements.txt
popd

echo [AI Hub] Installing Frontend Dependencies...
pushd "%ROOT%\frontend"
call npm install
popd

echo [AI Hub] Setup complete! Run scripts\run.bat to launch the app.
endlocal
