"""
Census Bureau API Service

This module provides integration with the U.S. Census Bureau API for accessing:
- American Community Survey (ACS) data
- Poverty statistics
- Median household income
- Demographic data

API Documentation: https://www.census.gov/data/developers/data-sets.html

Author: Arciteq Team
Version: 1.0.0
"""

import os
import requests
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class CensusService:
    """Service class for Census Bureau API integration"""

    def __init__(self):
        self.api_key = os.getenv('CENSUS_API_KEY')
        self.base_url = os.getenv('CENSUS_API_BASE_URL', 'https://api.census.gov/data')
        self.timeout = int(os.getenv('CENSUS_API_TIMEOUT', 30))
        self.cache = {}  # Simple in-memory cache
        self.cache_ttl = 3600  # 1 hour cache

    def _check_api_key(self):
        """Verify API key is configured"""
        if not self.api_key:
            logger.warning("CENSUS_API_KEY not configured, using mock data")
            return False
        return True

    def _get_cached(self, key: str):
        """Get value from cache if not expired"""
        if key in self.cache:
            value, timestamp = self.cache[key]
            if datetime.now() - timestamp < timedelta(seconds=self.cache_ttl):
                logger.debug(f"Cache hit for {key}")
                return value
            else:
                del self.cache[key]
        return None

    def _set_cached(self, key: str, value):
        """Store value in cache with timestamp"""
        self.cache[key] = (value, datetime.now())

    def get_acs_data(self, year: int, variables: List[str], geography: Dict) -> Dict:
        """
        Fetch American Community Survey (ACS) data

        Args:
            year (int): Year for data (e.g., 2021)
            variables (list): List of variable codes (e.g., ['B17001_001E', 'B17001_002E'])
            geography (dict): Geographic filter (e.g., {'state': '06', 'county': '*'})

        Returns:
            dict: Census data

        Example:
            >>> census = CensusService()
            >>> data = census.get_acs_data(2021, ['B17001_001E'], {'state': '06'})
        """
        cache_key = f"acs_{year}_{'_'.join(variables)}_{'_'.join(f'{k}:{v}' for k,v in geography.items())}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        if not self._check_api_key():
            return self._get_mock_acs_data(year, variables, geography)

        endpoint = f"{self.base_url}/{year}/acs/acs5"

        params = {
            'key': self.api_key,
            'get': ','.join(variables)
        }

        # Add geography parameters
        for key, value in geography.items():
            params[key] = value

        try:
            logger.info(f"Fetching ACS data for {year}: {variables}")
            response = requests.get(
                endpoint,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()

            # Parse response (first row is headers)
            if len(data) > 1:
                headers = data[0]
                rows = data[1:]
                result = {
                    'year': year,
                    'headers': headers,
                    'data': [dict(zip(headers, row)) for row in rows]
                }
                self._set_cached(cache_key, result)
                return result
            else:
                return {'year': year, 'headers': [], 'data': []}

        except requests.exceptions.RequestException as e:
            logger.error(f"Census API error: {str(e)}")
            return self._get_mock_acs_data(year, variables, geography)

    def get_poverty_data(self, state: str, county: str = None) -> Dict:
        """
        Fetch poverty statistics for a location

        Args:
            state (str): Two-digit state FIPS code (e.g., '06' for California)
            county (str, optional): Three-digit county FIPS code

        Returns:
            dict: Poverty data including total population and those below poverty level

        Example:
            >>> census = CensusService()
            >>> data = census.get_poverty_data('06', '037')  # Los Angeles County, CA
        """
        cache_key = f"poverty_{state}_{county}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        variables = [
            'B17001_001E',  # Total population for poverty determination
            'B17001_002E'   # Income below poverty level
        ]

        geography = {'state': state}
        if county:
            geography['county'] = county
        else:
            geography['county'] = '*'

        acs_data = self.get_acs_data(2021, variables, geography)

        # Process and format the data
        result = {
            'state': state,
            'county': county,
            'year': 2021,
            'data': []
        }

        if 'data' in acs_data:
            for row in acs_data['data']:
                total_pop = int(row.get('B17001_001E', 0))
                below_poverty = int(row.get('B17001_002E', 0))
                poverty_rate = (below_poverty / total_pop * 100) if total_pop > 0 else 0

                result['data'].append({
                    'state': row.get('state'),
                    'county': row.get('county'),
                    'total_population': total_pop,
                    'below_poverty': below_poverty,
                    'poverty_rate': round(poverty_rate, 2)
                })

        self._set_cached(cache_key, result)
        return result

    def get_median_income(self, state: str, county: str = None) -> Dict:
        """
        Fetch median household income

        Args:
            state (str): Two-digit state FIPS code
            county (str, optional): Three-digit county FIPS code

        Returns:
            dict: Median income data

        Example:
            >>> census = CensusService()
            >>> data = census.get_median_income('06', '037')
        """
        cache_key = f"income_{state}_{county}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        variables = [
            'B19013_001E'  # Median household income
        ]

        geography = {'state': state}
        if county:
            geography['county'] = county
        else:
            geography['county'] = '*'

        acs_data = self.get_acs_data(2021, variables, geography)

        # Process and format the data
        result = {
            'state': state,
            'county': county,
            'year': 2021,
            'data': []
        }

        if 'data' in acs_data:
            for row in acs_data['data']:
                median_income = int(row.get('B19013_001E', 0))

                result['data'].append({
                    'state': row.get('state'),
                    'county': row.get('county'),
                    'median_household_income': median_income
                })

        self._set_cached(cache_key, result)
        return result

    def get_demographic_summary(self, state: str, county: str = None) -> Dict:
        """
        Get comprehensive demographic summary for a location

        Args:
            state (str): Two-digit state FIPS code
            county (str, optional): Three-digit county FIPS code

        Returns:
            dict: Combined demographic data including poverty and income

        Example:
            >>> census = CensusService()
            >>> data = census.get_demographic_summary('06', '037')
        """
        poverty = self.get_poverty_data(state, county)
        income = self.get_median_income(state, county)

        return {
            'state': state,
            'county': county,
            'year': 2021,
            'poverty_data': poverty,
            'income_data': income,
            'source': 'census_acs_5year'
        }

    # ==================== Mock Data Methods ====================

    def _get_mock_acs_data(self, year: int, variables: List[str], geography: Dict) -> Dict:
        """Generate mock ACS data for testing"""
        return {
            'year': year,
            'headers': variables + ['state', 'county'],
            'data': [
                dict(zip(
                    variables + ['state', 'county'],
                    [250000, 35000, geography.get('state', '06'), geography.get('county', '037')]
                ))
            ],
            'source': 'mock_data',
            'note': 'This is mock data. Configure CENSUS_API_KEY for real data.'
        }

    def _get_mock_poverty_data(self, state: str, county: str = None) -> Dict:
        """Generate mock poverty data for testing"""
        return {
            'state': state,
            'county': county,
            'year': 2021,
            'data': [{
                'state': state,
                'county': county or '037',
                'total_population': 250000,
                'below_poverty': 35000,
                'poverty_rate': 14.0
            }],
            'source': 'mock_data',
            'note': 'This is mock data. Configure CENSUS_API_KEY for real data.'
        }

    def _get_mock_median_income(self, state: str, county: str = None) -> Dict:
        """Generate mock income data for testing"""
        return {
            'state': state,
            'county': county,
            'year': 2021,
            'data': [{
                'state': state,
                'county': county or '037',
                'median_household_income': 68500
            }],
            'source': 'mock_data',
            'note': 'This is mock data. Configure CENSUS_API_KEY for real data.'
        }


# State FIPS codes for reference
STATE_FIPS_CODES = {
    'AL': '01', 'AK': '02', 'AZ': '04', 'AR': '05', 'CA': '06',
    'CO': '08', 'CT': '09', 'DE': '10', 'FL': '12', 'GA': '13',
    'HI': '15', 'ID': '16', 'IL': '17', 'IN': '18', 'IA': '19',
    'KS': '20', 'KY': '21', 'LA': '22', 'ME': '23', 'MD': '24',
    'MA': '25', 'MI': '26', 'MN': '27', 'MS': '28', 'MO': '29',
    'MT': '30', 'NE': '31', 'NV': '32', 'NH': '33', 'NJ': '34',
    'NM': '35', 'NY': '36', 'NC': '37', 'ND': '38', 'OH': '39',
    'OK': '40', 'OR': '41', 'PA': '42', 'RI': '44', 'SC': '45',
    'SD': '46', 'TN': '47', 'TX': '48', 'UT': '49', 'VT': '50',
    'VA': '51', 'WA': '53', 'WV': '54', 'WI': '55', 'WY': '56'
}
