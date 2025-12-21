# Session Management Guide

## Overview

The `/api/travel` endpoint uses Agno's built-in session management to maintain conversation context across multiple requests.

## How It Works

### First Request (New Session)

**Client Request:**
```json
{
  "query": "What is AQI?",
  "user_lat": 17.3850,
  "user_lon": 78.4867
  // No session_id - this creates a new session
}
```

**Server Response:**
```json
{
  "type": "chat",
  "response": "AQI stands for Air Quality Index...",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Important:** The client MUST store the `session_id` from the response (e.g., in localStorage, sessionStorage, or application state).

### Subsequent Requests (Continue Session)

**Client Request:**
```json
{
  "query": "Tell me more about PM2.5",
  "user_lat": 17.3850,
  "user_lon": 78.4867,
  "session_id": "550e8400-e29b-41d4-a716-446655440000"  // Include stored session_id
}
```

**Server Response:**
```json
{
  "type": "chat",
  "response": "PM2.5 refers to particulate matter...",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"  // Same session_id
}
```

### Mixed Conversations (Route Planning + Chat)

**Key Feature:** You can seamlessly switch between route planning (JSON) and chat (text) in the same session!

**Example Flow:**

1. **Request 1 - Route Planning:**
```json
{
  "query": "Find routes from HSR Layout to Airport",
  "session_id": null  // New session
}
```

**Response 1 - JSON:**
```json
{
  "success": true,
  "routes": [...],
  "aqi": {...},
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

2. **Request 2 - Chat about previous routes:**
```json
{
  "query": "Which route has the best air quality?",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"  // Same session!
}
```

**Response 2 - Text:**
```json
{
  "type": "chat",
  "response": "Based on the routes I found earlier, Route A has the best air quality with an AQI of 45...",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

3. **Request 3 - More chat:**
```json
{
  "query": "Tell me more about route B",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"  // Still same session
}
```

**Response 3 - Text:**
```json
{
  "type": "chat",
  "response": "Route B goes through the industrial area, which explains its higher AQI of 78...",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**The agent remembers the previous route planning results and can reference them in chat responses!**

## Client Implementation Example

### JavaScript/TypeScript

```javascript
// Store session_id in localStorage
let sessionId = localStorage.getItem('travel_agent_session_id');

async function sendMessage(query, userLat, userLon) {
  const response = await fetch('/api/travel', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      query: query,
      user_lat: userLat,
      user_lon: userLon,
      session_id: sessionId  // Include if we have one
    })
  });
  
  const data = await response.json();
  
  // Store the session_id for next time
  if (data.session_id) {
    sessionId = data.session_id;
    localStorage.setItem('travel_agent_session_id', sessionId);
  }
  
  return data;
}
```

### React Example

```tsx
import { useState, useEffect } from 'react';

function TravelChat() {
  const [sessionId, setSessionId] = useState<string | null>(
    localStorage.getItem('travel_agent_session_id')
  );
  
  const sendMessage = async (query: string) => {
    const response = await fetch('/api/travel', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        query,
        session_id: sessionId || undefined
      })
    });
    
    const data = await response.json();
    
    // Store session_id for future requests
    if (data.session_id) {
      setSessionId(data.session_id);
      localStorage.setItem('travel_agent_session_id', data.session_id);
    }
    
    return data;
  };
  
  return (
    // Your chat UI here
  );
}
```

## Response Formats

### Route Planning Response

When the query is a route planning request, the response includes the route data plus `session_id`:

```json
{
  "success": true,
  "timestamp": "2024-01-15T10:30:00Z",
  "routes": [...],
  "aqi": {...},
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Important:** Even though this is a JSON response, you can continue chatting in the same session! Just use the same `session_id` in your next request.

### Chat Response

When the query is a conversational question, the response includes:

```json
{
  "type": "chat",
  "response": "The answer to your question...",
  "session_id": "550e8400-e29b-41d4-a716-446655440000"
}
```

**Important:** The agent remembers previous route planning results and can reference them in chat responses. You can ask about routes that were returned in previous JSON responses!

## Important Notes

1. **Always store the session_id**: The client is responsible for storing and sending the `session_id` in subsequent requests.

2. **Session persistence**: Sessions are stored in the database (PostgreSQL/Supabase or SQLite) and persist across server restarts.

3. **Session expiration**: Sessions may expire after a period of inactivity (configurable in Agno).

4. **New session on missing session_id**: If you don't include a `session_id` or provide an invalid one, a new session will be created.

5. **Same session_id returned**: The response always includes the same `session_id` you sent (or the newly generated one).

## Best Practices

- Store `session_id` in localStorage for persistence across browser sessions
- Store `session_id` in sessionStorage for per-tab sessions
- Clear stored `session_id` when user logs out or starts a new conversation
- Handle cases where the session might have expired (server will create a new one)

