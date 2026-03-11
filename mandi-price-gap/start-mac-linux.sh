#!/bin/bash
echo "========================================"
echo " Mandi Price Gap - Starting Application"
echo "========================================"

# Start backend
echo ""
echo "[1/2] Starting Backend (Python Flask)..."
cd backend

if [ ! -d "venv" ]; then
    echo "Creating virtual environment..."
    python3 -m venv venv
    source venv/bin/activate
    pip install flask flask-cors pandas numpy scipy scikit-learn xgboost joblib python-dotenv
else
    source venv/bin/activate
fi

python app.py &
BACKEND_PID=$!
echo "Backend started (PID: $BACKEND_PID)"

# Start frontend
echo ""
echo "[2/2] Starting Frontend (React)..."
cd ../frontend

if [ ! -d "node_modules" ]; then
    echo "Installing Node packages..."
    npm install
fi

npm start &
FRONTEND_PID=$!

echo ""
echo "✅ Both servers started!"
echo "Backend:  http://localhost:5000"
echo "Frontend: http://localhost:3000"
echo ""
echo "Press Ctrl+C to stop both servers"

# Wait for Ctrl+C
trap "kill $BACKEND_PID $FRONTEND_PID; exit" INT
wait
