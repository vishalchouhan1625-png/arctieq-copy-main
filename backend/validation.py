"""
Input Validation Schemas for Arciteq Backend

This module provides validation functions for API input data.

Author: Arciteq Team
Version: 1.0.0
"""

from errors import ValidationError


def validate_project_data(data):
    """
    Validate project creation/update data

    Args:
        data: Dictionary containing project data

    Returns:
        Validated data dictionary

    Raises:
        ValidationError: If validation fails
    """
    errors = []

    # Required fields
    if 'name' not in data or not data['name']:
        errors.append('Project name is required')
    elif len(data['name']) > 200:
        errors.append('Project name must be less than 200 characters')

    # Numeric validations
    if 'total_cost' in data and data['total_cost'] is not None:
        try:
            cost = float(data['total_cost'])
            if cost < 0:
                errors.append('Total cost cannot be negative')
        except (ValueError, TypeError):
            errors.append('Total cost must be a valid number')

    if 'lihtc_amount' in data and data['lihtc_amount'] is not None:
        try:
            amount = float(data['lihtc_amount'])
            if amount < 0:
                errors.append('LIHTC amount cannot be negative')
        except (ValueError, TypeError):
            errors.append('LIHTC amount must be a valid number')

    if 'units' in data and data['units'] is not None:
        try:
            units = int(data['units'])
            if units <= 0:
                errors.append('Units must be greater than 0')
        except (ValueError, TypeError):
            errors.append('Units must be a valid integer')

    # Ratio validations (0-1)
    ratio_fields = ['community_support', 'median_income_ratio']
    for field in ratio_fields:
        if field in data and data[field] is not None:
            try:
                value = float(data[field])
                if not 0 <= value <= 1:
                    errors.append(f'{field} must be between 0 and 1')
            except (ValueError, TypeError):
                errors.append(f'{field} must be a valid number')

    if errors:
        raise ValidationError('Project validation failed', errors=errors)

    return data


def validate_webhook_data(data):
    """
    Validate webhook creation/update data

    Args:
        data: Dictionary containing webhook data

    Returns:
        Validated data dictionary

    Raises:
        ValidationError: If validation fails
    """
    errors = []

    # Required fields
    if 'name' not in data or not data['name']:
        errors.append('Webhook name is required')

    if 'url' not in data or not data['url']:
        errors.append('Webhook URL is required')
    elif not data['url'].startswith(('http://', 'https://')):
        errors.append('Webhook URL must start with http:// or https://')

    if 'events' not in data or not data['events']:
        errors.append('At least one event must be specified')
    elif not isinstance(data['events'], list):
        errors.append('Events must be a list')

    if errors:
        raise ValidationError('Webhook validation failed', errors=errors)

    return data


def validate_api_key_data(data):
    """
    Validate API key creation data

    Args:
        data: Dictionary containing API key data

    Returns:
        Validated data dictionary

    Raises:
        ValidationError: If validation fails
    """
    errors = []

    # Required fields
    if 'name' not in data or not data['name']:
        errors.append('API key name is required')
    elif len(data['name']) > 200:
        errors.append('API key name must be less than 200 characters')

    if errors:
        raise ValidationError('API key validation failed', errors=errors)

    return data


def validate_scheduled_report_data(data):
    """
    Validate scheduled report data

    Args:
        data: Dictionary containing scheduled report data

    Returns:
        Validated data dictionary

    Raises:
        ValidationError: If validation fails
    """
    errors = []

    # Required fields
    if 'name' not in data or not data['name']:
        errors.append('Report name is required')

    if 'frequency' not in data or data['frequency'] not in ['daily', 'weekly', 'monthly']:
        errors.append('Frequency must be daily, weekly, or monthly')

    if 'time' not in data or not data['time']:
        errors.append('Time is required')

    if 'metrics' not in data or not data['metrics']:
        errors.append('At least one metric must be specified')
    elif not isinstance(data['metrics'], list):
        errors.append('Metrics must be a list')

    if 'recipients' not in data or not data['recipients']:
        errors.append('At least one recipient must be specified')
    elif not isinstance(data['recipients'], list):
        errors.append('Recipients must be a list')

    if 'format' in data and data['format'] not in ['pdf', 'excel', 'csv']:
        errors.append('Format must be pdf, excel, or csv')

    if errors:
        raise ValidationError('Scheduled report validation failed', errors=errors)

    return data


def validate_organization_data(data):
    """
    Validate organization creation/update data

    Args:
        data: Dictionary containing organization data

    Returns:
        Validated data dictionary

    Raises:
        ValidationError: If validation fails
    """
    errors = []

    # Required fields
    if 'name' not in data or not data['name']:
        errors.append('Organization name is required')
    elif len(data['name']) > 200:
        errors.append('Organization name must be less than 200 characters')

    if 'slug' not in data or not data['slug']:
        errors.append('Organization slug is required')
    elif not data['slug'].replace('-', '').replace('_', '').isalnum():
        errors.append('Organization slug must contain only letters, numbers, hyphens, and underscores')

    if errors:
        raise ValidationError('Organization validation failed', errors=errors)

    return data
