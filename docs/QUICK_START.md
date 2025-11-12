# Arciteq Docker - Quick Start Guide

## Prerequisites
- Docker Desktop installed and running
- Ports 8000 and 3001 available

## Start the Application

```bash
# Build and start all services
docker compose up -d

# View logs
docker compose logs -f
```

## Access the Application

- **Frontend**: http://localhost:3001
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/

## Test the Deployment

```bash
# Test backend health
curl http://localhost:8000/

# Test API endpoints
curl http://localhost:8000/api/stats
curl http://localhost:8000/api/projects

# Check container status
docker compose ps

# View logs
docker compose logs backend
docker compose logs frontend
```

## Stop the Application

```bash
# Stop all services
docker compose down

# Stop and remove volumes
docker compose down -v
```

## Common Commands

```bash
# Rebuild after code changes
docker compose up --build

# View real-time logs
docker compose logs -f

# Restart a specific service
docker compose restart backend
docker compose restart frontend

# View resource usage
docker stats

# Execute commands in containers
docker compose exec backend python --version
docker compose exec frontend sh
```

## Services Overview

### Backend (Port 8000)
- **Technology**: Flask (Python)
- **Features**:
  - Equity Friction Score (EFS) Algorithm
  - Comparative Viability Engine (CVE)
  - Bias Detection System
  - LIHTC Project Analysis

### Frontend (Port 3001)
- **Technology**: React 19 + Vite + Nginx
- **Features**: Interactive UI for Arciteq platform

## API Endpoints

- `GET /` - API home
- `GET /api/projects` - Get sample projects
- `POST /api/analyze` - Analyze single project
- `POST /api/compare` - Compare projects
- `GET /api/detect-bias` - Detect bias
- `GET /api/stats` - Platform statistics

## Troubleshooting

### Containers won't start
```bash
docker compose down
docker compose up --build
```

### Port conflicts
Edit `docker-compose.yml` and change the port mapping:
```yaml
ports:
  - "8001:8000"  # Change 8000 to 8001
```

### View detailed logs
```bash
docker compose logs --tail=100 backend
docker compose logs --tail=100 frontend
```

### Clean everything
```bash
docker compose down -v
docker system prune -a
docker compose up --build
```

## Production Deployment

See [DOCKER_DEPLOYMENT.md](DOCKER_DEPLOYMENT.md) for detailed production deployment instructions.

## Architecture

```
┌─────────────────┐
│   Frontend      │  React + Vite (Port 3001)
│   (Nginx)       │
└────────┬────────┘
         │
         │ API Calls
         │
┌────────▼────────┐
│   Backend       │  Flask API (Port 8000)
│   (Python)      │
└─────────────────┘
```

## Health Checks

Both services include automatic health checks:
- Backend: Checks Flask app responds
- Frontend: Checks Nginx serves content

View health status:
```bash
docker compose ps
```

## Environment Variables

Backend (defined in docker-compose.yml):
- `FLASK_ENV=production`
- `FLASK_DEBUG=False`
- `PORT=8000`
- `CORS_ORIGINS=http://localhost:3001,http://localhost:80,http://frontend:80`

Frontend:
- `VITE_API_URL=http://localhost:8000`

## Support

For issues:
1. Check logs: `docker compose logs -f`
2. Verify containers: `docker compose ps`
3. Review API: http://localhost:8000/

---

**Arciteq** - AI-Powered Bias Elimination for Affordable Housing Finance
