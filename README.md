# 🌍 PollutionAtlas

**Breathe easier, travel smarter**

**An AI-powered environmental investigator for healthier daily commuting**

---

## 📌 Table of Contents

* [Project Overview](#-project-overview)
* [Problem Statement](#-problem-statement)
* [Solution Summary](#-solution-summary)
* [System Architecture](#-system-architecture)
* [AI Agent Architecture](#-ai-agent-architecture)
* [UI Architecture](#-ui-architecture)
* [External APIs & Data Sources](#-external-apis--data-sources)
* [Technology Stack](#-technology-stack)
* [Installation & Setup](#-installation--setup)
* [Usage](#-usage)
* [Deployment](#-deployment)
* [Demo Flow](#-demo-flow)
* [Future Enhancements](#-future-enhancements)
* [Contributing](#-contributing)
* [License](#-license)
* [Contact](#-contact)

---

## 🎯 Project Overview

**PollutionAtlas** is an agentic AI system designed to help people make **health-aware daily commuting decisions** by understanding air pollution across different travel routes.

Unlike traditional air quality dashboards or navigation apps that only show AQI values or optimize for speed, PollutionAtlas acts as an **environmental investigator for daily movement** that:

🔍 Analyzes pollution exposure across multiple routes  
💡 Explains *why* a route becomes unhealthy  
📊 Provides actionable route recommendations  
💬 Communicates decisions in plain, conversational language  

PollutionAtlas focuses on **how air pollution impacts everyday travel**, not just static locations.

---

## ❗ Problem Statement

Daily commuters—especially people new to a city—face invisible environmental risks:

* Every destination has **2–3 possible routes**
* Navigation apps optimize only for **time or distance**
* Pollution exposure varies significantly across routes
* Sudden changes like traffic, rain, or construction worsen air quality

Existing platforms fail to:

❌ Consider air quality while routing  
❌ Explain *why* a route suddenly becomes unhealthy  
❌ React to environmental changes in real time  
❌ Help users make health-aware travel decisions  

As a result, people unknowingly inhale **higher pollution every day**, even when cleaner routes exist.

---

## ✅ Solution Summary

PollutionAtlas acts as a **smart environmental travel companion**.

It:

* Takes a **start location and destination**
* Evaluates **multiple route options**
* Collects pollution, weather, and contextual data along each route
* Recommends the **healthiest route**, not just the fastest
* Continuously monitors conditions during travel
* Explains and suggests alternatives when a route degrades

This system behaves like an **environmental investigator**, not a dashboard.

---

## 🏗️ System Architecture

```
┌─────────────────────────────────────────┐
│     Frontend (CopilotKit UI)            │
│     - React / Next.js                   │
│     - Google Maps Route Visualization   │
│     - AI Chat Interface                 │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│     FastAPI Backend                     │
│     - Route & Context APIs              │
│     - Agent Orchestration               │
└─────────────────┬───────────────────────┘
                  │
                  ▼
┌─────────────────────────────────────────┐
│     Agno Multi-Agent System             │
│     ├── Route Data Agent                │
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
│     - Google Maps (Routing)             │
│     - OpenWeather Air Pollution API    │
└─────────────────────────────────────────┘
```

---

## 🤖 AI Agent Architecture (Agno Framework)

PollutionAtlas uses a **multi-agent, role-based architecture**, where each agent has one clear responsibility.

### 📊 Route Data Agent

* Fetches pollution and weather data along route segments
* Inputs: Start, destination, route geometry
* Outputs: Route-level AQI + weather context

### 🔄 Fusion Agent

* Combines pollution, weather, and route context
* Normalizes values across routes
* Detects route degradation and anomalies

### 🧠 Reasoning Agent (Google Gemini)

* Explains *why* a route is better or worse
* Correlates pollution with traffic, wind, construction, and time of day
* Produces probabilistic, human-readable reasoning

**Example Output:**

> "Although Route A is faster, it passes through a congested industrial corridor. Due to low wind speed and morning traffic, pollution exposure is higher. Route B is recommended for better air quality."

### 📸 Evidence Agent

* Generates explainable proof
* Outputs trends, comparisons, satellite overlays, confidence scores

### 💬 Chat Agent

* Conversational interface for users
* Answers *why*, *what changed*, and *what should I do*
* Provides health advisories and recommendations

---

## 🎨 UI Architecture (CopilotKit)

CopilotKit enables:

* Context-aware AI explanations
* Dynamic UI updates from agent reasoning
* Seamless chat inside the navigation flow

### UI Features

* 🗺️ Route selection & visualization
* 📊 **Pollution Dashboard** with comprehensive metrics:
  * **AQI Metrics Display:**
    * PM2.5 (Particulate Matter 2.5µm)
    * PM10 (Particulate Matter 10µm)
    * NO₂ (Nitrogen Dioxide)
    * O₃ (Ozone)
    * CO (Carbon Monoxide)
    * SO₂ (Sulfur Dioxide)
  * **Trend Indicators:**
    * ↑ Spike detected
    * ↓ Normal levels
    * → Stable
  * **Color-coded AQI levels:**
    * 🟢 Good (0-50)
    * 🟡 Moderate (51-100)
    * 🟠 Unhealthy for Sensitive Groups (101-150)
    * 🔴 Unhealthy (151-200)
    * 🟣 Very Unhealthy (201-300)
    * ⚫ Hazardous (300+)
* 🚦 Pollution-aware route health dashboard
* 🧠 Plain-language explanation panel
* 💬 Conversational Q&A

---

## 🌐 External APIs & Data Sources

### Ground-Based Data
* **WAQI (World Air Quality Index)** – Primary air quality data source
  * PM2.5, PM10, NO₂, O₃, CO, SO₂
  * Real-time data from monitoring stations
  * Rate Limit: 1000 requests/day (free tier)

### Weather Data
* **OpenWeather** – Weather & wind context
  * Temperature, humidity, wind speed/direction
  * Atmospheric pressure, visibility
  * Rate Limit: 60 calls/minute (free tier)

### Satellite-Derived Data
* **OpenWeather Air Pollution API** – Satellite-enhanced pollution data
  * Uses satellite observations + ground sensors
  * Provides PM2.5, PM10, NO₂, O₃, CO, SO₂
  * 4-day forecast available

### Routing & Maps
* **Google Maps Directions API** – Route options and geometry
  * Multiple route alternatives
  * Distance and duration calculations
  * Polyline encoding for visualization

---

## 🛠️ Technology Stack

### Backend

* Python 3.10+
* FastAPI
* Agno (Agent Orchestration)
* Google Gemini (LLM)
* Pydantic, httpx

### Frontend

* React 18+
* Next.js 14+
* CopilotKit
* Google Maps JS SDK
* Tailwind CSS
* TypeScript

### Infrastructure

* Google Cloud Run
* Docker
* GitHub Actions (optional)

---

## 📦 Installation & Setup

### Prerequisites

* Python 3.10+
* Node.js 18+
* npm or yarn
* Google Cloud account

### Required API Keys

* WAQI
* OpenWeather
* Google Maps (with Directions API enabled)
* Google Gemini

---

### 🔧 Backend Setup

```bash
git clone https://github.com/sainath1420/PollutionAtlas.git
cd PollutionAtlas
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate
cd backend
pip install -r requirements.txt
```

Create `backend/.env`:

```env
WAQI_API_KEY=your_key
OPENWEATHER_API_KEY=your_key
GOOGLE_MAPS_API_KEY=your_key
GEMINI_API_KEY=your_key
GOOGLE_CLOUD_PROJECT=your_project
ENVIRONMENT=development
BACKEND_URL=http://localhost:8000
```

Run backend:

```bash
uvicorn main:app --reload --port 8000
```

---

### 🎨 Frontend Setup

```bash
cd depricated_frontend
npm install
```

Create `frontend/.env.local`:

```env
NEXT_PUBLIC_API_URL=http://localhost:8000
NEXT_PUBLIC_GOOGLE_MAPS_API_KEY=your_key
NEXT_PUBLIC_COPILOTKIT_API_KEY=your_key
```

Run frontend:

```bash
npm run dev
```

Open:
👉 [http://localhost:3000](http://localhost:3000)

---

## 🚀 Usage

1. Enter **start location and destination**
2. System evaluates multiple routes
3. PollutionAtlas recommends the healthiest route
4. Environmental changes are detected in real time
5. Agent explains *why* a route degrades
6. Cleaner alternatives are suggested
7. Users ask follow-up questions conversationally

### Example Queries

* "Find me the healthiest route from my location to Hyderabad Airport"
* "Compare pollution exposure for routes to my office"
* "Why is Route A showing high pollution?"
* "What's the best time to travel to avoid pollution?"
* "Alert me if my current route becomes unhealthy"

---

## 🌐 Deployment (Google Cloud Run)

```bash
docker build -t pollutionagent-backend ./backend
docker build -t pollutionagent-depricated_frontend ./depricated_frontend
```

```bash
gcloud builds submit --tag gcr.io/PROJECT_ID/pollutionagent-backend
gcloud builds submit --tag gcr.io/PROJECT_ID/pollutionagent-depricated_frontend
```

Deploy services:

```bash
gcloud run deploy pollutionagent-backend --image gcr.io/PROJECT_ID/pollutionagent-backend
gcloud run deploy pollutionagent-depricated_frontend --image gcr.io/PROJECT_ID/pollutionagent-depricated_frontend
```

---

## 🎬 Demo Flow (Hackathon-Ready)

1. **User enters start & destination** (10s)
2. **System suggests pollution-aware route** (15s)
3. **Environmental condition changes** (20s)
4. **Agent explains the cause** (15s)
5. **Evidence is shown** (10s)
6. **User asks follow-up questions** (20s)

**Total demo time: ~90 seconds**

---

## 🔮 Future Enhancements

### Short-Term

* Live satellite updates
* Mobile app
* Multi-language support

### Medium-Term

* Pollution forecasting
* Automated alerts
* Historical pattern analysis

### Long-Term

* City-scale rollout
* Smart city integrations
* Policy & planning insights

---

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch
3. Commit changes
4. Open a Pull Request

---

## 📄 License

MIT License - see [LICENSE](LICENSE) file for details.

---

## 📧 Contact

**Project:** PollutionAtlas  
**Email:** pollutionatlas.team@gmail.com  
**GitHub:** [https://github.com/sainath1420/PollutionAtlas](https://github.com/sainath1420/PollutionAtlas)

---

### 🏁 One-Line Summary

> **PollutionAtlas helps people choose healthier routes by understanding and explaining air pollution during daily travel. Breathe easier, travel smarter.**

---
