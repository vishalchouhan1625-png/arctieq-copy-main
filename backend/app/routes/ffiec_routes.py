"""
FFIEC Banking Data API Routes

Provides endpoints for accessing FFIEC (Federal Financial Institutions
Examination Council) data including CRA performance, lending patterns,
and institution information.

Author: Arciteq Team
Version: 1.0.0
Session: 7
"""

from flask import Blueprint, request, jsonify
import sys
import os

# Add parent directory to path for imports
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

from services.ffiec_service import FFIECService

ffiec_bp = Blueprint('ffiec', __name__, url_prefix='/api/ffiec')
ffiec_service = FFIECService()


@ffiec_bp.route('/institutions', methods=['GET'])
def get_institutions():
    """
    Get list of financial institutions

    Query parameters:
        state: Optional state filter (e.g., "CA", "NY")

    Returns:
        List of institutions with basic information
    """
    try:
        state = request.args.get('state')

        result = ffiec_service.get_institution_list(state)
        return jsonify({
            'institutions': result,
            'count': len(result),
            'filtered_by_state': state if state else None
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ffiec_bp.route('/institutions/search', methods=['POST'])
def search_institutions():
    """
    Search for institutions by location

    Request body:
        {
            "city": "New York" (optional),
            "state": "NY" (optional)
        }

    Returns:
        List of matching institutions
    """
    try:
        data = request.get_json()

        if not data:
            return jsonify({'error': 'Request body is required'}), 400

        city = data.get('city')
        state = data.get('state')

        result = ffiec_service.search_institutions_by_location(city, state)
        return jsonify({
            'institutions': result,
            'count': len(result),
            'search_criteria': {
                'city': city,
                'state': state
            }
        }), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ffiec_bp.route('/cra/<institution_id>', methods=['GET'])
def get_cra_data(institution_id):
    """
    Get Community Reinvestment Act (CRA) data for an institution

    Path parameters:
        institution_id: FFIEC institution ID (RSSD ID)

    Returns:
        CRA performance data including lending, investments, and services
    """
    try:
        result = ffiec_service.get_cra_data(institution_id)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ffiec_bp.route('/lending/<institution_id>', methods=['GET'])
def get_lending_data(institution_id):
    """
    Get lending pattern data for an institution

    Path parameters:
        institution_id: FFIEC institution ID

    Query parameters:
        year: Year for data (defaults to most recent)

    Returns:
        Lending statistics including home mortgage and small business loans
    """
    try:
        year = request.args.get('year', type=int)

        result = ffiec_service.get_lending_data(institution_id, year)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ffiec_bp.route('/assessment-area/<institution_id>', methods=['GET'])
def get_assessment_area(institution_id):
    """
    Get assessment area data for an institution

    Path parameters:
        institution_id: FFIEC institution ID

    Query parameters:
        area_name: Optional assessment area name filter

    Returns:
        Assessment area information including lending and service data
    """
    try:
        area_name = request.args.get('area_name')

        result = ffiec_service.get_assessment_area_data(institution_id, area_name)
        return jsonify(result), 200

    except Exception as e:
        return jsonify({'error': str(e)}), 500


@ffiec_bp.route('/health', methods=['GET'])
def health_check():
    """
    Health check for FFIEC API integration

    Returns:
        Status of FFIEC data service configuration
    """
    data_path_exists = ffiec_service._check_data_path()

    return jsonify({
        'service': 'FFIEC Banking Data',
        'status': 'operational',
        'data_path': ffiec_service.data_path,
        'data_path_exists': data_path_exists,
        'cache_size': len(ffiec_service.cache),
        'using_mock_data': not data_path_exists
    }), 200
