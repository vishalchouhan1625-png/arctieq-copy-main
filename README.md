# Arciteq AI Platform

**"Because AI has no skin in the game"**

Democratizing access to $15.2B in LIHTC (Low-Income Housing Tax Credit) funding through AI-powered, bias-free analysis tools.

## Overview

Arciteq is an AI-powered platform designed to eliminate bias and reduce costs in the LIHTC approval process. By leveraging artificial intelligence for analysis, we provide community developers with sophisticated tools previously only accessible through expensive consulting firms.

## Key Features

### 1. Equity Friction Score (EFS) Analysis
- Analyzes financial institutions for lending bias
- Evaluates community development commitment
- Provides bias-free evaluation using AI
- Generates comprehensive scoring across multiple metrics

### 2. Comparative Viability Engine (CVE)
- AI-powered project viability analysis
- Eliminates subjective bias in development assessment
- Provides data-driven insights for project success

### 3. Bias Detection
- Detects and reports bias in LIHTC processes
- Ensures fair and equitable evaluation
- AI-powered analysis with no human prejudice

### 4. HUD Data Integration
- Real-time access to HUD income limits
- Rent limits and comparable project data
- Automated data retrieval and analysis

## Project Structure

```
arctieq-copy/
├── backend/                    # Flask API backend
│   ├── app.py                 # Main application
│   ├── models.py              # Database models
│   ├── auth.py                # Authentication logic
│   ├── init_db.py             # Database initialization
│   ├── requirements.txt       # Python dependencies
│   ├── Dockerfile             # Backend Docker configuration
│   ├── .env.example           # Environment variables template
│   ├── tests/                 # Test files
│   │   ├── test_api.py
│   │   ├── test_api_full.py
│   │   ├── test_api_key_auth.py
│   │   ├── test_cycle7.py
│   │   ├── test_simple.py
│   │   └── test_token.py
│   └── instance/              # Instance-specific files (gitignored)
│       └── arciteq.db
│
├── frontend/                   # React + Vite frontend
│   ├── src/                   # Source code
│   │   ├── App.jsx           # Main application component
│   │   ├── main.jsx          # Entry point
│   │   ├── components/       # React components
│   │   ├── hooks/            # Custom React hooks
│   │   └── lib/              # Utility libraries
│   ├── public/               # Static assets
│   ├── package.json          # Node.js dependencies
│   ├── vite.config.js        # Vite configuration
│   ├── eslint.config.js      # ESLint configuration
│   ├── jsconfig.json         # JavaScript configuration
│   ├── components.json       # Shadcn UI configuration
│   ├── index.html            # HTML template
│   └── Dockerfile            # Frontend Docker configuration
│
├── docs/                       # Documentation
│   ├── QUICK_START.md
│   ├── DOCKER_DEPLOYMENT.md
│   ├── FEATURES_3_4_DOCUMENTATION.md
│   ├── FEATURES_5_6_DOCUMENTATION.md
│   ├── NEW_FEATURES_README.md
│   ├── PROGRESS_REPORT.md
│   ├── BACKLOG_VALIDATION.md
│   ├── WAITING_BACKLOG.md
│   └── arciteq_product_backlog.md
│
├── docker-compose.yml          # Multi-service Docker setup
├── .gitignore                 # Git ignore rules
├── .gitattributes             # Git attributes
└── README.md                  # This file

```

## Quick Start

### Prerequisites

- Docker and Docker Compose
- Python 3.11+ (for local development)
- Node.js 18+ (for local development)

### Using Docker (Recommended)

1. Clone the repository:
```bash
git clone <repository-url>
cd arctieq-copy
```

2. Create environment files:
```bash
# Backend
cp backend/.env.example backend/.env
# Edit backend/.env with your configuration
```

3. Start the application:
```bash
docker-compose up -d
```

4. Access the application:
- Frontend: http://localhost:5173
- Backend API: http://localhost:8000
- API Documentation: http://localhost:8000/docs

### Local Development

#### Backend Setup

```bash
cd backend

# Create virtual environment
python -m venv venv
source venv/bin/activate  # On Windows: venv\Scripts\activate

# Install dependencies
pip install -r requirements.txt

# Initialize database
python init_db.py

# Run the application
python app.py
```

#### Frontend Setup

```bash
cd frontend

# Install dependencies
npm install

# Start development server
npm run dev
```

## Technology Stack

### Backend
- **Framework**: Flask 3.0.0
- **Database**: SQLite (development) / PostgreSQL (production)
- **Authentication**: JWT tokens
- **API Documentation**: OpenAPI/Swagger
- **Testing**: pytest

### Frontend
- **Framework**: React 18.3
- **Build Tool**: Vite
- **UI Library**: Shadcn UI + Tailwind CSS
- **Icons**: Lucide React
- **HTTP Client**: Fetch API

### DevOps
- **Containerization**: Docker
- **Orchestration**: Docker Compose
- **CI/CD**: (To be configured)

## API Endpoints

### Authentication
- `POST /auth/register` - Register new user
- `POST /auth/login` - User login
- `POST /auth/refresh` - Refresh access token

### Analysis
- `POST /analyze/efs` - Equity Friction Score analysis
- `POST /analyze/cve` - Comparative Viability Engine analysis
- `POST /analyze/bias` - Bias detection analysis

### Statistics
- `GET /stats` - Platform statistics
- `GET /health` - Health check endpoint

For detailed API documentation, visit http://localhost:8000/docs when the backend is running.

## Testing

### Backend Tests
```bash
cd backend
pytest tests/
```

### Frontend Tests
```bash
cd frontend
npm test
```

## Configuration

### Environment Variables

Create a `.env` file in the backend directory with the following variables:

```env
# Flask Configuration
FLASK_APP=app.py
FLASK_ENV=development
SECRET_KEY=your-secret-key-here

# Database Configuration
DATABASE_URL=sqlite:///instance/arciteq.db

# JWT Configuration
JWT_SECRET_KEY=your-jwt-secret-key-here
JWT_ACCESS_TOKEN_EXPIRES=3600

# API Configuration
API_RATE_LIMIT=100
```

## Documentation

Detailed documentation is available in the `docs/` directory:

- **[Quick Start Guide](docs/QUICK_START.md)** - Get started quickly
- **[Docker Deployment](docs/DOCKER_DEPLOYMENT.md)** - Docker setup guide
- **[Features Documentation](docs/NEW_FEATURES_README.md)** - Complete feature guide
- **[Product Backlog](docs/arciteq_product_backlog.md)** - Development roadmap

## Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add some amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## License

This project is proprietary software. All rights reserved.

## Contact

For questions, issues, or support, please contact the development team.

---

**Mission Statement**: Democratizing access to $15.2B in LIHTC funding because AI has no skin in the game - eliminating bias and reducing costs for community developers nationwide.
