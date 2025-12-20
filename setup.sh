#!/bin/bash

echo "🌍 Setting up PollutionAgent..."

# Backend setup
echo "📦 Setting up backend..."
cd backend
python -m venv venv
source venv/bin/activate
pip install -r requirements.txt
cd ..

# Frontend setup
echo "📦 Setting up frontend..."
cd depricated_frontend
npm install
cd ..

echo "✅ Setup complete!"
echo ""
echo "Next steps:"
echo "1. Copy backend/.env.example to backend/.env and add your API keys"
echo "2. Copy frontend/.env.example to frontend/.env.local and add your API keys"
echo "3. Run backend: cd backend && source venv/bin/activate && uvicorn main:app --reload"
echo "4. Run frontend: cd frontend && npm run dev"

