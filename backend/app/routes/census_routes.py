"""
Census Bureau API Routes

This module provides endpoints for accessing Census data:
- Poverty statistics
- Median income
- Demographic summaries

Author: Arciteq Team
Version: 1.0.0
"""

from flask import Blueprint, request, jsonify
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.census_service import CensusService, STATE_FIPS_CODES

census_bp = Blueprint('census', __name__, url_prefix='/api/census')
census_service = CensusService()


@census_bp.route('/poverty', methods=['POST'])
def get_poverty_data():
    """
    Get poverty statistics for a location

    Request body:
        {
            "state": "06",  // FIPS code or state abbrev
            "county": "037" (optional)
        }

    Returns:
        Poverty data including total population and poverty rate
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        state = data.get('state')
        county = data.get('county')

        if not state:
            return jsonify({'error': 'state is required'}), 400

        # Convert state abbreviation to FIPS code if needed
        if len(state) == 2 and state.upper() in STATE_FIPS_CODES:
            state = STATE_FIPS_CODES[state.upper()]

        result = census_service.get_poverty_data(state, county)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@census_bp.route('/income', methods=['POST'])
def get_median_income():
    """
    Get median household income for a location

    Request body:
        {
            "state": "06",  // FIPS code or state abbrev
            "county": "037" (optional)
        }

    Returns:
        Median income data
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        state = data.get('state')
        county = data.get('county')

        if not state:
            return jsonify({'error': 'state is required'}), 400

        # Convert state abbreviation to FIPS code if needed
        if len(state) == 2 and state.upper() in STATE_FIPS_CODES:
            state = STATE_FIPS_CODES[state.upper()]

        result = census_service.get_median_income(state, county)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@census_bp.route('/demographic-summary', methods=['POST'])
def get_demographic_summary():
    """
    Get comprehensive demographic summary for a location

    Request body:
        {
            "state": "06",  // FIPS code or state abbrev
            "county": "037" (optional)
        }

    Returns:
        Combined poverty and income data
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        state = data.get('state')
        county = data.get('county')

        if not state:
            return jsonify({'error': 'state is required'}), 400

        # Convert state abbreviation to FIPS code if needed
        if len(state) == 2 and state.upper() in STATE_FIPS_CODES:
            state = STATE_FIPS_CODES[state.upper()]

        result = census_service.get_demographic_summary(state, county)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@census_bp.route('/state-codes', methods=['GET'])
def get_state_codes():
    """
    Get list of state FIPS codes

    Returns:
        Dictionary of state abbreviations to FIPS codes
    """
    return jsonify(STATE_FIPS_CODES), 200


@census_bp.route('/health', methods=['GET'])
def health_check():
    """
    Health check for Census API integration

    Returns:
        Status of Census API configuration
    """
    return jsonify({
        'service': 'Census Bureau API',
        'status': 'operational',
        'api_key_configured': bool(census_service.api_key),
        'base_url': census_service.base_url,
        'cache_size': len(census_service.cache)
    }), 200
