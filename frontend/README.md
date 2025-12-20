# Frontend - PollutionAgent

React-based frontend for PollutionAgent. For full project documentation, see the main [README.md](../README.md).

## Quick Start

### 1. Install Dependencies

```bash
npm install
```

### 2. Environment Variables (Optional)

Create `.env` file:

```env
VITE_API_URL=http://localhost:8000/api
VITE_GOOGLE_MAPS_API_KEY=your_key_here
```

### 3. Run Development Server

```bash
npm run dev
```

Frontend will start on `http://localhost:5173`

## Available Scripts

- `npm run dev` - Start development server
- `npm run build` - Build for production
- `npm run preview` - Preview production build
- `npm run lint` - Run ESLint

## Project Structure

```
frontend/
├── src/
│   ├── components/      # React components
│   │   ├── ChatInterface.tsx
│   │   ├── MapView.tsx
│   │   └── ...
│   ├── lib/
│   │   └── api/        # API client functions
│   └── config/         # Configuration
├── public/             # Static assets
└── package.json
```

## Features

- **Interactive Map** - Click to analyze pollution at any location
- **Chat Interface** - Natural language interaction with AI agent
- **Pollution Dashboard** - Real-time air quality metrics
- **Route Analysis** - Compare routes for healthiest commute

## Backend Connection

The frontend connects to the backend API at `http://localhost:8000/api` by default.

Make sure the backend is running before starting the frontend.

## Troubleshooting

- **Backend Not Running:** Start backend first (`cd backend && python main.py`)
- **Map Not Loading:** Check `VITE_GOOGLE_MAPS_API_KEY` (optional)
- **CORS Errors:** Backend should have CORS enabled (already configured)

For detailed setup instructions, see [SETUP.md](../SETUP.md).
