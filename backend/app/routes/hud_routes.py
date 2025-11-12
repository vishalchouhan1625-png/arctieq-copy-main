"""
HUD API Routes

This module provides endpoints for accessing HUD data:
- Income limits
- Fair market rents
- LIHTC projects

Author: Arciteq Team
Version: 1.0.0
"""

from flask import Blueprint, request, jsonify
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.hud_service import HUDService

hud_bp = Blueprint('hud', __name__, url_prefix='/api/hud')
hud_service = HUDService()


@hud_bp.route('/income-limits', methods=['POST'])
def get_income_limits():
    """
    Get income limits for a specific location

    Request body:
        {
            "state": "CA",
            "county": "Los Angeles",
            "year": 2024 (optional)
        }

    Returns:
        Income limit data including median income and limits by family size
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        state = data.get('state')
        county = data.get('county')
        year = data.get('year')

        if not state or not county:
            return jsonify({'error': 'state and county are required'}), 400

        result = hud_service.get_income_limits(state, county, year)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@hud_bp.route('/fair-market-rents', methods=['POST'])
def get_fair_market_rents():
    """
    Get fair market rents for a ZIP code

    Request body:
        {
            "zip_code": "90001",
            "year": 2024 (optional)
        }

    Returns:
        Fair market rent data by bedroom count
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        zip_code = data.get('zip_code')
        year = data.get('year')

        if not zip_code:
            return jsonify({'error': 'zip_code is required'}), 400

        result = hud_service.get_fair_market_rents(zip_code, year)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@hud_bp.route('/lihtc-projects', methods=['POST'])
def get_lihtc_projects():
    """
    Get LIHTC project data

    Request body:
        {
            "state": "CA" (optional),
            "city": "Los Angeles" (optional)
        }

    Returns:
        List of LIHTC projects
    """
    try:
        data = request.get_json() or {}

        state = data.get('state')
        city = data.get('city')

        result = hud_service.get_lihtc_projects(state, city)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@hud_bp.route('/health', methods=['GET'])
def health_check():
    """
    Health check for HUD API integration

    Returns:
        Status of HUD API configuration
    """
    return jsonify({
        'service': 'HUD API',
        'status': 'operational',
        'api_key_configured': bool(hud_service.api_key),
        'base_url': hud_service.base_url,
        'cache_size': len(hud_service.cache)
    }), 200
