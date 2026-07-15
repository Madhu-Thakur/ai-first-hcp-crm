@echo off
:: Change directory to the folder containing this batch script
cd /d "%~dp0"

echo ====================================================================
echo             Starting LifeScience AI-First HCP CRM Module            
echo ====================================================================
echo.

echo Starting FastAPI Backend Server in a new window...
start "CRM FastAPI Backend" cmd /k "cd backend && venv\Scripts\python.exe -m uvicorn app.main:app --host 127.0.0.1 --port 8000 --reload"

echo Starting React Vite Frontend Server in a new window...
start "CRM React Frontend" cmd /k "cd frontend && npm run dev -- --host 127.0.0.1 --port 5173"

echo.
echo ====================================================================
echo Services launched!
echo - Backend API running at: http://localhost:8000
echo - Frontend UI running at: http://localhost:5173
echo ====================================================================
pause
