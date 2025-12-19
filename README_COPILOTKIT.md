# CopilotKit Integration - Quick Reference

## Why CopilotKit + Agno?

✅ **70% Less UI Code** - Dynamic rendering based on agent responses  
✅ **Chat-Driven UX** - Users describe what they want in natural language  
✅ **Better User Experience** - More intuitive and conversational  
✅ **Easier to Extend** - Add new visualizations without frontend changes  

## Architecture

```
User Chat → CopilotKit → AG-UI Protocol → Agno Agent → Dynamic UI
```

## Setup

### 1. Install Dependencies

```bash
# Backend
pip install agno ag-ui-protocol

# Frontend  
npm install @copilotkit/react-core @copilotkit/react-ui
```

### 2. Configure

Backend automatically exposes AG-UI endpoints when Agno is installed.

Frontend connects via:
```tsx
<CopilotKit runtimeUrl="http://localhost:8000">
  <CopilotSidebar>{children}</CopilotSidebar>
</CopilotKit>
```

### 3. Usage

Users can now chat:
- "Show me pollution data for Hyderabad"
- "Analyze air quality at my location"
- "Why is the air bad here?"
- "Compare pollution in two cities"

The agent will dynamically render:
- Maps
- Pollution dashboards
- Charts
- Explanations

## Key Files

- `backend/agno_agent.py` - Agno agent with tools
- `frontend/app/layout.tsx` - CopilotKit provider
- `frontend/components/DynamicPollutionDashboard.tsx` - Dynamic component
- `frontend/components/DynamicMap.tsx` - Dynamic map

## Fallback Mode

If Agno is not installed, the system falls back to standard REST API endpoints at `/api/*`.

See [COPILOTKIT_INTEGRATION.md](COPILOTKIT_INTEGRATION.md) for detailed documentation.

