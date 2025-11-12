# HUD & Census Bureau API Integration Documentation

**Version**: 1.0.0
**Date**: November 11, 2025
**Author**: Arciteq Team
**Sessions**: 5 & 6

---

## Table of Contents

1. [Overview](#overview)
2. [Architecture](#architecture)
3. [HUD API Integration](#hud-api-integration)
4. [Census Bureau API Integration](#census-bureau-api-integration)
5. [Frontend Integration](#frontend-integration)
6. [Configuration](#configuration)
7. [Testing](#testing)
8. [Error Handling](#error-handling)
9. [Caching Strategy](#caching-strategy)
10. [Deployment](#deployment)

---

## Overview

The Arciteq platform integrates with two external government APIs to provide real-time data for LIHTC (Low-Income Housing Tax Credit) analysis:

- **HUD (Department of Housing and Urban Development) API**: Provides income limits, fair market rents, and LIHTC project data
- **Census Bureau API**: Provides demographic data including poverty statistics and median income

### Key Features

✅ **Intelligent Caching**: 1-hour TTL in-memory cache to reduce API calls
✅ **Mock Data Fallback**: Graceful degradation when API keys not configured
✅ **Error Handling**: Comprehensive error handling with user-friendly messages
✅ **State Management**: Loading states and data source indicators
✅ **Real-time Updates**: Auto-refresh on parameter changes
✅ **Health Monitoring**: Health check endpoints for both services

---

## Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                    Frontend (React)                          │
│  ┌──────────────────────────────────────────────────────┐   │
│  │  HUDDataIntegrationEnhanced.jsx                      │   │
│  │  - Metro area selection                              │   │
│  │  - Loading states (Loader2)                          │   │
│  │  - Error handling (AlertCircle)                      │   │
│  │  - Data source indicators                            │   │
│  └──────────────────────────────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTP POST
┌─────────────────────────────────────────────────────────────┐
│                    Backend (Flask)                           │
│  ┌────────────────────┐    ┌────────────────────────────┐   │
│  │  HUD Routes        │    │  Census Routes             │   │
│  │  /api/hud/*        │    │  /api/census/*             │   │
│  └────────────────────┘    └────────────────────────────┘   │
│           ↓                          ↓                       │
│  ┌────────────────────┐    ┌────────────────────────────┐   │
│  │  HUDService        │    │  CensusService             │   │
│  │  - Caching         │    │  - Caching                 │   │
│  │  - Mock fallback   │    │  - Mock fallback           │   │
│  │  - API calls       │    │  - API calls               │   │
│  │  - Data transform  │    │  - FIPS conversion         │   │
│  └────────────────────┘    └────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
                            ↓ HTTPS
┌─────────────────────────────────────────────────────────────┐
│               External Government APIs                       │
│  ┌────────────────────┐    ┌────────────────────────────┐   │
│  │  HUD API           │    │  Census Bureau API         │   │
│  │  huduser.gov       │    │  census.gov                │   │
│  └────────────────────┘    └────────────────────────────┘   │
└─────────────────────────────────────────────────────────────┘
```

---

## HUD API Integration

### Backend Service

**File**: `backend/app/services/hud_service.py` (365 lines)

#### Class: `HUDService`

```python
class HUDService:
    def __init__(self):
        self.api_key = os.getenv('HUD_API_KEY')
        self.base_url = os.getenv('HUD_API_BASE_URL',
                                  'https://www.huduser.gov/hudapi/public')
        self.cache = {}
        self.cache_ttl = 3600  # 1 hour
        self.timeout = 30
```

#### Methods

##### 1. `get_income_limits(state: str, county: str, year: int = None) -> Dict`

Get HUD income limits by state, county, and year.

**Parameters**:
- `state` (str): State abbreviation (e.g., "CA") or FIPS code
- `county` (str): County name (e.g., "Los Angeles")
- `year` (int, optional): Year (defaults to current year)

**Returns**:
```json
{
  "state": "CA",
  "county": "Los Angeles",
  "year": 2024,
  "median_income": 75000,
  "limits": {
    "1_person": {
      "extremely_low": 22050,
      "very_low": 36750,
      "low": 58800
    },
    "2_person": { ... },
    ...
  },
  "source": "mock_data"
}
```

##### 2. `get_fair_market_rents(zip_code: str, year: int = None) -> Dict`

Get HUD Fair Market Rents by ZIP code and year.

**Parameters**:
- `zip_code` (str): 5-digit ZIP code (e.g., "90001")
- `year` (int, optional): Year (defaults to current year)

**Returns**:
```json
{
  "zip_code": "90001",
  "year": 2024,
  "metro_area": "Los Angeles-Long Beach-Anaheim, CA",
  "fmr": {
    "0_bedroom": 1200,
    "1_bedroom": 1400,
    "2_bedroom": 1750,
    "3_bedroom": 2300,
    "4_bedroom": 2800
  },
  "source": "mock_data"
}
```

##### 3. `get_lihtc_projects(state: str, county: str = None) -> List[Dict]`

Get LIHTC projects by state and optional county.

**Parameters**:
- `state` (str): State abbreviation or FIPS code
- `county` (str, optional): County name

**Returns**:
```json
[
  {
    "project_name": "Sample LIHTC Project",
    "address": "123 Main St",
    "city": "Los Angeles",
    "state": "CA",
    "zip_code": "90001",
    "units": 50,
    "low_income_units": 40,
    "year_placed_in_service": 2020,
    "source": "mock_data"
  }
]
```

### Backend Routes

**File**: `backend/app/routes/hud_routes.py` (131 lines)

#### Endpoints

##### 1. `POST /api/hud/income-limits`

Get income limits for a location.

**Request Body**:
```json
{
  "state": "CA",
  "county": "Los Angeles",
  "year": 2024
}
```

**Response**: Same as `get_income_limits()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/hud/income-limits \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"Los Angeles","year":2024}'
```

##### 2. `POST /api/hud/fair-market-rents`

Get fair market rents for a ZIP code.

**Request Body**:
```json
{
  "zip_code": "90001",
  "year": 2024
}
```

**Response**: Same as `get_fair_market_rents()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/hud/fair-market-rents \
  -H "Content-Type: application/json" \
  -d '{"zip_code":"90001","year":2024}'
```

##### 3. `POST /api/hud/lihtc-projects`

Get LIHTC projects for a location.

**Request Body**:
```json
{
  "state": "CA",
  "county": "Los Angeles"
}
```

**Response**: Same as `get_lihtc_projects()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/hud/lihtc-projects \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"Los Angeles"}'
```

##### 4. `GET /api/hud/health`

Health check for HUD API integration.

**Response**:
```json
{
  "service": "HUD API",
  "status": "operational",
  "api_key_configured": false,
  "base_url": "https://www.huduser.gov/hudapi/public",
  "cache_size": 0
}
```

**Status Codes**:
- `200 OK`: Always returns 200

**Example**:
```bash
curl http://localhost:8000/api/hud/health
```

---

## Census Bureau API Integration

### Backend Service

**File**: `backend/app/services/census_service.py` (338 lines)

#### Class: `CensusService`

```python
class CensusService:
    def __init__(self):
        self.api_key = os.getenv('CENSUS_API_KEY')
        self.base_url = os.getenv('CENSUS_API_BASE_URL',
                                  'https://api.census.gov/data')
        self.cache = {}
        self.cache_ttl = 3600  # 1 hour
        self.timeout = 30
```

#### State FIPS Codes

The service includes a complete mapping of state abbreviations to FIPS codes:

```python
STATE_FIPS_CODES = {
    'AL': '01', 'AK': '02', 'AZ': '04', 'AR': '05', 'CA': '06',
    # ... all 50 states + DC
}
```

#### Methods

##### 1. `get_poverty_data(state: str, county: str = None) -> Dict`

Get poverty statistics for a location.

**Parameters**:
- `state` (str): State FIPS code (e.g., "06") or abbreviation (e.g., "CA")
- `county` (str, optional): County FIPS code (e.g., "037")

**Returns**:
```json
{
  "state": "06",
  "county": "037",
  "year": 2021,
  "data": [
    {
      "state": "06",
      "county": "037",
      "total_population": 250000,
      "below_poverty": 35000,
      "poverty_rate": 14.0
    }
  ]
}
```

##### 2. `get_median_income(state: str, county: str = None) -> Dict`

Get median household income for a location.

**Parameters**:
- `state` (str): State FIPS code or abbreviation
- `county` (str, optional): County FIPS code

**Returns**:
```json
{
  "state": "06",
  "county": "037",
  "year": 2021,
  "data": [
    {
      "state": "06",
      "county": "037",
      "median_household_income": 68000
    }
  ]
}
```

##### 3. `get_demographic_summary(state: str, county: str = None) -> Dict`

Get comprehensive demographic summary (combines poverty and income data).

**Parameters**:
- `state` (str): State FIPS code or abbreviation
- `county` (str, optional): County FIPS code

**Returns**:
```json
{
  "state": "06",
  "county": "037",
  "year": 2021,
  "poverty": { ... },
  "income": { ... }
}
```

### Backend Routes

**File**: `backend/app/routes/census_routes.py` (155 lines)

#### Endpoints

##### 1. `POST /api/census/poverty`

Get poverty statistics for a location.

**Request Body**:
```json
{
  "state": "06",
  "county": "037"
}
```

**Response**: Same as `get_poverty_data()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/census/poverty \
  -H "Content-Type: application/json" \
  -d '{"state":"06","county":"037"}'
```

##### 2. `POST /api/census/income`

Get median household income for a location.

**Request Body**:
```json
{
  "state": "CA",
  "county": "037"
}
```

**Response**: Same as `get_median_income()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/census/income \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"037"}'
```

##### 3. `POST /api/census/demographic-summary`

Get comprehensive demographic summary.

**Request Body**:
```json
{
  "state": "06",
  "county": "037"
}
```

**Response**: Same as `get_demographic_summary()` return value

**Status Codes**:
- `200 OK`: Success
- `400 Bad Request`: Missing required parameters
- `500 Internal Server Error`: API error

**Example**:
```bash
curl -X POST http://localhost:8000/api/census/demographic-summary \
  -H "Content-Type: application/json" \
  -d '{"state":"06","county":"037"}'
```

##### 4. `GET /api/census/state-codes`

Get list of state FIPS codes.

**Response**:
```json
{
  "AL": "01",
  "AK": "02",
  ...
}
```

**Status Codes**:
- `200 OK`: Always returns 200

**Example**:
```bash
curl http://localhost:8000/api/census/state-codes
```

##### 5. `GET /api/census/health`

Health check for Census API integration.

**Response**:
```json
{
  "service": "Census Bureau API",
  "status": "operational",
  "api_key_configured": false,
  "base_url": "https://api.census.gov/data",
  "cache_size": 0
}
```

**Status Codes**:
- `200 OK`: Always returns 200

**Example**:
```bash
curl http://localhost:8000/api/census/health
```

---

## Frontend Integration

### Enhanced HUD Component

**File**: `frontend/src/components/HUDDataIntegrationEnhanced.jsx` (650+ lines)

#### Features

✅ **Real API Integration**: Replaces mock data with actual API calls
✅ **6 Metro Areas**: Los Angeles, Oakland, San Francisco, Portland, Detroit, Chicago
✅ **Loading States**: Loader2 spinners during API calls
✅ **Error Handling**: AlertCircle icons with error messages
✅ **Data Source Indicators**: Badges showing mock vs live data
✅ **Auto-refresh**: Automatic data refresh on parameter changes
✅ **Manual Refresh**: RefreshCw button for forced refresh

#### Metro Area Configuration

```javascript
const METRO_AREAS = {
  'Los Angeles, CA': {
    state: 'CA',
    county: 'Los Angeles',
    zip: '90001'
  },
  'Oakland, CA': {
    state: 'CA',
    county: 'Alameda',
    zip: '94601'
  },
  'San Francisco, CA': {
    state: 'CA',
    county: 'San Francisco',
    zip: '94102'
  },
  'Portland, OR': {
    state: 'OR',
    county: 'Multnomah',
    zip: '97201'
  },
  'Detroit, MI': {
    state: 'MI',
    county: 'Wayne',
    zip: '48201'
  },
  'Chicago, IL': {
    state: 'IL',
    county: 'Cook',
    zip: '60601'
  }
};
```

#### API Integration Example

```javascript
const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:8000';

const fetchIncomeLimits = async () => {
  setIncomeLoading(true);
  setIncomeError(null);

  try {
    const response = await fetch(`${API_BASE_URL}/api/hud/income-limits`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        state: currentMetro.state,
        county: currentMetro.county,
        year: parseInt(year)
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP error! status: ${response.status}`);
    }

    const data = await response.json();
    setIncomeLimitData(data);
  } catch (err) {
    setIncomeError(err.message);
    console.error('Error fetching income limits:', err);
  } finally {
    setIncomeLoading(false);
  }
};
```

#### Loading State Display

```javascript
{incomeLoading ? (
  <Card>
    <CardContent className="pt-12 pb-12 flex items-center justify-center">
      <Loader2 className="w-8 h-8 animate-spin text-blue-600" />
      <span className="ml-3 text-gray-600">Loading income limits...</span>
    </CardContent>
  </Card>
) : incomeError ? (
  <Card className="border-red-200 bg-red-50">
    <CardContent className="pt-6">
      <div className="flex items-center gap-2 text-red-600">
        <AlertCircle className="w-5 h-5" />
        <span>Error loading data: {incomeError}</span>
      </div>
    </CardContent>
  </Card>
) : (
  // Display data...
)}
```

#### Data Source Indicator

```javascript
{incomeLimitData.source === 'mock_data' ? (
  <div className="flex items-center gap-2 text-amber-600 text-sm">
    <AlertCircle className="w-4 h-4" />
    <span>Using mock data (configure HUD_API_KEY for real data)</span>
  </div>
) : (
  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200">
    <Check className="w-3 h-3 mr-1" />
    Live Data
  </Badge>
)}
```

---

## Configuration

### Environment Variables

**File**: `backend/.env`

```bash
# HUD API Configuration
HUD_API_KEY=                    # Optional: Your HUD API key
HUD_API_BASE_URL=https://www.huduser.gov/hudapi/public
HUD_API_TIMEOUT=30             # Request timeout in seconds

# Census Bureau API Configuration
CENSUS_API_KEY=                # Optional: Your Census API key
CENSUS_API_BASE_URL=https://api.census.gov/data
CENSUS_API_TIMEOUT=30          # Request timeout in seconds
```

### Obtaining API Keys

#### HUD API Key

1. Visit: https://www.huduser.gov/portal/dataset/fmr-api.html
2. Register for an account
3. Request API access
4. Add key to `.env` file: `HUD_API_KEY=your_key_here`

#### Census Bureau API Key

1. Visit: https://api.census.gov/data/key_signup.html
2. Fill out the registration form
3. Receive key via email
4. Add key to `.env` file: `CENSUS_API_KEY=your_key_here`

**Note**: Both services work with mock data if keys are not configured. This allows development and testing without API keys.

---

## Testing

### Backend Service Tests

**File**: `backend/test_services.py` (142 lines)

Run tests inside Docker container:

```bash
docker exec arciteq-backend python test_services.py
```

**Expected Output**:
```
============================================================
Testing HUD API Service
============================================================

1. Testing Income Limits...
   State: CA
   County: Los Angeles
   Median Income: $75,000
   4-person low income limit: $84,000
   Source: mock_data

2. Testing Fair Market Rents...
   ZIP Code: 90001
   2-bedroom FMR: $1,750
   4-bedroom FMR: $2,800
   Source: mock_data

3. Testing LIHTC Projects...
   Projects found: 5
   Example Project: Sample LIHTC Project
   Units: 50 (40 low-income)
   Source: mock_data

✓ HUD Service tests completed

============================================================
Testing Census Bureau API Service
============================================================

1. Testing Poverty Data...
   State: 06
   County: 037
   Total Population: 250,000
   Below Poverty: 35,000
   Poverty Rate: 14.0%
   Source: mock_data

2. Testing Median Income...
   State: 06
   County: 037
   Median Household Income: $68,000
   Source: mock_data

3. Testing Demographic Summary...
   State: 06
   County: 037
   Year: 2021
   Data sources combined: poverty + income

✓ Census Service tests completed

============================================================
All tests completed successfully! ✓
============================================================
```

### End-to-End API Testing

Test all endpoints are accessible:

```bash
# HUD endpoints
curl http://localhost:8000/api/hud/health

curl -X POST http://localhost:8000/api/hud/income-limits \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"Los Angeles","year":2024}'

curl -X POST http://localhost:8000/api/hud/fair-market-rents \
  -H "Content-Type: application/json" \
  -d '{"zip_code":"90001","year":2024}'

curl -X POST http://localhost:8000/api/hud/lihtc-projects \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"Los Angeles"}'

# Census endpoints
curl http://localhost:8000/api/census/health

curl -X POST http://localhost:8000/api/census/poverty \
  -H "Content-Type: application/json" \
  -d '{"state":"06","county":"037"}'

curl -X POST http://localhost:8000/api/census/income \
  -H "Content-Type: application/json" \
  -d '{"state":"CA","county":"037"}'

curl http://localhost:8000/api/census/state-codes
```

### Frontend Testing

1. Open browser: http://localhost:3001
2. Navigate to HUD Data tab
3. Select metro area
4. Change year
5. Verify:
   - Loading spinners appear during requests
   - Data loads successfully
   - Data source indicator shows "Using mock data"
   - Manual refresh button works
   - Error handling displays properly (test by stopping backend)

---

## Error Handling

### Backend Error Responses

All endpoints return consistent error format:

```json
{
  "error": "Error message here"
}
```

**Common Error Codes**:
- `400 Bad Request`: Missing or invalid parameters
- `500 Internal Server Error`: API error or service failure

### Frontend Error Handling

```javascript
try {
  const response = await fetch(url, options);

  if (!response.ok) {
    throw new Error(`HTTP error! status: ${response.status}`);
  }

  const data = await response.json();
  // Process data...

} catch (err) {
  setError(err.message);
  console.error('Error:', err);
}
```

**Error Display**:
- Red alert card with AlertCircle icon
- User-friendly error message
- Logged to console for debugging

---

## Caching Strategy

### In-Memory Cache

Both HUD and Census services use identical caching strategy:

```python
def _get_cached(self, key: str):
    """Get cached value if still valid"""
    if key in self.cache:
        value, timestamp = self.cache[key]
        age = datetime.now() - timestamp

        if age < timedelta(seconds=self.cache_ttl):
            return value

    return None

def _set_cached(self, key: str, value: any):
    """Store value in cache with timestamp"""
    self.cache[key] = (value, datetime.now())
```

**Cache Configuration**:
- **TTL**: 1 hour (3600 seconds)
- **Storage**: In-memory dictionary
- **Key Format**: `"{method}_{param1}_{param2}_{...}"`
- **Invalidation**: Automatic after TTL expires

**Example Cache Keys**:
- `income_limits_CA_Los Angeles_2024`
- `fair_market_rents_90001_2024`
- `lihtc_projects_CA_Los Angeles`
- `poverty_06_037`
- `median_income_06_037`

### Cache Benefits

✅ **Reduced API Calls**: Minimizes external API requests
✅ **Faster Response**: Instant response for cached data
✅ **Cost Savings**: Reduces API usage costs
✅ **Reliability**: Works during temporary API outages

### Cache Limitations

⚠️ **Stale Data**: Data may be up to 1 hour old
⚠️ **Memory Usage**: Cache grows with unique requests
⚠️ **Not Persistent**: Cache cleared on service restart

**Future Enhancement**: Consider Redis cache for persistence and sharing across instances.

---

## Deployment

### Docker Configuration

#### Backend Dockerfile Updates

**File**: `backend/Dockerfile`

```dockerfile
# Copy app directory with routes and services
COPY app/ ./app/
```

#### Application Registration

**File**: `backend/app.py`

```python
# Register API Blueprints for HUD and Census data integration
from app.routes.hud_routes import hud_bp
from app.routes.census_routes import census_bp

app.register_blueprint(hud_bp)
app.register_blueprint(census_bp)
```

### Build and Deploy

```bash
# Build backend image
docker build -t arctieq-copy-backend ./backend

# Build frontend image
cd frontend && npm run build && cd ..
docker build -t arctieq-copy-frontend ./frontend

# Deploy all services
docker compose down
docker compose up -d

# Verify deployment
docker compose ps
```

**Expected Output**:
```
NAME               IMAGE                   STATUS
arciteq-backend    arctieq-copy-backend    Up (healthy)
arciteq-db         postgres:15-alpine      Up (healthy)
arciteq-frontend   arctieq-copy-frontend   Up (healthy)
arciteq-redis      redis:7-alpine          Up (healthy)
```

### Health Check Verification

```bash
# Check all service health
curl http://localhost:8000/health
curl http://localhost:8000/api/hud/health
curl http://localhost:8000/api/census/health

# Check frontend
curl -I http://localhost:3001
```

---

## Code Statistics

### Session 5 - Backend Services

**Files Created**: 7
- `backend/app/__init__.py` (1 line)
- `backend/app/services/__init__.py` (15 lines)
- `backend/app/services/hud_service.py` (365 lines)
- `backend/app/services/census_service.py` (338 lines)
- `backend/app/routes/__init__.py` (1 line)
- `backend/app/routes/hud_routes.py` (131 lines)
- `backend/app/routes/census_routes.py` (155 lines)
- `backend/test_services.py` (142 lines)

**Total Lines**: 1,148 lines

**Files Modified**: 2
- `backend/.env` - API configuration
- `backend/Dockerfile` - Copy app directory

### Session 6 - Frontend Integration

**Files Created**: 1
- `frontend/src/components/HUDDataIntegrationEnhanced.jsx` (650+ lines)

**Files Modified**: 2
- `backend/app.py` - Blueprint registration (6 lines)
- `backend/Dockerfile` - App directory copy (1 line)

**Total Lines**: ~660 lines

### Combined Statistics

**Total Files Created**: 8
**Total Files Modified**: 4
**Total Lines of Code**: ~1,800 lines
**API Endpoints Added**: 9
**Services Created**: 2
**Test Files Created**: 1

---

## Next Steps

### Immediate Priorities

1. **Census UI Component** - Create CensusDataIntegration.jsx frontend component
2. **Real API Keys** - Obtain and configure production API keys
3. **Error Logging** - Implement comprehensive error logging
4. **Rate Limiting** - Add rate limiting to protect API quotas

### Future Enhancements

1. **Redis Cache** - Migrate from in-memory to Redis cache for persistence
2. **Data Validation** - Add comprehensive data validation
3. **Historical Data** - Implement historical data storage and trends
4. **Batch Requests** - Support batch API requests for efficiency
5. **Webhook Notifications** - Notify on data updates
6. **API Monitoring** - Track API usage and performance
7. **FFIEC Integration** - Add FFIEC banking data service

---

## Support and Resources

### Official API Documentation

- **HUD API**: https://www.huduser.gov/portal/dataset/fmr-api.html
- **Census Bureau API**: https://www.census.gov/data/developers/guidance/api-user-guide.html

### Internal Documentation

- [REAL_DATA_INTEGRATION_GUIDE.md](REAL_DATA_INTEGRATION_GUIDE.md) - Comprehensive integration guide
- [SESSION_5_SUMMARY.md](SESSION_5_SUMMARY.md) - Backend service implementation details
- [GAP_ANALYSIS_REPORT.md](GAP_ANALYSIS_REPORT.md) - Feature implementation status

### Contact

For issues or questions:
- GitHub Issues: https://github.com/anthropics/claude-code/issues
- Project Documentation: `/docs`

---

**Document Version**: 1.0.0
**Last Updated**: November 11, 2025
**Next Review**: TBD
