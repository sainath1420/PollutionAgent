# PollutionAgent Backend

FastAPI backend with multi-agent system for air pollution analysis.

## Quick Start

1. **Install dependencies:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   pip install -r requirements.txt
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env
   # Edit .env with your API keys
   ```

3. **Run the server:**
   ```bash
   uvicorn main:app --reload --port 8000
   ```

## API Endpoints

### `GET /`
Root endpoint - returns API information

### `GET /health`
Health check endpoint

### `POST /api/analyze`
Analyze pollution for a location

**Request:**
```json
{
  "latitude": 17.3850,
  "longitude": 78.4867
}
```

**Response:**
Complete analysis with pollution data, reasoning, and evidence

### `POST /api/chat`
Chat with the AI agent

**Request:**
```json
{
  "message": "Why is the air quality bad here?",
  "location": {
    "latitude": 17.3850,
    "longitude": 78.4867
  },
  "conversation_history": []
}
```

### `GET /api/pollution?lat={lat}&lon={lon}`
Get raw pollution data

### `GET /api/weather?lat={lat}&lon={lon}`
Get raw weather data

## Agents

- **DataAgent**: Fetches pollution and weather data
- **FusionAgent**: Combines and normalizes data
- **ReasoningAgent**: Explains pollution causes using Gemini
- **EvidenceAgent**: Generates evidence and proof
- **ChatAgent**: Handles conversational interactions

