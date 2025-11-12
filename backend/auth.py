"""
Authentication and Authorization Utilities

This module provides JWT token management, decorators for protected routes,
and permission checking utilities.

Features:
- JWT token generation and validation
- Password hashing and verification
- Role-based access control decorators
- Permission checking decorators

Author: Arciteq Team
Version: 1.0.0
"""

from functools import wraps
from flask import request, jsonify, current_app
from datetime import datetime, timedelta
import jwt
from models import db, User, Role, Permission, APIKey


def generate_token(user_id, expiration_hours=24):
    """
    Generate a JWT token for a user

    Args:
        user_id: User ID
        expiration_hours: Token validity in hours (default: 24)

    Returns:
        JWT token string
    """
    payload = {
        'user_id': user_id,
        'exp': datetime.utcnow() + timedelta(hours=expiration_hours),
        'iat': datetime.utcnow()
    }

    token = jwt.encode(
        payload,
        current_app.config['SECRET_KEY'],
        algorithm='HS256'
    )

    return token


def decode_token(token):
    """
    Decode and validate a JWT token

    Args:
        token: JWT token string

    Returns:
        Decoded payload dictionary or None if invalid
    """
    try:
        payload = jwt.decode(
            token,
            current_app.config['SECRET_KEY'],
            algorithms=['HS256']
        )
        return payload
    except jwt.ExpiredSignatureError:
        return None  # Token expired
    except jwt.InvalidTokenError:
        return None  # Invalid token


def get_current_user():
    """
    Get the current authenticated user from request headers

    Returns:
        User object or None
    """
    # Get token from Authorization header
    auth_header = request.headers.get('Authorization')

    if not auth_header:
        return None

    # Expected format: "Bearer <token>"
    parts = auth_header.split()

    if len(parts) != 2 or parts[0] != 'Bearer':
        return None

    token = parts[1]
    payload = decode_token(token)

    if not payload:
        return None

    user = User.query.get(payload['user_id'])

    if not user or not user.is_active:
        return None

    return user


def login_required(f):
    """
    Decorator to protect routes requiring authentication

    Usage:
        @app.route('/protected')
        @login_required
        def protected_route():
            return 'This is protected'
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user = get_current_user()

        if not user:
            return jsonify({
                'error': 'Authentication required',
                'message': 'Please provide a valid authentication token'
            }), 401

        # Add user to kwargs
        kwargs['current_user'] = user
        return f(*args, **kwargs)

    return decorated_function


# Alias for MFA and Organization routes
token_required = login_required


def role_required(*role_names):
    """
    Decorator to protect routes requiring specific roles

    Usage:
        @app.route('/admin')
        @role_required('admin')
        def admin_route(current_user):
            return 'Admin only'

        @app.route('/special')
        @role_required('admin', 'manager')
        def special_route(current_user):
            return 'Admin or Manager only'
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            user = get_current_user()

            if not user:
                return jsonify({
                    'error': 'Authentication required',
                    'message': 'Please provide a valid authentication token'
                }), 401

            # Check if user has any of the required roles
            has_role = any(user.has_role(role) for role in role_names)

            if not has_role:
                return jsonify({
                    'error': 'Insufficient permissions',
                    'message': f'This endpoint requires one of the following roles: {", ".join(role_names)}'
                }), 403

            # Add user to kwargs
            kwargs['current_user'] = user
            return f(*args, **kwargs)

        return decorated_function
    return decorator


def permission_required(*permission_names):
    """
    Decorator to protect routes requiring specific permissions

    Usage:
        @app.route('/projects/create')
        @permission_required('project:create')
        def create_project(current_user):
            return 'Can create projects'

        @app.route('/users/delete')
        @permission_required('user:delete', 'user:admin')
        def delete_user(current_user):
            return 'Can delete users'
    """
    def decorator(f):
        @wraps(f)
        def decorated_function(*args, **kwargs):
            user = get_current_user()

            if not user:
                return jsonify({
                    'error': 'Authentication required',
                    'message': 'Please provide a valid authentication token'
                }), 401

            # Check if user has any of the required permissions
            has_permission = any(user.has_permission(perm) for perm in permission_names)

            if not has_permission:
                return jsonify({
                    'error': 'Insufficient permissions',
                    'message': f'This endpoint requires one of the following permissions: {", ".join(permission_names)}'
                }), 403

            # Add user to kwargs
            kwargs['current_user'] = user
            return f(*args, **kwargs)

        return decorated_function
    return decorator


def is_admin(user):
    """
    Check if a user has admin role

    Args:
        user: User object

    Returns:
        Boolean
    """
    return user.has_role('admin')


def is_manager(user):
    """
    Check if a user has manager or admin role

    Args:
        user: User object

    Returns:
        Boolean
    """
    return user.has_role('admin') or user.has_role('manager')


def validate_password(password):
    """
    Validate password strength

    Requirements:
    - At least 8 characters
    - At least one uppercase letter
    - At least one lowercase letter
    - At least one number

    Args:
        password: Password string

    Returns:
        (valid: bool, message: str)
    """
    if len(password) < 8:
        return False, "Password must be at least 8 characters long"

    if not any(c.isupper() for c in password):
        return False, "Password must contain at least one uppercase letter"

    if not any(c.islower() for c in password):
        return False, "Password must contain at least one lowercase letter"

    if not any(c.isdigit() for c in password):
        return False, "Password must contain at least one number"

    return True, "Password is valid"


def validate_email(email):
    """
    Basic email validation

    Args:
        email: Email string

    Returns:
        Boolean
    """
    import re
    pattern = r'^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$'
    return re.match(pattern, email) is not None


def generate_api_key():
    """
    Generate a secure random API key (Feature: API-008)

    Format: arc_[32 random characters]

    Returns:
        tuple: (full_key, key_hash, prefix)
            - full_key: The complete API key to show user once
            - key_hash: SHA256 hash to store in database
            - prefix: First 12 chars for identification (arc_xxxx)
    """
    import secrets
    import hashlib

    # Generate 32 random hex characters
    random_part = secrets.token_hex(16)  # 16 bytes = 32 hex chars
    full_key = f"arc_{random_part}"

    # Generate SHA256 hash for storage
    key_hash = hashlib.sha256(full_key.encode()).hexdigest()

    # Get prefix for identification (first 12 chars: arc_xxxx)
    prefix = full_key[:12]

    return full_key, key_hash, prefix


def validate_api_key(api_key_string):
    """
    Validate an API key and return the associated user (Feature: API-008)

    Args:
        api_key_string: The API key string (arc_...)

    Returns:
        tuple: (user, api_key_obj) or (None, None) if invalid
    """
    from models import APIKey, User
    import hashlib
    from datetime import datetime

    if not api_key_string or not api_key_string.startswith('arc_'):
        return None, None

    # Hash the provided key
    key_hash = hashlib.sha256(api_key_string.encode()).hexdigest()

    # Look up the key
    api_key = APIKey.query.filter_by(key_hash=key_hash).first()

    if not api_key:
        return None, None

    # Check if key is valid (active and not expired)
    if not api_key.is_valid():
        return None, None

    # Get the user
    user = User.query.get(api_key.user_id)

    if not user or not user.is_active:
        return None, None

    # Update last_used_at
    try:
        api_key.last_used_at = datetime.utcnow()
        db.session.commit()
    except Exception as e:
        # Don't fail authentication if timestamp update fails
        import logging
        logging.getLogger(__name__).warning(f"Failed to update API key last_used_at: {str(e)}")
        db.session.rollback()

    return user, api_key


def get_current_user_or_api():
    """
    Get the current authenticated user from either JWT token or API key (Feature: API-008)

    Checks Authorization header for:
    - Bearer <jwt_token>
    - Bearer <api_key>

    Returns:
        tuple: (user, auth_type) where auth_type is 'jwt' or 'api_key'
        Returns (None, None) if authentication fails
    """
    auth_header = request.headers.get('Authorization')

    if not auth_header:
        return None, None

    parts = auth_header.split()

    if len(parts) != 2 or parts[0] != 'Bearer':
        return None, None

    token = parts[1]

    # Try API key first (starts with arc_)
    if token.startswith('arc_'):
        user, api_key = validate_api_key(token)
        if user:
            return user, 'api_key'

    # Try JWT token
    payload = decode_token(token)
    if payload:
        user = User.query.get(payload['user_id'])
        if user and user.is_active:
            return user, 'jwt'

    return None, None


def api_key_or_login_required(f):
    """
    Decorator to protect routes requiring authentication via JWT or API key (Feature: API-008)

    Usage:
        @app.route('/protected')
        @api_key_or_login_required
        def protected_route(current_user, auth_type):
            return 'This is protected'
    """
    @wraps(f)
    def decorated_function(*args, **kwargs):
        user, auth_type = get_current_user_or_api()

        if not user:
            return jsonify({
                'error': 'Authentication required',
                'message': 'Please provide a valid JWT token or API key'
            }), 401

        # Add user and auth type to kwargs
        kwargs['current_user'] = user
        kwargs['auth_type'] = auth_type
        return f(*args, **kwargs)

    return decorated_function


def log_user_action(user_id, action_type, resource_type=None, resource_id=None,
                    description=None, metadata=None, success=True, error_message=None):
    """
    Log a user action to the audit log (Feature: AUTH-009)

    Args:
        user_id: ID of the user performing the action
        action_type: Type of action ('login', 'logout', 'create', 'update', 'delete', 'view')
        resource_type: Type of resource affected (optional)
        resource_id: ID of the resource affected (optional)
        description: Human-readable description (optional)
        metadata: Additional context as dict (optional)
        success: Whether the action succeeded (default: True)
        error_message: Error message if action failed (optional)

    Returns:
        UserActionLog instance
    """
    from models import db, User, UserActionLog
    import json

    try:
        user = User.query.get(user_id)
        user_email = user.email if user else None

        # Get request context
        ip_address = request.remote_addr if request else None
        user_agent = request.headers.get('User-Agent') if request else None
        endpoint = request.path if request else None

        # Create log entry
        log_entry = UserActionLog(
            user_id=user_id,
            user_email=user_email,
            action_type=action_type,
            resource_type=resource_type,
            resource_id=str(resource_id) if resource_id else None,
            description=description,
            ip_address=ip_address,
            user_agent=user_agent,
            endpoint=endpoint,
            extra_data=json.dumps(metadata) if metadata else None,
            success=success,
            error_message=error_message
        )

        db.session.add(log_entry)
        db.session.commit()

        return log_entry

    except Exception as e:
        # Don't let logging failures break the application
        import logging
        logging.getLogger(__name__).error(f"Failed to log user action: {str(e)}", exc_info=True)
        try:
            db.session.rollback()
        except Exception as rollback_error:
            logging.getLogger(__name__).critical(f"Failed to rollback after logging error: {str(rollback_error)}")
        return None
