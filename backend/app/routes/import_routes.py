"""
Bulk Data Import Routes
Feature: DATA-005 - Historical LIHTC data import
Session 25 - November 11, 2025

Endpoints for importing historical project data via CSV/Excel files.
Supports:
- File upload with validation
- Field mapping
- Duplicate detection
- Progress tracking
- Import summary reports
"""

from flask import Blueprint, request, jsonify, send_file
from auth import login_required
import pandas as pd
import io
import os
from datetime import datetime
from models import db, Project, OrganizationMember
from werkzeug.utils import secure_filename

import_bp = Blueprint('import', __name__)

# Allowed file extensions
ALLOWED_EXTENSIONS = {'csv', 'xlsx', 'xls'}

# Maximum file size (10 MB)
MAX_FILE_SIZE = 10 * 1024 * 1024

# Required fields for project import
REQUIRED_FIELDS = ['name', 'location']

# Optional fields with defaults
OPTIONAL_FIELDS = {
    'state': None,
    'sponsor_type': None,
    'developer_type': None,
    'total_cost': 0.0,
    'lihtc_amount': 0.0,
    'units': 0,
    'ami_targeting': None,
    'location_type': None,
    'project_size': 0,
    'developer_experience': 0,
    'funding_sources': 0,
    'community_support': 0.0,
    'median_income_ratio': 0.0
}


def allowed_file(filename):
    """Check if file extension is allowed"""
    return '.' in filename and filename.rsplit('.', 1)[1].lower() in ALLOWED_EXTENSIONS


def parse_file(file, file_type):
    """
    Parse uploaded file into pandas DataFrame

    Args:
        file: File object
        file_type: 'csv' or 'xlsx'

    Returns:
        DataFrame or None if error
    """
    try:
        if file_type == 'csv':
            # Try different encodings
            try:
                df = pd.read_csv(file, encoding='utf-8')
            except UnicodeDecodeError:
                file.seek(0)
                df = pd.read_csv(file, encoding='latin-1')
        elif file_type in ['xlsx', 'xls']:
            df = pd.read_excel(file, engine='openpyxl' if file_type == 'xlsx' else 'xlrd')
        else:
            return None

        # Strip whitespace from column names
        df.columns = df.columns.str.strip()

        return df

    except Exception as e:
        print(f"Error parsing file: {e}")
        return None


def validate_dataframe(df):
    """
    Validate DataFrame has required columns

    Returns:
        (is_valid, errors, warnings)
    """
    errors = []
    warnings = []

    # Check required fields
    df_columns_lower = [col.lower() for col in df.columns]
    for field in REQUIRED_FIELDS:
        if field.lower() not in df_columns_lower:
            errors.append(f"Missing required column: '{field}'")

    # Check for empty DataFrame
    if df.empty:
        errors.append("File is empty - no data rows found")

    # Check for completely empty rows
    empty_rows = df.isnull().all(axis=1).sum()
    if empty_rows > 0:
        warnings.append(f"{empty_rows} completely empty rows will be skipped")

    # Check for duplicate project names
    if 'name' in df.columns:
        name_col = [col for col in df.columns if col.lower() == 'name'][0]
        duplicates = df[name_col].duplicated().sum()
        if duplicates > 0:
            warnings.append(f"{duplicates} duplicate project names found in file")

    return (len(errors) == 0, errors, warnings)


@import_bp.route('/import/template', methods=['GET'])
@login_required
def download_import_template(current_user):
    """
    Download CSV template for project import

    Returns:
        CSV file with column headers and sample data
    """
    try:
        # Create sample DataFrame with all fields
        sample_data = {
            'name': ['Sample Affordable Housing Project', 'Example LIHTC Development'],
            'location': ['Los Angeles, CA', 'San Francisco, CA'],
            'state': ['CA', 'CA'],
            'sponsor_type': ['nonprofit', 'for-profit'],
            'developer_type': ['experienced', 'emerging'],
            'total_cost': [5000000, 7500000],
            'lihtc_amount': [1000000, 1500000],
            'units': [50, 75],
            'ami_targeting': ['50%', '60%'],
            'location_type': ['urban', 'urban'],
            'project_size': [50, 75],
            'developer_experience': [10, 5],
            'funding_sources': [3, 4],
            'community_support': [0.8, 0.9],
            'median_income_ratio': [0.5, 0.6]
        }

        df = pd.DataFrame(sample_data)

        # Convert to CSV
        output = io.BytesIO()
        df.to_csv(output, index=False, encoding='utf-8')
        output.seek(0)

        return send_file(
            output,
            mimetype='text/csv',
            as_attachment=True,
            download_name='arciteq_import_template.csv'
        )

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to generate import template'
        }), 500


@import_bp.route('/import/preview', methods=['POST'])
@login_required
def preview_import(current_user):
    """
    Preview imported data before committing

    Expected: multipart/form-data with 'file' field

    Returns:
        First 10 rows of data with validation results
    """
    try:
        # Check file in request
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No file provided',
                'message': 'Please upload a CSV or Excel file'
            }), 400

        file = request.files['file']

        if file.filename == '':
            return jsonify({
                'success': False,
                'error': 'Empty filename',
                'message': 'Please select a file'
            }), 400

        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': 'Invalid file type',
                'message': f'Only {", ".join(ALLOWED_EXTENSIONS)} files are allowed'
            }), 400

        # Check file size
        file.seek(0, os.SEEK_END)
        file_size = file.tell()
        file.seek(0)

        if file_size > MAX_FILE_SIZE:
            return jsonify({
                'success': False,
                'error': 'File too large',
                'message': f'Maximum file size is {MAX_FILE_SIZE / 1024 / 1024}MB'
            }), 400

        # Parse file
        file_type = file.filename.rsplit('.', 1)[1].lower()
        df = parse_file(file, file_type)

        if df is None:
            return jsonify({
                'success': False,
                'error': 'Parse error',
                'message': 'Failed to parse file. Please check format.'
            }), 400

        # Validate
        is_valid, errors, warnings = validate_dataframe(df)

        # Get preview data (first 10 rows)
        preview_df = df.head(10)

        # Convert to dict for JSON serialization
        preview_data = preview_df.to_dict('records')

        return jsonify({
            'success': True,
            'is_valid': is_valid,
            'errors': errors,
            'warnings': warnings,
            'total_rows': len(df),
            'preview_rows': len(preview_data),
            'columns': list(df.columns),
            'preview_data': preview_data,
            'message': 'File validated successfully' if is_valid else 'Validation errors found'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to preview import'
        }), 500


@import_bp.route('/import/execute', methods=['POST'])
@login_required
def execute_import(current_user):
    """
    Execute bulk import of projects

    Expected: multipart/form-data with:
        - file: CSV/Excel file
        - organization_id: Target organization
        - skip_duplicates: 'true' or 'false' (default: true)
        - field_mapping: JSON string of field mappings (optional)

    Returns:
        Import summary with success/error counts
    """
    try:
        # Get organization_id
        organization_id = request.form.get('organization_id', type=int)
        if not organization_id:
            return jsonify({
                'success': False,
                'error': 'organization_id required',
                'message': 'Please specify target organization'
            }), 400

        # Verify user is a member
        member = OrganizationMember.query.filter_by(
            user_id=current_user.id,
            organization_id=organization_id
        ).first()

        if not member:
            return jsonify({
                'success': False,
                'error': 'Access denied',
                'message': 'You are not a member of this organization'
            }), 403

        # Check file
        if 'file' not in request.files:
            return jsonify({
                'success': False,
                'error': 'No file provided'
            }), 400

        file = request.files['file']

        if not allowed_file(file.filename):
            return jsonify({
                'success': False,
                'error': 'Invalid file type'
            }), 400

        # Parse options
        skip_duplicates = request.form.get('skip_duplicates', 'true').lower() == 'true'

        # Parse file
        file_type = file.filename.rsplit('.', 1)[1].lower()
        df = parse_file(file, file_type)

        if df is None:
            return jsonify({
                'success': False,
                'error': 'Failed to parse file'
            }), 400

        # Validate
        is_valid, errors, warnings = validate_dataframe(df)

        if not is_valid:
            return jsonify({
                'success': False,
                'errors': errors,
                'warnings': warnings,
                'message': 'Validation failed'
            }), 400

        # Normalize column names to lowercase for easier matching
        df.columns = df.columns.str.lower().str.strip()

        # Import statistics
        stats = {
            'total_rows': len(df),
            'imported': 0,
            'skipped': 0,
            'errors': 0,
            'error_details': []
        }

        # Get existing project names to check for duplicates
        existing_projects = Project.query.filter_by(
            organization_id=organization_id
        ).all()
        existing_names = {p.name.lower() for p in existing_projects}

        # Import each row
        for idx, row in df.iterrows():
            try:
                # Skip empty rows
                if row.isnull().all():
                    stats['skipped'] += 1
                    continue

                # Get project name
                project_name = str(row.get('name', '')).strip()
                if not project_name:
                    stats['errors'] += 1
                    stats['error_details'].append(f"Row {idx + 2}: Missing project name")
                    continue

                # Check for duplicates
                if skip_duplicates and project_name.lower() in existing_names:
                    stats['skipped'] += 1
                    continue

                # Create project
                project_data = {
                    'name': project_name,
                    'location': str(row.get('location', '')),
                    'organization_id': organization_id,
                    'user_id': current_user.id
                }

                # Add optional fields
                for field, default in OPTIONAL_FIELDS.items():
                    value = row.get(field, default)
                    # Convert pandas NA/NaN to None
                    if pd.isna(value):
                        value = default
                    project_data[field] = value

                project = Project(**project_data)
                db.session.add(project)

                stats['imported'] += 1

            except Exception as e:
                stats['errors'] += 1
                stats['error_details'].append(f"Row {idx + 2}: {str(e)}")

        # Commit all imports
        try:
            db.session.commit()
        except Exception as e:
            db.session.rollback()
            return jsonify({
                'success': False,
                'error': 'Database error',
                'message': f'Failed to save projects: {str(e)}'
            }), 500

        return jsonify({
            'success': True,
            'stats': stats,
            'message': f"Successfully imported {stats['imported']} projects"
        })

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Import failed'
        }), 500
