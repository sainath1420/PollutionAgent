# Setup Guide

Complete setup instructions for PollutionAgent backend and frontend.

## Prerequisites

- **Python 3.11+** (for backend)
- **Node.js 16+** (for frontend)
- **API Keys** (see below)

## Backend Setup

### 1. Install Dependencies

```bash
cd backend
pip install -r requirements.txt
```

### 2. Environment Variables

Create a `.env` file in the `backend/` directory:

```env
# REQUIRED API Keys
WAQI_API_KEY=your_waqi_token_here
OPENWEATHER_API_KEY=your_openweather_api_key_here
OPENAI_API_KEY=your_openai_api_key_here

# OPTIONAL API Keys
GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
GEMINI_API_KEY=your_gemini_api_key_here

# Configuration
ENVIRONMENT=development
BACKEND_URL=http://localhost:8000
```

### 3. Get API Keys

#### WAQI API Key (Free)
- **Get it:** https://aqicn.org/api/
- **Free tier:** 1,000 requests/day
- **Purpose:** Ground-based air quality sensor data

#### OpenWeather API Key (Free)
- **Get it:** https://openweathermap.org/api
- **Free tier:** 60 calls/minute, 1M calls/month
- **Purpose:** Weather data + satellite-enhanced air pollution data

#### OpenAI API Key (Pay-as-you-go)
- **Get it:** https://platform.openai.com/api-keys
- **Cost:** ~$0.01-0.05 per 1000 requests (GPT-4o-mini is very affordable)
- **Purpose:** Powers the AI reasoning agent

#### Google Maps API Key (Optional)
- **Get it:** https://console.cloud.google.com/google/maps-apis
- **Free tier:** $200 credit/month
- **Purpose:** Route analysis (currently optional)
- **Note:** Requires billing setup

### 4. Run Backend

```bash
cd backend
python main.py
```

Or with uvicorn:
```bash
uvicorn main:app --reload
```

Backend will start on `http://localhost:8000`

## Frontend Setup

### 1. Install Dependencies

```bash
cd frontend
npm install
```

### 2. Environment Variables (Optional)

Create a `.env` file in the `frontend/` directory:

```env
# Backend API URL (defaults to http://localhost:8000/api if not set)
VITE_API_URL=http://localhost:8000/api

# Google Maps API Key (optional - map will show error if missing)
VITE_GOOGLE_MAPS_API_KEY=your_google_maps_api_key_here
```

### 3. Run Frontend

```bash
cd frontend
npm run dev
```

Frontend will start on `http://localhost:5173`

## Quick Start

1. **Start Backend:**
   ```bash
   cd backend
   python main.py
   ```

2. **Start Frontend (new terminal):**
   ```bash
   cd frontend
   npm run dev
   ```

3. **Open Browser:**
   - Navigate to `http://localhost:5173`
   - Click on the map to analyze pollution at any location

## Troubleshooting

### Backend Issues

- **Missing API Keys:** Make sure `.env` file exists in `backend/` directory
- **Port Already in Use:** Change port in `main.py` or kill existing process
- **Import Errors:** Make sure you're in the `backend/` directory when running

### Frontend Issues

- **Backend Not Running:** Make sure backend is running on `http://localhost:8000`
- **CORS Errors:** Backend should have CORS enabled (already configured)
- **Map Not Loading:** Check `VITE_GOOGLE_MAPS_API_KEY` in `.env` (optional)

## Cost Estimate

- **WAQI:** Free (1,000 requests/day)
- **OpenWeather:** Free (1M calls/month)
- **OpenAI GPT-4o-mini:** ~$0.01-0.05 per 1000 requests
- **Google Maps:** Free tier $200/month credit
- **Total:** ~$0-5/month for development/testing

## Project Structure

```
PollutionAgent/
├── backend/
│   ├── agents/          # AI agents
│   ├── models.py        # Data models
│   ├── config.py        # Configuration
│   ├── main.py          # FastAPI app
│   └── .env             # Environment variables
├── frontend/
│   ├── src/
│   │   ├── components/  # React components
│   │   └── lib/api/    # API clients
│   └── .env            # Environment variables
└── README.md           # Main documentation
```

