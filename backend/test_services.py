"""
Test script for HUD and Census API services

This script tests the newly implemented services with mock data.
Run with: python test_services.py

Author: Arciteq Team
Version: 1.0.0
"""

import sys
import os

# Add app directory to path
sys.path.append(os.path.join(os.path.dirname(__file__), 'app'))

from services.hud_service import HUDService
from services.census_service import CensusService

def test_hud_service():
    """Test HUD API service"""
    print("=" * 60)
    print("Testing HUD API Service")
    print("=" * 60)

    hud = HUDService()

    # Test 1: Income Limits
    print("\n1. Testing Income Limits...")
    result = hud.get_income_limits('CA', 'Los Angeles', 2024)
    print(f"   State: {result['state']}")
    print(f"   County: {result['county']}")
    print(f"   Median Income: ${result['median_income']:,}")
    print(f"   4-person low income limit: ${result['limits']['4_person']['low']:,}")
    print(f"   Source: {result.get('source', 'real_data')}")

    # Test 2: Fair Market Rents
    print("\n2. Testing Fair Market Rents...")
    result = hud.get_fair_market_rents('90001', 2024)
    print(f"   ZIP Code: {result['zip_code']}")
    print(f"   2-bedroom FMR: ${result['fmr']['2_bedroom']:,}")
    print(f"   4-bedroom FMR: ${result['fmr']['4_bedroom']:,}")
    print(f"   Source: {result.get('source', 'real_data')}")

    # Test 3: LIHTC Projects
    print("\n3. Testing LIHTC Projects...")
    result = hud.get_lihtc_projects('CA', 'Los Angeles')
    print(f"   Projects found: {len(result)}")
    if result:
        project = result[0]
        print(f"   Example Project: {project['project_name']}")
        print(f"   Units: {project['units']} ({project['low_income_units']} low-income)")
        print(f"   Source: {project.get('source', 'real_data')}")

    print("\n✓ HUD Service tests completed")


def test_census_service():
    """Test Census Bureau API service"""
    print("\n" + "=" * 60)
    print("Testing Census Bureau API Service")
    print("=" * 60)

    census = CensusService()

    # Test 1: Poverty Data
    print("\n1. Testing Poverty Data...")
    result = census.get_poverty_data('06', '037')  # Los Angeles County
    print(f"   State: {result['state']}")
    print(f"   County: {result['county']}")
    if result['data']:
        data = result['data'][0]
        print(f"   Total Population: {data['total_population']:,}")
        print(f"   Below Poverty: {data['below_poverty']:,}")
        print(f"   Poverty Rate: {data['poverty_rate']}%")
    print(f"   Source: {result.get('source', 'real_data')}")

    # Test 2: Median Income
    print("\n2. Testing Median Income...")
    result = census.get_median_income('06', '037')
    print(f"   State: {result['state']}")
    print(f"   County: {result['county']}")
    if result['data']:
        data = result['data'][0]
        print(f"   Median Household Income: ${data['median_household_income']:,}")
    print(f"   Source: {result.get('source', 'real_data')}")

    # Test 3: Demographic Summary
    print("\n3. Testing Demographic Summary...")
    result = census.get_demographic_summary('06', '037')
    print(f"   State: {result['state']}")
    print(f"   County: {result['county']}")
    print(f"   Year: {result['year']}")
    print(f"   Data sources combined: poverty + income")

    print("\n✓ Census Service tests completed")


def main():
    """Run all tests"""
    print("\n" + "=" * 60)
    print("Arciteq API Services Test Suite")
    print("=" * 60)
    print("\nNote: These tests use mock data unless API keys are configured.")
    print("To use real data, set HUD_API_KEY and CENSUS_API_KEY environment variables.")

    try:
        test_hud_service()
        test_census_service()

        print("\n" + "=" * 60)
        print("All tests completed successfully! ✓")
        print("=" * 60)

    except Exception as e:
        print(f"\n✗ Test failed with error: {str(e)}")
        import traceback
        traceback.print_exc()


if __name__ == '__main__':
    main()
