# Project Structure

```
PollutionAgent/
│
├── README.md                 # Main project documentation
├── QUICKSTART.md            # Quick start guide
├── LICENSE                  # MIT License
├── .gitignore              # Git ignore rules
│
├── backend/                 # FastAPI backend
│   ├── main.py             # FastAPI application entry point
│   ├── config.py           # Configuration management
│   ├── models.py           # Pydantic data models
│   ├── requirements.txt    # Python dependencies
│   ├── Dockerfile          # Docker configuration
│   ├── .env.example        # Environment variables template
│   ├── README.md           # Backend documentation
│   │
│   └── agents/            # Multi-agent system
│       ├── __init__.py
│       ├── data_agent.py   # Fetches pollution & weather data
│       ├── fusion_agent.py # Combines & normalizes data
│       ├── reasoning_agent.py  # LLM-powered reasoning
│       ├── evidence_agent.py   # Generates evidence
│       └── chat_agent.py       # Conversational interface
│
└── frontend/              # Next.js frontend
    ├── package.json       # Node.js dependencies
    ├── tsconfig.json      # TypeScript configuration
    ├── next.config.js     # Next.js configuration
    ├── tailwind.config.js # Tailwind CSS configuration
    ├── postcss.config.js  # PostCSS configuration
    ├── Dockerfile         # Docker configuration
    ├── .env.example       # Environment variables template
    ├── README.md          # Frontend documentation
    │
    ├── app/              # Next.js app directory
    │   ├── layout.tsx    # Root layout
    │   ├── page.tsx      # Main page component
    │   └── globals.css   # Global styles
    │
    ├── components/       # React components
    │   ├── MapComponent.tsx      # Google Maps integration
    │   ├── PollutionDashboard.tsx # AQI metrics display
    │   ├── ExplanationPanel.tsx   # AI reasoning display
    │   ├── EvidenceSection.tsx     # Evidence display
    │   └── ChatInterface.tsx      # Chat UI
    │
    └── types/            # TypeScript type definitions
        └── index.ts      # Shared types
```

## Key Files

### Backend

- **main.py**: FastAPI app with API endpoints
- **agents/**: Multi-agent system implementation
  - Data Agent: Fetches external API data
  - Fusion Agent: Normalizes and combines data
  - Reasoning Agent: Uses Gemini for explanations
  - Evidence Agent: Generates proof and evidence
  - Chat Agent: Handles conversations

### Frontend

- **app/page.tsx**: Main application page
- **components/**: Reusable React components
  - MapComponent: Location selection
  - PollutionDashboard: Real-time metrics
  - ExplanationPanel: AI explanations
  - EvidenceSection: Evidence display
  - ChatInterface: User interaction

## Data Flow

1. User selects location on map
2. Frontend sends location to `/api/analyze`
3. Backend orchestrates agents:
   - Data Agent fetches pollution & weather
   - Fusion Agent normalizes data
   - Reasoning Agent generates explanation
   - Evidence Agent creates proof
4. Response sent to frontend
5. UI updates with analysis
6. User can chat for more info

## API Endpoints

- `POST /api/analyze` - Full analysis
- `POST /api/chat` - Conversational chat
- `GET /api/pollution` - Raw pollution data
- `GET /api/weather` - Raw weather data

