@echo off
echo ===================================================
echo Starting OMNI Terminal full stack...
echo ===================================================

:: 1. Start ML Eng 1 (Geospatial Model) on port 8001
echo Starting ML Eng 1 (Port 8001)...
start "ML Eng 1" cmd /k "cd ml\eng1 && set PYTHONPATH=. && ..\..\omni_backend\venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8001"

:: 2. Start ML Eng 2 (NLP / XGBoost) on port 8002
echo Starting ML Eng 2 (Port 8002)...
start "ML Eng 2" cmd /k "cd ml\eng2 && set PYTHONPATH=. && ..\..\omni_backend\venv\Scripts\uvicorn app.main:app --host 0.0.0.0 --port 8002"

:: 3. Start Django Backend on port 8000
echo Starting Django Backend (Port 8000)...
start "Django Backend" cmd /k "cd omni_backend && .\venv\Scripts\python manage.py runserver"

:: 4. Start React Frontend
echo Starting React Frontend...
start "React Frontend" cmd /k "cd frontend && npm run dev"

echo ===================================================
echo All services launched in separate windows!
echo - Frontend:    http://localhost:5173
echo - Backend API: http://localhost:8000
echo - ML Eng 1:    http://localhost:8001
echo - ML Eng 2:    http://localhost:8002
echo ===================================================
