# Real Data Integration Guide

This guide provides step-by-step instructions for integrating real data sources into the Arciteq AI Platform. Currently, the platform uses mock data for demonstration. Follow these instructions to connect to production data sources.

---

## Table of Contents

1. [HUD API Integration](#1-hud-api-integration)
2. [Census Bureau API Integration](#2-census-bureau-api-integration)
3. [FFIEC Banking Data Integration](#3-ffiec-banking-data-integration)
4. [Environment Configuration](#4-environment-configuration)
5. [Testing Data Connections](#5-testing-data-connections)
6. [Troubleshooting](#6-troubleshooting)

---

## 1. HUD API Integration

### Overview
The HUD (U.S. Department of Housing and Urban Development) API provides access to affordable housing data, including LIHTC projects, income limits, and fair market rents.

### API Documentation
- **Base URL**: `https://www.huduser.gov/hudapi/public/`
- **Documentation**: https://www.huduser.gov/portal/dataset/api.html
- **Authentication**: API Key required

### Steps to Integrate

#### 1.1 Obtain API Credentials

1. Visit https://www.huduser.gov/portal/dataset/api-terms.html
2. Register for an API key by providing:
   - Organization name
   - Contact email
   - Intended use case
3. Receive API key via email (usually within 24-48 hours)

#### 1.2 Configure Environment Variables

Add to `backend/.env`:

```bash
# HUD API Configuration
HUD_API_KEY=your_hud_api_key_here
HUD_API_BASE_URL=https://www.huduser.gov/hudapi/public
HUD_API_TIMEOUT=30
```

#### 1.3 Update Backend Code

**File**: `backend/app/services/hud_service.py`

```python
import os
import requests
from flask import current_app

class HUDService:
    def __init__(self):
        self.api_key = os.getenv('HUD_API_KEY')
        self.base_url = os.getenv('HUD_API_BASE_URL', 'https://www.huduser.gov/hudapi/public')
        self.timeout = int(os.getenv('HUD_API_TIMEOUT', 30))

    def get_income_limits(self, state, county, year):
        """
        Fetch income limits for a specific location

        Args:
            state (str): Two-letter state code (e.g., 'CA')
            county (str): County name
            year (int): Year for data

        Returns:
            dict: Income limit data
        """
        endpoint = f"{self.base_url}/il/{state}/{county}"
        headers = {
            'Authorization': f'Bearer {self.api_key}'
        }
        params = {
            'year': year
        }

        try:
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"HUD API error: {str(e)}")
            raise

    def get_fair_market_rents(self, zip_code, year):
        """
        Fetch fair market rents for a ZIP code

        Args:
            zip_code (str): Five-digit ZIP code
            year (int): Year for data

        Returns:
            dict: Fair market rent data
        """
        endpoint = f"{self.base_url}/fmr/zip/{zip_code}"
        headers = {
            'Authorization': f'Bearer {self.api_key}'
        }
        params = {
            'year': year
        }

        try:
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"HUD API error: {str(e)}")
            raise

    def get_lihtc_projects(self, state=None, city=None):
        """
        Fetch LIHTC project data

        Args:
            state (str, optional): Two-letter state code
            city (str, optional): City name

        Returns:
            list: LIHTC projects
        """
        endpoint = f"{self.base_url}/lihtc"
        headers = {
            'Authorization': f'Bearer {self.api_key}'
        }
        params = {}
        if state:
            params['state'] = state
        if city:
            params['city'] = city

        try:
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"HUD API error: {str(e)}")
            raise
```

#### 1.4 Update Frontend Component

**File**: `frontend/src/components/HUDDataIntegration.jsx`

Replace mock data fetch with real API call:

```javascript
// Remove mock data
const fetchHUDData = async () => {
  setLoading(true);
  setError(null);

  try {
    const token = localStorage.getItem('token');
    const response = await fetch(`${API_BASE_URL}/api/hud/income-limits`, {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${token}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        state: hudQuery.state,
        county: hudQuery.county,
        year: parseInt(hudQuery.year)
      })
    });

    if (!response.ok) {
      throw new Error('Failed to fetch HUD data');
    }

    const data = await response.json();
    setHudData(data);
  } catch (err) {
    console.error('Error fetching HUD data:', err);
    setError('Failed to fetch HUD data. Please check your query and try again.');
  } finally {
    setLoading(false);
  }
};
```

---

## 2. Census Bureau API Integration

### Overview
The Census Bureau API provides demographic and economic data useful for analyzing community development projects.

### API Documentation
- **Base URL**: `https://api.census.gov/data/`
- **Documentation**: https://www.census.gov/data/developers/data-sets.html
- **Authentication**: API Key required

### Steps to Integrate

#### 2.1 Obtain API Key

1. Visit https://api.census.gov/data/key_signup.html
2. Complete the registration form
3. Receive API key via email immediately

#### 2.2 Configure Environment Variables

Add to `backend/.env`:

```bash
# Census Bureau API Configuration
CENSUS_API_KEY=your_census_api_key_here
CENSUS_API_BASE_URL=https://api.census.gov/data
CENSUS_API_TIMEOUT=30
```

#### 2.3 Create Census Service

**File**: `backend/app/services/census_service.py`

```python
import os
import requests
from flask import current_app

class CensusService:
    def __init__(self):
        self.api_key = os.getenv('CENSUS_API_KEY')
        self.base_url = os.getenv('CENSUS_API_BASE_URL', 'https://api.census.gov/data')
        self.timeout = int(os.getenv('CENSUS_API_TIMEOUT', 30))

    def get_acs_data(self, year, variables, geography):
        """
        Fetch American Community Survey (ACS) data

        Args:
            year (int): Year for data (e.g., 2021)
            variables (list): List of variable codes
            geography (dict): Geographic filter (e.g., {'state': '06', 'county': '*'})

        Returns:
            dict: Census data
        """
        endpoint = f"{self.base_url}/{year}/acs/acs5"

        params = {
            'key': self.api_key,
            'get': ','.join(variables)
        }

        # Add geography parameters
        for key, value in geography.items():
            params[key] = value

        try:
            response = requests.get(
                endpoint,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            return response.json()
        except requests.exceptions.RequestException as e:
            current_app.logger.error(f"Census API error: {str(e)}")
            raise

    def get_poverty_data(self, state, county=None):
        """
        Fetch poverty statistics for a location

        Args:
            state (str): Two-digit state FIPS code
            county (str, optional): Three-digit county FIPS code

        Returns:
            dict: Poverty data
        """
        variables = [
            'B17001_001E',  # Total population for poverty determination
            'B17001_002E'   # Income below poverty level
        ]

        geography = {'state': state}
        if county:
            geography['county'] = county
        else:
            geography['county'] = '*'

        return self.get_acs_data(2021, variables, geography)

    def get_median_income(self, state, county=None):
        """
        Fetch median household income

        Args:
            state (str): Two-digit state FIPS code
            county (str, optional): Three-digit county FIPS code

        Returns:
            dict: Income data
        """
        variables = [
            'B19013_001E'  # Median household income
        ]

        geography = {'state': state}
        if county:
            geography['county'] = county
        else:
            geography['county'] = '*'

        return self.get_acs_data(2021, variables, geography)
```

#### 2.4 Add API Endpoint

**File**: `backend/app/routes/census.py`

```python
from flask import Blueprint, request, jsonify
from app.services.census_service import CensusService
from app.auth import token_required

census_bp = Blueprint('census', __name__)
census_service = CensusService()

@census_bp.route('/api/census/poverty', methods=['POST'])
@token_required
def get_poverty_data(current_user):
    data = request.json
    state = data.get('state')
    county = data.get('county')

    try:
        result = census_service.get_poverty_data(state, county)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@census_bp.route('/api/census/income', methods=['POST'])
@token_required
def get_median_income(current_user):
    data = request.json
    state = data.get('state')
    county = data.get('county')

    try:
        result = census_service.get_median_income(state, county)
        return jsonify(result), 200
    except Exception as e:
        return jsonify({'error': str(e)}), 500
```

---

## 3. FFIEC Banking Data Integration

### Overview
The FFIEC (Federal Financial Institutions Examination Council) provides banking and CRA (Community Reinvestment Act) data.

### Data Sources
- **FFIEC CRA Data**: https://www.ffiec.gov/cra/craproducts.htm
- **Format**: CSV files updated annually
- **Authentication**: None (public data)

### Steps to Integrate

#### 3.1 Download CRA Data

1. Visit https://www.ffiec.gov/cra/craproducts.htm
2. Download latest year's disclosure files:
   - Aggregate reports
   - Institution characteristics
   - CRA ratings

#### 3.2 Configure Data Storage

Add to `backend/.env`:

```bash
# FFIEC Data Configuration
FFIEC_DATA_PATH=/path/to/ffiec/data
FFIEC_UPDATE_SCHEDULE=monthly
```

#### 3.3 Create FFIEC Parser

**File**: `backend/app/services/ffiec_service.py`

```python
import os
import pandas as pd
from flask import current_app

class FFIECService:
    def __init__(self):
        self.data_path = os.getenv('FFIEC_DATA_PATH', './data/ffiec')

    def load_cra_ratings(self):
        """
        Load CRA ratings data from CSV

        Returns:
            pd.DataFrame: CRA ratings
        """
        try:
            file_path = os.path.join(self.data_path, 'cra_ratings.csv')
            df = pd.read_csv(file_path)
            return df
        except Exception as e:
            current_app.logger.error(f"Error loading CRA data: {str(e)}")
            raise

    def get_bank_cra_rating(self, rssd_id):
        """
        Get CRA rating for a specific bank

        Args:
            rssd_id (str): Bank's RSSD ID

        Returns:
            dict: CRA rating information
        """
        df = self.load_cra_ratings()
        bank_data = df[df['RSSD_ID'] == rssd_id]

        if bank_data.empty:
            return None

        return bank_data.iloc[0].to_dict()

    def search_banks_by_name(self, name):
        """
        Search for banks by name

        Args:
            name (str): Bank name (partial match)

        Returns:
            list: Matching banks
        """
        df = self.load_cra_ratings()
        matches = df[df['Bank_Name'].str.contains(name, case=False, na=False)]
        return matches.to_dict('records')
```

#### 3.4 Set Up Data Update Job

**File**: `backend/app/jobs/ffiec_updater.py`

```python
import requests
import os
from apscheduler.schedulers.background import BackgroundScheduler

def download_ffiec_data():
    """
    Download latest FFIEC CRA data
    """
    urls = {
        'cra_ratings': 'https://www.ffiec.gov/cra/xls/craratings.csv'
    }

    data_path = os.getenv('FFIEC_DATA_PATH', './data/ffiec')
    os.makedirs(data_path, exist_ok=True)

    for name, url in urls.items():
        try:
            response = requests.get(url, timeout=60)
            response.raise_for_status()

            file_path = os.path.join(data_path, f'{name}.csv')
            with open(file_path, 'wb') as f:
                f.write(response.content)

            print(f"Downloaded {name} successfully")
        except Exception as e:
            print(f"Error downloading {name}: {str(e)}")

def schedule_ffiec_updates():
    """
    Schedule monthly FFIEC data updates
    """
    scheduler = BackgroundScheduler()
    scheduler.add_job(download_ffiec_data, 'cron', day=1)  # Run on 1st of month
    scheduler.start()
```

---

## 4. Environment Configuration

### Complete .env Template

**File**: `backend/.env.example`

```bash
# Flask Configuration
FLASK_ENV=production
SECRET_KEY=your_secret_key_here
DEBUG=False

# Database Configuration
DATABASE_URL=postgresql://user:password@localhost:5432/arciteq
REDIS_URL=redis://localhost:6379/0

# JWT Configuration
JWT_SECRET_KEY=your_jwt_secret_key_here
JWT_ACCESS_TOKEN_EXPIRES=3600

# HUD API
HUD_API_KEY=your_hud_api_key_here
HUD_API_BASE_URL=https://www.huduser.gov/hudapi/public
HUD_API_TIMEOUT=30

# Census Bureau API
CENSUS_API_KEY=your_census_api_key_here
CENSUS_API_BASE_URL=https://api.census.gov/data
CENSUS_API_TIMEOUT=30

# FFIEC Data
FFIEC_DATA_PATH=./data/ffiec
FFIEC_UPDATE_SCHEDULE=monthly

# Email Configuration (for notifications)
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USER=your_email@gmail.com
SMTP_PASSWORD=your_app_password
SMTP_FROM=noreply@arciteq.com

# Logging
LOG_LEVEL=INFO
LOG_FILE=./logs/app.log
```

---

## 5. Testing Data Connections

### 5.1 Test HUD API Connection

```bash
curl -X POST http://localhost:8000/api/hud/income-limits \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "state": "CA",
    "county": "Los Angeles",
    "year": 2024
  }'
```

### 5.2 Test Census API Connection

```bash
curl -X POST http://localhost:8000/api/census/poverty \
  -H "Authorization: Bearer YOUR_JWT_TOKEN" \
  -H "Content-Type: application/json" \
  -d '{
    "state": "06",
    "county": "037"
  }'
```

### 5.3 Test FFIEC Data Access

```bash
curl -X GET http://localhost:8000/api/ffiec/cra/RSSD123456 \
  -H "Authorization: Bearer YOUR_JWT_TOKEN"
```

---

## 6. Troubleshooting

### Common Issues

#### Issue: API Key Invalid

**Symptoms**: 401 Unauthorized errors

**Solution**:
- Verify API key is correct in `.env`
- Check if API key has expired
- Ensure no extra whitespace in key
- Confirm key is activated (some APIs require activation after signup)

#### Issue: Rate Limiting

**Symptoms**: 429 Too Many Requests errors

**Solution**:
- Implement caching with Redis
- Add rate limiting to your application
- Use batch requests when possible
- Contact API provider to increase limits

#### Issue: Timeout Errors

**Symptoms**: Connection timeout or slow responses

**Solution**:
- Increase timeout values in `.env`
- Check network connectivity
- Verify API endpoint is accessible
- Consider using async requests for large data pulls

#### Issue: Data Format Mismatch

**Symptoms**: Parsing errors or unexpected data structure

**Solution**:
- Check API documentation for latest format
- Verify API version being used
- Update data transformation logic
- Add data validation layer

### Debug Mode

Enable detailed logging:

```bash
# In backend/.env
LOG_LEVEL=DEBUG
```

View logs:

```bash
tail -f backend/logs/app.log
```

### Health Check Endpoints

Add health check for external APIs:

```python
@app.route('/api/health/external')
def external_health():
    status = {
        'hud': check_hud_connection(),
        'census': check_census_connection(),
        'ffiec': check_ffiec_data()
    }
    return jsonify(status), 200
```

---

## Migration Checklist

- [ ] Obtain HUD API key
- [ ] Obtain Census API key
- [ ] Download FFIEC data files
- [ ] Configure all environment variables
- [ ] Update backend service implementations
- [ ] Update frontend API calls
- [ ] Test each integration individually
- [ ] Test complete data flow
- [ ] Set up data update jobs
- [ ] Configure monitoring and alerts
- [ ] Document any custom configurations
- [ ] Train team on new data sources

---

## Support and Resources

### HUD Resources
- Developer Portal: https://www.huduser.gov/portal/dataset/api.html
- Support Email: huduser@hud.gov
- FAQ: https://www.huduser.gov/portal/dataset/api-faq.html

### Census Resources
- Developer Portal: https://www.census.gov/developers/
- Support Forum: https://gitter.im/uscensusbureau/home
- Examples: https://www.census.gov/data/developers/guidance/code-examples.html

### FFIEC Resources
- CRA Data: https://www.ffiec.gov/cra/craproducts.htm
- Help Desk: 866-873-3342
- Email: ffiec_cra_help@frb.gov

---

**Document Version**: 1.0
**Last Updated**: November 11, 2025
**Maintained By**: Arciteq Development Team
