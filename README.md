# PollutionAgent 🌍

> An AI-powered environmental investigator that explains why air pollution is happening — not just how bad it is.

[![Python](https://img.shields.io/badge/Python-3.10+-blue.svg)](https://www.python.org/)
[![FastAPI](https://img.shields.io/badge/FastAPI-0.104+-green.svg)](https://fastapi.tiangolo.com/)
[![Next.js](https://img.shields.io/badge/Next.js-14+-black.svg)](https://nextjs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 📋 Table of Contents

- [Project Overview](#-project-overview)
- [Problem Statement](#-problem-statement)
- [Solution Summary](#-solution-summary)
- [System Architecture](#-system-architecture)
- [AI Agent Architecture](#-ai-agent-architecture)
- [UI Architecture](#-ui-architecture)
- [External APIs & Data Sources](#-external-apis--data-sources)
- [Technology Stack](#-technology-stack)
- [Installation & Setup](#-installation--setup)
- [Usage](#-usage)
- [Deployment](#-deployment)
- [Demo Flow](#-demo-flow)
- [Future Enhancements](#-future-enhancements)
- [Contributing](#-contributing)
- [License](#-license)

## 🎯 Project Overview

**PollutionAgent** is an agentic AI system designed to transform how citizens and authorities understand air pollution. Unlike traditional air quality dashboards that only display AQI values, PollutionAgent acts as an environmental investigator that:

- 🔍 **Identifies pollution sources** based on real-time data
- 💡 **Explains sudden spikes** with evidence-backed reasoning
- 📊 **Provides actionable insights** for citizens and authorities
- 💬 **Answers questions** in plain, conversational language

### Problem Statement

Existing air quality platforms only display AQI values and charts. They fail to:

- ❌ Identify pollution sources
- ❌ Explain sudden spikes
- ❌ Provide actionable insights
- ❌ Answer citizen questions in plain language

### Solution Summary

PollutionAgent is an agentic AI system that:

1. Takes a user-selected location (via map interface)
2. Collects live pollution, weather, and contextual data
3. Uses reasoning agents to identify likely pollution sources
4. Produces evidence-backed explanations
5. Allows natural language interaction via an AI-powered UI

**This system behaves like an environmental investigator, not a dashboard.**

## 🏗️ System Architecture

```
┌─────────────────────────────────────────┐
│     Frontend (CopilotKit UI)            │
│     - React/Next.js                     │
│     - Google Maps Integration           │
│     - AI Chat Interface                 │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│     FastAPI Backend                     │
│     - REST API Endpoints                │
│     - Agent Orchestration               │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│     Agno Multi-Agent System             │
│     ├── Data Agent                      │
│     ├── Fusion Agent                    │
│     ├── Reasoning Agent (Gemini)        │
│     ├── Evidence Agent                  │
│     └── Chat Agent                      │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│     External APIs & Data Sources        │
│     - WAQI (Air Quality)                │
│     - OpenWeather (Weather)             │
│     - Google Maps (Geolocation)         │
│     - Sentinel-5P (Satellite Data)      │
└─────────────────────────────────────────┘
```

## 🤖 AI Agent Architecture (Agno Framework)

We use [Agno](https://github.com/agno-ai/agno) to implement a multi-agent, role-based architecture.

### Agent Roles

#### 1. 📊 Data Agent

**Responsibility:** Fetch live pollution and weather data for a selected location

**Inputs:**
- Latitude & Longitude

**Outputs:**
- AQI metrics (PM2.5, PM10, NO₂)
- Weather context (wind speed, direction)
- Timestamp and location metadata

**Implementation:**
- Integrates with WAQI API for air quality data
- Integrates with OpenWeather API for meteorological data
- Handles API rate limiting and error recovery

#### 2. 🔄 Fusion Agent

**Responsibility:** Combine multiple data sources into a single structured context

**Tasks:**
- Normalize AQI values across different scales
- Compare against historical baseline
- Detect abnormal pollution spikes
- Correlate weather patterns with pollution levels

**Outputs:**
- Unified data structure
- Anomaly detection flags
- Trend indicators (↑ spike / ↓ normal)

#### 3. 🧠 Reasoning Agent (LLM-powered)

**Responsibility:** Explain why pollution is high

**Capabilities:**
- Correlates AQI spikes with:
  - Wind direction and speed
  - Known traffic zones
  - Industrial/construction areas
  - Time of day patterns
- Produces probabilistic reasoning
- Generates human-readable explanations

**Powered by:** Google Gemini (LLM)

**Example Output:**
> "The PM2.5 level is 180 µg/m³ (Unhealthy). Based on current wind patterns (NW at 12 km/h) and the location's proximity to the industrial zone 2km northeast, the elevated pollution is likely caused by industrial emissions being carried by the wind. Traffic congestion during peak hours may also contribute."

#### 4. 📸 Evidence Agent

**Responsibility:** Generate explainable proof

**Outputs:**
- AQI trend summary (last 24 hours)
- Cached satellite pollution overlay (NO₂/SO₂ plumes)
- Structured reasoning trace
- Confidence score (0-100%)

**Implementation:**
- Generates visual evidence from satellite data
- Creates time-series graphs
- Provides source attribution

#### 5. 💬 Chat Agent

**Responsibility:** Answer user questions conversationally

**Example Interactions:**

**User:** "Why is the air bad here right now?"

**Agent:** "The air quality index is currently 180 (Unhealthy) due to elevated PM2.5 levels. Based on the data:

- **Primary Cause:** Industrial emissions from the zone 2km northeast, carried by NW winds (12 km/h)
- **Secondary Factors:** Morning traffic congestion and low wind dispersion
- **Health Advisory:** Sensitive groups should avoid outdoor activities. Consider wearing N95 masks if going outside.

Would you like more details about specific pollutants or health recommendations?"

**Features:**
- Context-aware responses
- Follow-up question handling
- Health advisories
- Actionable recommendations

## 🎨 UI Architecture (CopilotKit)

### Why CopilotKit?

We use [CopilotKit](https://github.com/CopilotKit/CopilotKit) because it enables:

- ✅ AI-driven UI state updates
- ✅ Dynamic component rendering from agent responses
- ✅ Context-aware chat integrated with application state
- ✅ Seamless integration with React/Next.js

### UI Features

#### 🗺️ Location Selection
- Map-based selection (Google Maps)
- Auto-detect current location
- Search by address or landmark
- Pin-based location marking

#### 📊 Pollution Dashboard
- **AQI Metrics Display:**
  - PM2.5 (Particulate Matter 2.5µm)
  - PM10 (Particulate Matter 10µm)
  - NO₂ (Nitrogen Dioxide)
  - O₃ (Ozone)
  - CO (Carbon Monoxide)
- **Trend Indicators:**
  - ↑ Spike detected
  - ↓ Normal levels
  - → Stable
- **Color-coded AQI levels:**
  - 🟢 Good (0-50)
  - 🟡 Moderate (51-100)
  - 🟠 Unhealthy for Sensitive Groups (101-150)
  - 🔴 Unhealthy (151-200)
  - 🟣 Very Unhealthy (201-300)
  - ⚫ Hazardous (300+)

#### 🧠 Agent Explanation Panel
- Reasoning output from AI agent
- Source prediction with confidence scores
- Probabilistic cause analysis
- Real-time updates as data changes

#### 🛰️ Evidence Section
- Satellite image (cached for reliability)
- AQI historical graph (24-hour trend)
- Wind direction overlay
- Pollution source heatmap

#### 💬 Conversational Interface
- Natural language chat
- Context-aware answers
- Follow-up question support
- Voice input support (future)

## 🌐 External APIs & Data Sources

### 🌍 Air Quality Data

**World Air Quality Index (WAQI)**
- **Purpose:** Live AQI data for Hyderabad and global locations
- **Data Provided:**
  - PM2.5, PM10, NO₂, O₃, CO, SO₂
  - Station-level readings
  - Historical trends
- **API Endpoint:**
  ```
  https://api.waqi.info/feed/geo:{lat};{lon}/?token={API_KEY}
  ```
- **Rate Limits:** 1000 requests/day (free tier)

### 🌬️ Weather & Wind Data

**OpenWeather**
- **Purpose:** Meteorological context for pollution analysis
- **Data Provided:**
  - Wind direction and speed
  - Temperature and humidity
  - Atmospheric pressure
  - Visibility
- **API Endpoint:**
  ```
  https://api.openweathermap.org/data/2.5/weather?lat={lat}&lon={lon}&appid={API_KEY}
  ```
- **Rate Limits:** 60 calls/minute (free tier)

### 🛰️ Satellite Pollution Data

**Sentinel-5P (via Google Earth Engine)**
- **Purpose:** NO₂ / SO₂ plume visualization
- **Usage:**
  - Evidence generation
  - Cached for demo reliability
  - Visual pollution source identification
- **Note:** Requires Google Cloud Platform account with Earth Engine API enabled

### 🗺️ Maps & Geolocation

**Google Maps**
- **Purpose:** Location selection and visualization
- **Features:**
  - Interactive map interface
  - AQI pin overlays
  - Contextual understanding
  - Geocoding and reverse geocoding
- **APIs Used:**
  - Maps JavaScript API
  - Geocoding API
  - Places API

## 🛠️ Technology Stack

### Backend
- **Python 3.10+**
- **FastAPI** - Modern, fast web framework
- **Agno** - Agent orchestration framework
- **Google Gemini** - LLM for reasoning
- **Pydantic** - Data validation
- **httpx** - Async HTTP client
- **python-dotenv** - Environment variable management

### Frontend
- **React 18+**
- **Next.js 14+** - React framework with SSR
- **CopilotKit** - AI-powered UI framework
- **Google Maps JS SDK** - Map integration
- **Tailwind CSS** - Styling
- **TypeScript** - Type safety

### Infrastructure
- **Google Cloud Run** - Serverless deployment
- **Docker** - Containerization
- **GitHub Actions** - CI/CD (optional)

## 📦 Installation & Setup

### Prerequisites

- Python 3.10 or higher
- Node.js 18+ and npm/yarn
- Google Cloud Platform account (for Gemini API)
- API Keys:
  - WAQI API token
  - OpenWeather API key
  - Google Maps API key
  - Google Gemini API key

### Backend Setup

1. **Clone the repository:**
   ```bash
   git clone https://github.com/yourusername/PollutionAgent.git
   cd PollutionAgent
   ```

2. **Create virtual environment:**
   ```bash
   python -m venv venv
   source venv/bin/activate  # On Windows: venv\Scripts\activate
   ```

3. **Install dependencies:**
   ```bash
   cd backend
   pip install -r requirements.txt
   ```

4. **Configure environment variables:**
   ```bash
   cp .env.example .env
   ```
   
   Edit `.env` with your API keys:
   ```env
   WAQI_API_KEY=your_waqi_token
   OPENWEATHER_API_KEY=your_openweather_key
   GOOGLE_MAPS_API_KEY=your_google_maps_key
   GEMINI_API_KEY=your_gemini_key
   GOOGLE_CLOUD_PROJECT=your_gcp_project
   ```

5. **Run the backend:**
   ```bash
   uvicorn main:app --reload --port 8000
   ```

### Frontend Setup

1. **Navigate to frontend directory:**
   ```bash
   cd frontend
   ```

2. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

3. **Configure environment variables:**
   ```bash
   cp .env.example .env.local
   ```
   
   Edit `.env.local`:
   ```env
   NEXT_PUBLIC_API_URL=http://localhost:8000
   NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_google_maps_key
   NEXT_PUBLIC_COPILOTKIT_API_KEY=your_copilotkit_key
   ```

4. **Run the frontend:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

5. **Open your browser:**
   ```
   http://localhost:3000
   ```

## 🚀 Usage

### Basic Workflow

1. **Select Location:**
   - Click on the map or use the search bar
   - Current location is auto-detected if permissions granted

2. **View Pollution Data:**
   - Dashboard displays real-time AQI metrics
   - Color-coded indicators show pollution levels

3. **Get AI Explanation:**
   - Reasoning agent automatically analyzes the data
   - Explanation panel shows likely causes and confidence

4. **Explore Evidence:**
   - View satellite overlays
   - Check historical trends
   - Review wind patterns

5. **Ask Questions:**
   - Use the chat interface to ask natural language questions
   - Get contextual, evidence-backed answers

### Example Queries

- "Why is the air quality bad here?"
- "What's causing the pollution spike?"
- "Is it safe to exercise outdoors?"
- "What are the main pollution sources?"
- "How does wind affect pollution here?"

## 🌐 Deployment

### Google Cloud Run Deployment

1. **Build Docker image:**
   ```bash
   docker build -t pollutionagent-backend ./backend
   docker build -t pollutionagent-frontend ./frontend
   ```

2. **Push to Google Container Registry:**
   ```bash
   gcloud builds submit --tag gcr.io/PROJECT_ID/pollutionagent-backend
   gcloud builds submit --tag gcr.io/PROJECT_ID/pollutionagent-frontend
   ```

3. **Deploy to Cloud Run:**
   ```bash
   gcloud run deploy pollutionagent-backend \
     --image gcr.io/PROJECT_ID/pollutionagent-backend \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   
   gcloud run deploy pollutionagent-frontend \
     --image gcr.io/PROJECT_ID/pollutionagent-frontend \
     --platform managed \
     --region us-central1 \
     --allow-unauthenticated
   ```

4. **Set environment variables:**
   ```bash
   gcloud run services update pollutionagent-backend \
     --set-env-vars WAQI_API_KEY=xxx,OPENWEATHER_API_KEY=xxx
   ```

### Environment Variables for Production

Ensure all API keys and configuration are set in Cloud Run environment variables or Google Secret Manager.

## 🎬 Demo Flow

**Total demo time: ~90 seconds**

1. **Location Selection (10s)**
   - User selects a location on the map
   - System fetches coordinates

2. **Data Collection (15s)**
   - PollutionAgent fetches live AQI data
   - Weather data retrieved
   - Historical baseline loaded

3. **Analysis (20s)**
   - System detects abnormal pollution (if any)
   - Fusion agent normalizes and correlates data
   - Reasoning agent processes context

4. **Explanation (15s)**
   - Reasoning agent explains likely cause
   - Evidence panel displays supporting data
   - Confidence scores shown

5. **Interaction (30s)**
   - User asks a question via chat
   - Agent responds with contextual explanation
   - Follow-up questions handled

## 🔮 Future Enhancements

### Short-term (1-3 months)
- ✅ Real-time satellite streaming (live Sentinel-5P data)
- ✅ IoT sensor integration (hybrid data sources)
- ✅ Mobile app (React Native)
- ✅ Multi-language support

### Medium-term (3-6 months)
- ✅ Pollution forecasting (3–6 hours ahead)
- ✅ Automated alerts to authorities
- ✅ Historical pattern analysis
- ✅ Machine learning model for source prediction

### Long-term (6-12 months)
- ✅ City-scale rollout (multiple cities)
- ✅ Community reporting integration
- ✅ Policy impact analysis
- ✅ Carbon footprint tracking
- ✅ Integration with smart city platforms

## 🤝 Contributing

We welcome contributions! Please follow these steps:

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

### Development Guidelines

- Follow PEP 8 for Python code
- Use TypeScript for frontend code
- Write tests for new features
- Update documentation as needed
- Ensure all agents are properly documented

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- **Agno Framework** - For agent orchestration
- **CopilotKit** - For AI-powered UI components
- **WAQI** - For air quality data
- **OpenWeather** - For meteorological data
- **Google** - For Maps, Gemini, and Earth Engine APIs

## 📧 Contact

For questions, suggestions, or collaboration opportunities:

- **Project Lead:** [Your Name]
- **Email:** [your.email@example.com]
- **GitHub:** [@yourusername]

---

**PollutionAgent** - *Making air quality understandable, one location at a time.* 🌍✨

