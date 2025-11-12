"""
Standardized Error Handling for Arciteq Backend

This module provides:
- Custom exception classes
- Standardized error responses
- Error handlers for Flask application

Author: Arciteq Team
Version: 1.0.0
"""

from flask import jsonify
import logging

logger = logging.getLogger(__name__)


class APIError(Exception):
    """Base class for API errors with standardized responses"""

    def __init__(self, message, status_code=400, payload=None):
        """
        Initialize API error

        Args:
            message: Error message
            status_code: HTTP status code
            payload: Additional error data (dict)
        """
        super().__init__()
        self.message = message
        self.status_code = status_code
        self.payload = payload

    def to_dict(self):
        """Convert error to dictionary response"""
        response = {
            'error': self.message,
            'status': self.status_code
        }
        if self.payload:
            response['details'] = self.payload
        return response


class ValidationError(APIError):
    """Raised when input validation fails"""

    def __init__(self, message, errors=None):
        super().__init__(message, status_code=400, payload={'validation_errors': errors} if errors else None)


class AuthenticationError(APIError):
    """Raised when authentication fails"""

    def __init__(self, message="Authentication required"):
        super().__init__(message, status_code=401)


class AuthorizationError(APIError):
    """Raised when user lacks permissions"""

    def __init__(self, message="Insufficient permissions"):
        super().__init__(message, status_code=403)


class NotFoundError(APIError):
    """Raised when resource not found"""

    def __init__(self, message="Resource not found"):
        super().__init__(message, status_code=404)


class ConflictError(APIError):
    """Raised when there's a conflict (e.g., duplicate resource)"""

    def __init__(self, message="Resource already exists"):
        super().__init__(message, status_code=409)


class RateLimitError(APIError):
    """Raised when rate limit exceeded"""

    def __init__(self, message="Rate limit exceeded", retry_after=None):
        payload = {'retry_after': retry_after} if retry_after else None
        super().__init__(message, status_code=429, payload=payload)


class ServerError(APIError):
    """Raised for internal server errors"""

    def __init__(self, message="Internal server error"):
        super().__init__(message, status_code=500)


def register_error_handlers(app):
    """
    Register error handlers with Flask application

    Args:
        app: Flask application instance
    """

    @app.errorhandler(APIError)
    def handle_api_error(error):
        """Handle custom API errors"""
        logger.error(f"API Error: {error.message}", extra={
            'status_code': error.status_code,
            'payload': error.payload
        })
        response = jsonify(error.to_dict())
        response.status_code = error.status_code
        return response

    @app.errorhandler(400)
    def handle_bad_request(error):
        """Handle 400 Bad Request"""
        return jsonify({
            'error': 'Bad request',
            'message': str(error),
            'status': 400
        }), 400

    @app.errorhandler(401)
    def handle_unauthorized(error):
        """Handle 401 Unauthorized"""
        return jsonify({
            'error': 'Authentication required',
            'message': 'Please provide valid authentication credentials',
            'status': 401
        }), 401

    @app.errorhandler(403)
    def handle_forbidden(error):
        """Handle 403 Forbidden"""
        return jsonify({
            'error': 'Forbidden',
            'message': 'You do not have permission to access this resource',
            'status': 403
        }), 403

    @app.errorhandler(404)
    def handle_not_found(error):
        """Handle 404 Not Found"""
        return jsonify({
            'error': 'Not found',
            'message': 'The requested resource was not found',
            'status': 404
        }), 404

    @app.errorhandler(405)
    def handle_method_not_allowed(error):
        """Handle 405 Method Not Allowed"""
        return jsonify({
            'error': 'Method not allowed',
            'message': str(error),
            'status': 405
        }), 405

    @app.errorhandler(429)
    def handle_rate_limit_exceeded(error):
        """Handle 429 Rate Limit Exceeded"""
        return jsonify({
            'error': 'Rate limit exceeded',
            'message': str(error.description) if hasattr(error, 'description') else 'Too many requests',
            'status': 429
        }), 429

    @app.errorhandler(500)
    def handle_internal_error(error):
        """Handle 500 Internal Server Error"""
        logger.error(f"Internal Server Error: {str(error)}", exc_info=True)
        return jsonify({
            'error': 'Internal server error',
            'message': 'An unexpected error occurred',
            'status': 500
        }), 500

    @app.errorhandler(Exception)
    def handle_unexpected_error(error):
        """Handle any unexpected errors"""
        logger.critical(f"Unexpected Error: {str(error)}", exc_info=True)
        return jsonify({
            'error': 'Internal server error',
            'message': 'An unexpected error occurred',
            'status': 500
        }), 500
