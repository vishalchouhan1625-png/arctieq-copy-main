"""
HUD API Service

This module provides integration with the U.S. Department of Housing and Urban Development (HUD) API
for accessing:
- Income limits by geography
- Fair Market Rents (FMR)
- LIHTC project data

API Documentation: https://www.huduser.gov/portal/dataset/api.html

Author: Arciteq Team
Version: 1.0.0
"""

import os
import requests
from typing import Dict, List, Optional
from datetime import datetime, timedelta
import logging

logger = logging.getLogger(__name__)


class HUDService:
    """Service class for HUD API integration"""

    def __init__(self):
        self.api_key = os.getenv('HUD_API_KEY')
        self.base_url = os.getenv('HUD_API_BASE_URL', 'https://www.huduser.gov/hudapi/public')
        self.timeout = int(os.getenv('HUD_API_TIMEOUT', 30))
        self.cache = {}  # Simple in-memory cache
        self.cache_ttl = 3600  # 1 hour cache

    def _check_api_key(self):
        """Verify API key is configured"""
        if not self.api_key:
            logger.warning("HUD_API_KEY not configured, using mock data")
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

    def get_income_limits(self, state: str, county: str, year: int = None) -> Dict:
        """
        Fetch income limits for a specific location

        Args:
            state (str): Two-letter state code (e.g., 'CA')
            county (str): County name (e.g., 'Los Angeles')
            year (int, optional): Year for data (defaults to current year)

        Returns:
            dict: Income limit data including median income, limits by family size, etc.

        Example:
            >>> hud = HUDService()
            >>> data = hud.get_income_limits('CA', 'Los Angeles', 2024)
        """
        if not year:
            year = datetime.now().year

        cache_key = f"income_limits_{state}_{county}_{year}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        if not self._check_api_key():
            return self._get_mock_income_limits(state, county, year)

        endpoint = f"{self.base_url}/il/{state}/{county}"
        headers = {
            'Authorization': f'Bearer {self.api_key}'
        }
        params = {
            'year': year
        }

        try:
            logger.info(f"Fetching income limits for {county}, {state} ({year})")
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()
            self._set_cached(cache_key, data)
            return data

        except requests.exceptions.RequestException as e:
            logger.error(f"HUD API error: {str(e)}")
            # Return mock data as fallback
            return self._get_mock_income_limits(state, county, year)

    def get_fair_market_rents(self, zip_code: str, year: int = None) -> Dict:
        """
        Fetch fair market rents for a ZIP code

        Args:
            zip_code (str): Five-digit ZIP code
            year (int, optional): Year for data (defaults to current year)

        Returns:
            dict: Fair market rent data by bedroom count

        Example:
            >>> hud = HUDService()
            >>> data = hud.get_fair_market_rents('90001', 2024)
        """
        if not year:
            year = datetime.now().year

        cache_key = f"fmr_{zip_code}_{year}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        if not self._check_api_key():
            return self._get_mock_fmr(zip_code, year)

        endpoint = f"{self.base_url}/fmr/zip/{zip_code}"
        headers = {
            'Authorization': f'Bearer {self.api_key}'
        }
        params = {
            'year': year
        }

        try:
            logger.info(f"Fetching FMR for ZIP {zip_code} ({year})")
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()
            self._set_cached(cache_key, data)
            return data

        except requests.exceptions.RequestException as e:
            logger.error(f"HUD API error: {str(e)}")
            return self._get_mock_fmr(zip_code, year)

    def get_lihtc_projects(self, state: str = None, city: str = None) -> List[Dict]:
        """
        Fetch LIHTC project data

        Args:
            state (str, optional): Two-letter state code
            city (str, optional): City name

        Returns:
            list: List of LIHTC projects

        Example:
            >>> hud = HUDService()
            >>> projects = hud.get_lihtc_projects(state='CA', city='Los Angeles')
        """
        cache_key = f"lihtc_{state}_{city}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        if not self._check_api_key():
            return self._get_mock_lihtc_projects(state, city)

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
            logger.info(f"Fetching LIHTC projects for {state}, {city}")
            response = requests.get(
                endpoint,
                headers=headers,
                params=params,
                timeout=self.timeout
            )
            response.raise_for_status()
            data = response.json()
            self._set_cached(cache_key, data)
            return data

        except requests.exceptions.RequestException as e:
            logger.error(f"HUD API error: {str(e)}")
            return self._get_mock_lihtc_projects(state, city)

    # ==================== Mock Data Methods ====================

    def _get_mock_income_limits(self, state: str, county: str, year: int) -> Dict:
        """Generate mock income limit data for testing"""
        return {
            'state': state,
            'county': county,
            'year': year,
            'median_income': 75000,
            'limits': {
                '1_person': {
                    'extremely_low': 22050,
                    'very_low': 36750,
                    'low': 58800
                },
                '2_person': {
                    'extremely_low': 25200,
                    'very_low': 42000,
                    'low': 67200
                },
                '3_person': {
                    'extremely_low': 28350,
                    'very_low': 47250,
                    'low': 75600
                },
                '4_person': {
                    'extremely_low': 31500,
                    'very_low': 52500,
                    'low': 84000
                },
                '5_person': {
                    'extremely_low': 34020,
                    'very_low': 56700,
                    'low': 90720
                }
            },
            'source': 'mock_data',
            'note': 'This is mock data. Configure HUD_API_KEY for real data.'
        }

    def _get_mock_fmr(self, zip_code: str, year: int) -> Dict:
        """Generate mock FMR data for testing"""
        return {
            'zip_code': zip_code,
            'year': year,
            'metro_area': 'Sample Metro Area',
            'fmr': {
                '0_bedroom': 1200,
                '1_bedroom': 1400,
                '2_bedroom': 1750,
                '3_bedroom': 2300,
                '4_bedroom': 2800
            },
            'source': 'mock_data',
            'note': 'This is mock data. Configure HUD_API_KEY for real data.'
        }

    def _get_mock_lihtc_projects(self, state: str = None, city: str = None) -> List[Dict]:
        """Generate mock LIHTC project data for testing"""
        return [
            {
                'project_id': 'MOCK001',
                'project_name': 'Sample Affordable Housing Project',
                'address': '123 Main Street',
                'city': city or 'Sample City',
                'state': state or 'CA',
                'zip_code': '90001',
                'units': 50,
                'low_income_units': 48,
                'year_allocated': 2020,
                'placed_in_service': 2022,
                'owner': 'Sample Community Development Corp',
                'source': 'mock_data'
            },
            {
                'project_id': 'MOCK002',
                'project_name': 'Community Living Apartments',
                'address': '456 Oak Avenue',
                'city': city or 'Sample City',
                'state': state or 'CA',
                'zip_code': '90002',
                'units': 75,
                'low_income_units': 70,
                'year_allocated': 2021,
                'placed_in_service': 2023,
                'owner': 'Housing Initiative Partners',
                'source': 'mock_data'
            }
        ]
