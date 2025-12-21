# PollutionAgent Backend

This is the backend for PollutionAtlas, providing APIs for pollution analysis and health-aware travel planning.

## 🏗️ Architecture

The backend is built with FastAPI and uses the Agno framework for agentic AI.

### Core Agents

*   **Data Agent**: Fetches pollution and weather data from WAQI and OpenWeather.
*   **Satellite Data Agent**: Fetches satellite-enhanced pollution data.
*   **Fusion Agent**: Combines and normalizes data from multiple sources.
*   **Reasoning Agent**: Explains pollution causes and health impacts.
*   **Evidence Agent**: Generates evidence and summaries.
*   **Travel Agent**: Orchestrates route planning, fetching routes from Google Maps and analyzing air quality along them using the other agents.

## 🚀 Setup

1.  **Install Dependencies**
    ```bash
    pip install -r requirements.txt
    ```

2.  **Environment Variables**
    Copy `.env.example` to `.env` and fill in your API keys.
    ```bash
    cp .env.example .env
    ```

    Required keys:
    *   `OPENWEATHER_API_KEY`
    *   `OPENAI_API_KEY`

    Optional/Recommended keys:
    *   `WAQI_API_KEY`
    *   `GOOGLE_MAPS_API_KEY` (Required for travel planning)
    *   `DATABASE_URL` (PostgreSQL connection string for Agno session management - Supabase format: `postgresql://postgres:[password]@[host]:5432/postgres`. If not provided, Agno will use SQLite as fallback)

3.  **Run the Server**
    ```bash
    uvicorn main:app --reload
    ```
    The API will be available at `http://localhost:8080`.

## 🔌 API Endpoints

*   **POST `/api/analyze`**: Analyze pollution for a specific location.
*   **POST `/api/travel`**: Plan a travel route with pollution analysis or chat with the travel agent. 
    * Supports chat continuation via optional `session_id` parameter.
    * **Session Management**: 
      - First request: Don't include `session_id`. The API generates one and returns it.
      - Store the returned `session_id` (e.g., in localStorage) and include it in subsequent requests to continue the conversation.
      - The `session_id` is always returned in the response for both route planning and chat queries.
*   **GET `/api/pollution`**: Get raw pollution data for coordinates.
*   **GET `/api/weather`**: Get raw weather data for coordinates.
*   **GET `/api/health`**: API health check.

## 📂 Project Structure

*   `main.py`: FastAPI entry point and route definitions.
*   `config.py`: Configuration and environment variable management.
*   `agno_agent.py`: Agno agent setup and tool definitions.
*   `models.py`: Pydantic models for API requests/responses.
*   `agents/`: Directory containing individual agent implementations.
