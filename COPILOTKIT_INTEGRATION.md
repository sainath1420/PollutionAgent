# CopilotKit + Agno Integration Guide

This document explains how PollutionAgent uses CopilotKit with Agno for a chat-driven, dynamically updating UI.

## Architecture Overview

```
User Chat Input
    ↓
CopilotKit Frontend (React/Next.js)
    ↓
AG-UI Protocol
    ↓
Agno Agent Backend (Python)
    ↓
Multi-Agent System (Data, Fusion, Reasoning, Evidence)
    ↓
Dynamic UI Components Rendered
```

## Why This Approach?

### Benefits

1. **Reduced UI Code**: ~70% less frontend code - CopilotKit handles rendering
2. **Chat-Driven UX**: Users describe what they want in natural language
3. **Dynamic Components**: UI adapts based on agent responses
4. **Better UX**: More conversational and intuitive
5. **Scalable**: Easy to add new visualizations without frontend changes

### Example User Flow

**Before (Traditional UI):**
1. User clicks map
2. Selects location
3. Clicks "Analyze" button
4. Views static dashboard

**After (CopilotKit):**
1. User types: "Show me pollution data for Hyderabad"
2. Agent analyzes and dynamically renders:
   - Map with location
   - Pollution dashboard
   - AI explanation
   - Evidence section

## Implementation Details

### Backend (Agno)

The backend uses Agno framework with AG-UI protocol:

```python
# backend/agno_agent.py
from agno.agent.agent import Agent
from agno.app.agui.app import AGUIApp
from agno.models.google import Gemini

# Create agent with tools
agent = Agent(
    name="PollutionAgent",
    model=Gemini(id="gemini-pro"),
    instructions="...",
    tools=[pollution_tools]
)

# Expose via AG-UI
agui_app = AGUIApp(
    agent=agent,
    name="PollutionAgent",
    app_id="pollutionagent"
)
```

### Frontend (CopilotKit)

The frontend uses CopilotKit to connect to Agno:

```tsx
// frontend/app/layout.tsx
<CopilotKit runtimeUrl="http://localhost:8000">
  <CopilotSidebar>
    {children}
  </CopilotSidebar>
</CopilotKit>
```

### Dynamic Components

Components register with CopilotKit to be rendered by the agent:

```tsx
// frontend/components/DynamicPollutionDashboard.tsx
useCopilotAction({
  name: "renderPollutionDashboard",
  description: "Render pollution dashboard",
  render: ({ data }) => {
    return <PollutionDashboard data={data} />
  }
})
```

## Agent Capabilities

The PollutionAgent can:

1. **Analyze Locations**: "Show me pollution data for [location]"
2. **Explain Causes**: "Why is the air bad here?"
3. **Compare Locations**: "Compare air quality in Hyderabad vs Delhi"
4. **Answer Questions**: "Is it safe to exercise outdoors?"
5. **Render Visualizations**: Automatically creates maps, charts, dashboards

## Tools Available to Agent

1. `analyze_location(lat, lon)` - Full analysis with reasoning
2. `get_pollution_data(lat, lon)` - Raw pollution metrics
3. `get_weather_data(lat, lon)` - Weather conditions

## Example Conversations

### Example 1: Location Analysis

**User:** "Show me pollution data for Hyderabad"

**Agent Response:**
- Calls `analyze_location(17.3850, 78.4867)`
- Renders `DynamicPollutionDashboard` with data
- Renders `DynamicMap` with location
- Provides explanation

### Example 2: Question Answering

**User:** "Why is the air quality bad here right now?"

**Agent Response:**
- Gets current location
- Analyzes pollution
- Explains primary causes
- Provides health advisory

### Example 3: Comparison

**User:** "Compare pollution in Mumbai and Delhi"

**Agent Response:**
- Analyzes both locations
- Renders comparison dashboard
- Highlights differences

## Setup Instructions

1. **Install Dependencies:**

```bash
# Backend
pip install agno ag-ui-protocol

# Frontend
npm install @copilotkit/react-core @copilotkit/react-ui
```

2. **Configure Environment:**

```env
# Backend .env
GEMINI_API_KEY=your_key
WAQI_API_KEY=your_key
OPENWEATHER_API_KEY=your_key

# Frontend .env.local
NEXT_PUBLIC_API_URL=http://localhost:8000
```

3. **Run Application:**

```bash
# Backend
cd backend
uvicorn main:app --reload

# Frontend
cd frontend
npm run dev
```

## Key Files

- `backend/agno_agent.py` - Agno agent definition
- `backend/main.py` - AG-UI app setup
- `frontend/app/layout.tsx` - CopilotKit provider
- `frontend/components/DynamicPollutionDashboard.tsx` - Dynamic dashboard
- `frontend/components/DynamicMap.tsx` - Dynamic map

## References

- [CopilotKit Documentation](https://docs.copilotkit.ai/)
- [Agno Framework](https://github.com/agno-ai/agno)
- [AG-UI Protocol](https://github.com/agno-ai/ag-ui)

