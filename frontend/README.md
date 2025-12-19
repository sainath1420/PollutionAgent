# PollutionAgent Frontend

Next.js frontend with CopilotKit integration for AI-powered UI.

## Quick Start

1. **Install dependencies:**
   ```bash
   npm install
   # or
   yarn install
   ```

2. **Configure environment:**
   ```bash
   cp .env.example .env.local
   # Edit .env.local with your API keys
   ```

3. **Run development server:**
   ```bash
   npm run dev
   # or
   yarn dev
   ```

4. **Open browser:**
   ```
   http://localhost:3000
   ```

## Components

- **MapComponent**: Google Maps integration for location selection
- **PollutionDashboard**: Real-time AQI metrics display
- **ExplanationPanel**: AI reasoning and explanations
- **EvidenceSection**: Evidence and proof display
- **ChatInterface**: Conversational AI chat

## Environment Variables

- `NEXT_PUBLIC_API_URL`: Backend API URL (default: http://localhost:8000)
- `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY`: Google Maps API key
- `NEXT_PUBLIC_COPILOTKIT_API_KEY`: CopilotKit API key (optional)

