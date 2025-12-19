# PowerShell setup script for PollutionAgent

Write-Host "🌍 Setting up PollutionAgent..." -ForegroundColor Cyan

# Backend setup
Write-Host "📦 Setting up backend..." -ForegroundColor Yellow
Set-Location backend
python -m venv venv
.\venv\Scripts\Activate.ps1
pip install -r requirements.txt
Set-Location ..

# Frontend setup
Write-Host "📦 Setting up frontend..." -ForegroundColor Yellow
Set-Location frontend
npm install
Set-Location ..

Write-Host "✅ Setup complete!" -ForegroundColor Green
Write-Host ""
Write-Host "Next steps:" -ForegroundColor Cyan
Write-Host "1. Copy backend\.env.example to backend\.env and add your API keys"
Write-Host "2. Copy frontend\.env.example to frontend\.env.local and add your API keys"
Write-Host "3. Run backend: cd backend && .\venv\Scripts\Activate.ps1 && uvicorn main:app --reload"
Write-Host "4. Run frontend: cd frontend && npm run dev"

