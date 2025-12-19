# Quick Start Guide

Get PollutionAgent up and running in 5 minutes!

## Prerequisites

- Python 3.10+
- Node.js 18+
- API Keys:
  - WAQI API token ([Get it here](https://aqicn.org/api/))
  - OpenWeather API key ([Get it here](https://openweathermap.org/api))
  - Google Maps API key ([Get it here](https://developers.google.com/maps/documentation/javascript/get-api-key))
  - Google Gemini API key ([Get it here](https://makersuite.google.com/app/apikey))

## Setup Steps

### 1. Backend Setup

```bash
cd backend
python -m venv venv

# On Windows:
venv\Scripts\activate

# On Mac/Linux:
source venv/bin/activate

pip install -r requirements.txt
```

### 2. Configure Backend Environment

Create `backend/.env`:

```env
WAQI_API_KEY=your_waqi_token_here
OPENWEATHER_API_KEY=your_openweather_key_here
GOOGLE_MAPS_API_KEY=your_google_maps_key_here
GEMINI_API_KEY=your_gemini_key_here
ENVIRONMENT=development
BACKEND_URL=http://localhost:8000
```

### 3. Start Backend

```bash
cd backend
uvicorn main:app --reload --port 8000
```

Backend will be available at `http://localhost:8000`

### 4. Frontend Setup

Open a new terminal:

```bash
cd frontend
npm install
```

### 5. Configure Frontend Environment

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key_here
```

### 6. Start Frontend

```bash
cd frontend
npm run dev
```

Frontend will be available at `http://localhost:3000`

## Testing

1. Open `http://localhost:3000` in your browser
2. The map will auto-detect your location (or default to Hyderabad)
3. Click on the map to select a location
4. View pollution data and AI explanations
5. Try asking questions in the chat interface!

## Troubleshooting

### Backend won't start
- Check that all API keys are set in `.env`
- Ensure port 8000 is not in use
- Check Python version: `python --version` (should be 3.10+)

### Frontend won't start
- Check that Node.js version is 18+: `node --version`
- Delete `node_modules` and run `npm install` again
- Check that port 3000 is not in use

### API errors
- Verify all API keys are correct
- Check API rate limits (especially WAQI - 1000 requests/day free tier)
- Check network connectivity

### Map not loading
- Verify Google Maps API key is correct
- Check browser console for errors
- Ensure Maps JavaScript API is enabled in Google Cloud Console

## Next Steps

- Read the full [README.md](README.md) for detailed documentation
- Check [backend/README.md](backend/README.md) for API details
- Check [frontend/README.md](frontend/README.md) for frontend details

