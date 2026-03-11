@echo off
echo ========================================
echo  Mandi Price Gap - Starting Application
echo ========================================

echo.
echo [1/2] Starting Backend (Python Flask)...
cd backend
if not exist venv (
    echo Creating virtual environment...
    python -m venv venv
    call venv\Scripts\activate
    pip install flask flask-cors pandas numpy scipy scikit-learn xgboost joblib python-dotenv
) else (
    call venv\Scripts\activate
)
start cmd /k "call venv\Scripts\activate && python app.py"

echo.
echo [2/2] Starting Frontend (React)...
cd ..\frontend
if not exist node_modules (
    echo Installing Node packages (first time, takes a few minutes)...
    npm install
)
start cmd /k "npm start"

echo.
echo ✅ Both servers starting!
echo Backend:  http://localhost:5000
echo Frontend: http://localhost:3000
echo.
pause
