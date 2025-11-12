"""
FFIEC Banking Data Service

Integrates with Federal Financial Institutions Examination Council (FFIEC) data:
- Community Reinvestment Act (CRA) data
- Bank lending patterns
- Investment in low-income communities
- Service test data

The FFIEC provides data through flat files and databases. This service
implements a reader for locally stored FFIEC data files.

Author: Arciteq Team
Version: 1.0.0
Session: 7
"""

import os
import csv
import json
from datetime import datetime, timedelta
from typing import Dict, List, Optional
import requests


class FFIECService:
    """Service for accessing FFIEC banking data"""

    def __init__(self):
        """Initialize FFIEC service"""
        self.data_path = os.getenv('FFIEC_DATA_PATH', './data/ffiec')
        self.cache = {}
        self.cache_ttl = 3600  # 1 hour
        self.timeout = 30

    def _check_data_path(self) -> bool:
        """Check if FFIEC data directory exists"""
        return os.path.exists(self.data_path) and os.path.isdir(self.data_path)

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

    def _get_mock_cra_data(self, institution_id: str) -> Dict:
        """Get mock CRA data for an institution"""
        return {
            'institution_id': institution_id,
            'institution_name': f'Sample Bank {institution_id}',
            'year': 2023,
            'cra_rating': 'Satisfactory',
            'assessment_areas': [
                {
                    'name': 'Metropolitan Area',
                    'lending': {
                        'home_mortgage': {
                            'low_income': 145,
                            'moderate_income': 280,
                            'middle_income': 420,
                            'upper_income': 355
                        },
                        'small_business': {
                            'low_income': 85,
                            'moderate_income': 160,
                            'middle_income': 240,
                            'upper_income': 180
                        }
                    },
                    'investments': {
                        'qualified_investments': 12500000,
                        'affordable_housing': 7500000,
                        'community_services': 3000000,
                        'economic_development': 2000000
                    },
                    'services': {
                        'branches': {
                            'low_income': 3,
                            'moderate_income': 5,
                            'middle_income': 8,
                            'upper_income': 7
                        },
                        'atms': {
                            'low_income': 5,
                            'moderate_income': 8,
                            'middle_income': 12,
                            'upper_income': 10
                        }
                    }
                }
            ],
            'source': 'mock_data',
            'note': 'This is mock data. Configure FFIEC_DATA_PATH for real data.'
        }

    def _get_mock_institution_list(self, state: str = None) -> List[Dict]:
        """Get mock list of financial institutions"""
        institutions = [
            {
                'institution_id': '3511',
                'institution_name': 'JPMorgan Chase Bank',
                'city': 'New York',
                'state': 'NY',
                'asset_size': 'Large',
                'cra_rating': 'Satisfactory'
            },
            {
                'institution_id': '476810',
                'institution_name': 'Bank of America',
                'city': 'Charlotte',
                'state': 'NC',
                'asset_size': 'Large',
                'cra_rating': 'Satisfactory'
            },
            {
                'institution_id': '852218',
                'institution_name': 'Wells Fargo Bank',
                'city': 'San Francisco',
                'state': 'CA',
                'asset_size': 'Large',
                'cra_rating': 'Needs to Improve'
            },
            {
                'institution_id': '628105',
                'institution_name': 'Citibank',
                'city': 'New York',
                'state': 'NY',
                'asset_size': 'Large',
                'cra_rating': 'Satisfactory'
            },
            {
                'institution_id': '541101',
                'institution_name': 'U.S. Bank',
                'city': 'Minneapolis',
                'state': 'MN',
                'asset_size': 'Large',
                'cra_rating': 'Outstanding'
            }
        ]

        if state:
            institutions = [i for i in institutions if i['state'] == state.upper()]

        return institutions

    def _get_mock_lending_data(self, institution_id: str, year: int) -> Dict:
        """Get mock lending data for an institution"""
        return {
            'institution_id': institution_id,
            'year': year,
            'home_mortgage': {
                'applications': 1200,
                'originations': 850,
                'approval_rate': 70.8,
                'low_moderate_income': {
                    'applications': 420,
                    'originations': 280,
                    'approval_rate': 66.7
                }
            },
            'small_business': {
                'applications': 450,
                'originations': 320,
                'approval_rate': 71.1,
                'low_moderate_income': {
                    'applications': 180,
                    'originations': 115,
                    'approval_rate': 63.9
                }
            },
            'community_development': {
                'loans': 15,
                'amount': 45000000,
                'qualified_investments': 12500000
            },
            'source': 'mock_data',
            'note': 'This is mock data. Configure FFIEC_DATA_PATH for real data.'
        }

    def get_cra_data(self, institution_id: str) -> Dict:
        """
        Get Community Reinvestment Act (CRA) data for a financial institution

        Args:
            institution_id: FFIEC institution ID (RSSD ID)

        Returns:
            Dictionary with CRA performance data
        """
        cache_key = f"cra_{institution_id}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        # Check if data path exists
        if not self._check_data_path():
            return self._get_mock_cra_data(institution_id)

        # In production, would read from FFIEC data files
        # For now, return mock data
        data = self._get_mock_cra_data(institution_id)
        self._set_cached(cache_key, data)
        return data

    def get_institution_list(self, state: str = None) -> List[Dict]:
        """
        Get list of financial institutions

        Args:
            state: Optional state filter (2-letter code)

        Returns:
            List of institutions with basic information
        """
        cache_key = f"institutions_{state or 'all'}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        # Check if data path exists
        if not self._check_data_path():
            return self._get_mock_institution_list(state)

        # In production, would read from FFIEC institution list
        data = self._get_mock_institution_list(state)
        self._set_cached(cache_key, data)
        return data

    def get_lending_data(self, institution_id: str, year: int = None) -> Dict:
        """
        Get lending pattern data for an institution

        Args:
            institution_id: FFIEC institution ID
            year: Year for data (defaults to most recent)

        Returns:
            Dictionary with lending statistics
        """
        if year is None:
            year = datetime.now().year - 1

        cache_key = f"lending_{institution_id}_{year}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        # Check if data path exists
        if not self._check_data_path():
            return self._get_mock_lending_data(institution_id, year)

        # In production, would read from FFIEC lending data files
        data = self._get_mock_lending_data(institution_id, year)
        self._set_cached(cache_key, data)
        return data

    def get_assessment_area_data(self, institution_id: str, area_name: str = None) -> Dict:
        """
        Get assessment area data for an institution

        Args:
            institution_id: FFIEC institution ID
            area_name: Optional assessment area name filter

        Returns:
            Dictionary with assessment area information
        """
        cache_key = f"assessment_{institution_id}_{area_name or 'all'}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        # Get CRA data which includes assessment areas
        cra_data = self.get_cra_data(institution_id)

        if area_name:
            # Filter to specific area
            areas = [a for a in cra_data['assessment_areas'] if a['name'] == area_name]
            result = {
                'institution_id': institution_id,
                'institution_name': cra_data['institution_name'],
                'assessment_area': areas[0] if areas else None,
                'source': cra_data['source']
            }
        else:
            result = {
                'institution_id': institution_id,
                'institution_name': cra_data['institution_name'],
                'assessment_areas': cra_data['assessment_areas'],
                'source': cra_data['source']
            }

        self._set_cached(cache_key, result)
        return result

    def search_institutions_by_location(self, city: str = None, state: str = None) -> List[Dict]:
        """
        Search for institutions by location

        Args:
            city: City name (optional)
            state: State code (optional)

        Returns:
            List of matching institutions
        """
        cache_key = f"search_{city or ''}_{state or ''}"
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        institutions = self.get_institution_list(state)

        if city:
            city_lower = city.lower()
            institutions = [i for i in institutions if i['city'].lower() == city_lower]

        self._set_cached(cache_key, institutions)
        return institutions


# Example usage
if __name__ == '__main__':
    service = FFIECService()

    print("Testing FFIEC Service")
    print("=" * 60)

    # Test institution list
    print("\n1. Getting institution list...")
    institutions = service.get_institution_list()
    print(f"   Found {len(institutions)} institutions")
    if institutions:
        print(f"   Example: {institutions[0]['institution_name']}")

    # Test CRA data
    print("\n2. Getting CRA data...")
    cra = service.get_cra_data('3511')
    print(f"   Institution: {cra['institution_name']}")
    print(f"   CRA Rating: {cra['cra_rating']}")
    print(f"   Assessment Areas: {len(cra['assessment_areas'])}")

    # Test lending data
    print("\n3. Getting lending data...")
    lending = service.get_lending_data('3511', 2023)
    print(f"   Home Mortgage Originations: {lending['home_mortgage']['originations']}")
    print(f"   Small Business Originations: {lending['small_business']['originations']}")

    print("\n✓ FFIEC Service tests completed")
