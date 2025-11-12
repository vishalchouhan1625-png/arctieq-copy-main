# Arciteq Docker Deployment Guide

This guide explains how to deploy the Arciteq platform (Backend + Frontend) using Docker.

## Project Structure

```
arctieq-copy/
├── backend/               # Flask Python API
│   ├── app.py            # Main application
│   ├── requirements.txt  # Python dependencies
│   ├── Dockerfile        # Backend Docker configuration
│   └── .dockerignore
├── frontend/             # React + Vite application
│   ├── src/
│   ├── package.json
│   ├── Dockerfile        # Frontend Docker configuration
│   └── .dockerignore
├── frontend 2/           # Alternative frontend (incomplete - not dockerized)
└── docker-compose.yml    # Multi-container orchestration
```

## Services

### Backend
- **Framework**: Flask (Python)
- **Port**: 8000
- **Features**:
  - Equity Friction Score (EFS) Algorithm
  - Comparative Viability Engine (CVE)
  - Bias Detection System
  - LIHTC Project Analysis

### Frontend
- **Framework**: React 19 + Vite
- **Port**: 3000 (mapped to internal port 80)
- **Web Server**: Nginx (production)
- **Features**: UI for Arciteq platform

## Prerequisites

- Docker Engine 20.10+
- Docker Compose 2.0+
- At least 2GB RAM available
- Ports 3000 and 8000 available

## Quick Start

### 1. Build and Start All Services

```bash
docker-compose up --build
```

This will:
- Build the backend Docker image
- Build the frontend Docker image
- Start both services
- Create a shared network for inter-service communication

### 2. Access the Application

- **Frontend**: http://localhost:3000
- **Backend API**: http://localhost:8000
- **API Documentation**: http://localhost:8000/

### 3. Stop Services

```bash
docker-compose down
```

## Detailed Commands

### Build Only (without starting)
```bash
docker-compose build
```

### Start in Detached Mode (background)
```bash
docker-compose up -d
```

### View Logs
```bash
# All services
docker-compose logs -f

# Backend only
docker-compose logs -f backend

# Frontend only
docker-compose logs -f frontend
```

### Restart Services
```bash
docker-compose restart
```

### Stop and Remove Containers, Networks
```bash
docker-compose down
```

### Stop and Remove Everything (including volumes)
```bash
docker-compose down -v
```

## Individual Service Management

### Backend Only
```bash
# Build
docker build -t arciteq-backend ./backend

# Run
docker run -p 8000:8000 arciteq-backend
```

### Frontend Only
```bash
# Build
docker build -t arciteq-frontend ./frontend

# Run
docker run -p 3000:80 arciteq-frontend
```

## Environment Configuration

### Backend Environment Variables
Edit `backend/.env` or set in `docker-compose.yml`:

```env
FLASK_ENV=production
FLASK_DEBUG=False
HOST=0.0.0.0
PORT=8000
CORS_ORIGINS=http://localhost:3000,http://localhost:80
```

### Frontend Environment Variables
Set in `docker-compose.yml`:

```env
VITE_API_URL=http://localhost:8000
```

## Health Checks

Both services include health checks:

### Backend Health Check
```bash
curl http://localhost:8000/
```

### Frontend Health Check
```bash
curl http://localhost:3000/
```

### View Health Status
```bash
docker-compose ps
```

## API Endpoints

### Backend API Routes

- `GET /` - API home and documentation
- `GET /api/projects` - Get sample projects
- `POST /api/analyze` - Analyze single project (EFS)
- `POST /api/compare` - Compare projects (CVE)
- `GET /api/detect-bias` - Detect allocation bias
- `GET /api/stats` - Platform statistics

### Example API Request
```bash
# Get platform stats
curl http://localhost:8000/api/stats

# Get sample projects
curl http://localhost:8000/api/projects
```

## Troubleshooting

### Port Already in Use
If ports 3000 or 8000 are already in use:

1. Stop conflicting services
2. Or change ports in `docker-compose.yml`:
```yaml
services:
  backend:
    ports:
      - "8080:8000"  # Change 8000 to 8080
  frontend:
    ports:
      - "3001:80"    # Change 3000 to 3001
```

### Container Won't Start
Check logs:
```bash
docker-compose logs backend
docker-compose logs frontend
```

### Network Issues
Reset Docker network:
```bash
docker-compose down
docker network prune
docker-compose up
```

### Clear Everything and Rebuild
```bash
docker-compose down -v
docker system prune -a
docker-compose up --build
```

## Production Deployment

### Security Considerations

1. **Change default secrets** in `backend/.env`:
   ```env
   SECRET_KEY=your-production-secret-key
   ```

2. **Use environment-specific configurations**:
   ```bash
   docker-compose -f docker-compose.prod.yml up -d
   ```

3. **Enable HTTPS** using a reverse proxy (nginx/traefik)

4. **Limit CORS origins** to your production domain

### Performance Optimization

1. **Use multi-stage builds** (already implemented)
2. **Enable caching** for npm/pip packages
3. **Use production-grade WSGI server** for Flask (gunicorn/uwsgi)

## Monitoring

### View Resource Usage
```bash
docker stats
```

### View Container Details
```bash
docker-compose ps
docker inspect arciteq-backend
docker inspect arciteq-frontend
```

## Development Workflow

### Hot Reload Development Mode

For development with hot reload, use volume mounts:

```yaml
# Add to docker-compose.yml under backend service
volumes:
  - ./backend:/app
  - /app/__pycache__
```

Then:
```bash
docker-compose up
```

Changes to code will be reflected immediately.

## Notes

- **Frontend 2**: The `frontend 2` folder appears to be incomplete (missing package.json) and is not included in the Docker setup
- **Database**: No database is currently configured. SQLite is referenced in `.env.example` for future use
- **Networking**: Services communicate via the `arciteq-network` bridge network

## Support

For issues or questions:
- Check logs: `docker-compose logs -f`
- Verify health: `docker-compose ps`
- Review API docs: http://localhost:8000/

## License

Arciteq Platform - AI-Powered Bias Elimination for Affordable Housing Finance
