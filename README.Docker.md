# Docker Setup Guide

This guide explains how to build and run PollutionAtlas using Docker.

## Prerequisites

- Docker and Docker Compose installed
- Environment variables configured (see below)

## Environment Variables

Create a `.env` file in the root directory with the following variables:

```env
# API Keys
OPENWEATHER_API_KEY=your_openweather_api_key
OPENAI_API_KEY=your_openai_api_key
WAQI_API_KEY=your_waqi_api_key
GEMINI_API_KEY=your_gemini_api_key
GOOGLE_MAPS_API_KEY=your_google_maps_api_key
GOOGLE_CLOUD_PROJECT=your_google_cloud_project

# Optional
CORS_ORIGIN_LIST=http://localhost:5173,http://localhost:3000,http://localhost:80
```

## Quick Start

### Using Docker Compose (Recommended)

1. **Build and start all services:**
   ```bash
   docker-compose up -d
   ```

2. **View logs:**
   ```bash
   docker-compose logs -f
   ```

3. **Stop services:**
   ```bash
   docker-compose down
   ```

4. **Rebuild after code changes:**
   ```bash
   docker-compose up -d --build
   ```

The application will be available at:
- Frontend: http://localhost
- Backend API: http://localhost:8080
- API Docs: http://localhost:8080/docs

## Building Individual Services

### Backend Only

```bash
cd backend
docker build -t pollution-atlas-backend .
docker run -p 8080:8080 \
  -e OPENWEATHER_API_KEY=your_key \
  -e OPENAI_API_KEY=your_key \
  pollution-atlas-backend
```

### Frontend Only

```bash
cd frontend
docker build -t pollution-atlas-frontend .
docker run -p 80:80 \
  -e VITE_API_URL=http://localhost:8080/api \
  pollution-atlas-frontend
```

## Development Mode

For development with hot-reload, you can mount volumes:

```yaml
# In docker-compose.yml, uncomment volumes for backend:
volumes:
  - ./backend:/app
```

Then restart:
```bash
docker-compose up -d
```

## Production Deployment

1. **Build production images:**
   ```bash
   docker-compose -f docker-compose.yml build
   ```

2. **Tag and push to registry (optional):**
   ```bash
   docker tag pollution-atlas-backend your-registry/pollution-atlas-backend:latest
   docker tag pollution-atlas-frontend your-registry/pollution-atlas-frontend:latest
   docker push your-registry/pollution-atlas-backend:latest
   docker push your-registry/pollution-atlas-frontend:latest
   ```

3. **Deploy:**
   ```bash
   docker-compose up -d
   ```

## Troubleshooting

### Check container status:
```bash
docker-compose ps
```

### View logs:
```bash
docker-compose logs backend
docker-compose logs frontend
```

### Access container shell:
```bash
docker-compose exec backend bash
docker-compose exec frontend sh
```

### Rebuild from scratch:
```bash
docker-compose down -v
docker-compose build --no-cache
docker-compose up -d
```

## Health Checks

Both services include health checks:
- Backend: `http://localhost:8080/api/health`
- Frontend: `http://localhost/health`

Check health status:
```bash
docker-compose ps
```

## Network Configuration

The services communicate via Docker's internal network. The frontend is configured to connect to the backend at `http://localhost:8080/api` when running in Docker.

For production, update `VITE_API_URL` in `docker-compose.yml` to point to your backend URL.

