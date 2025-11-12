"""
Logging Configuration for Arciteq Backend

Provides structured logging with:
- Multiple log levels
- File rotation
- Console and file handlers
- Request ID tracking
- Performance logging

Author: Arciteq Team
Version: 1.0.0
"""

import logging
import logging.handlers
import os
import sys
from datetime import datetime
from config import LoggingConfig


def setup_logging(app):
    """
    Configure comprehensive logging for the application

    Args:
        app: Flask application instance
    """
    # Create logs directory if it doesn't exist
    os.makedirs(LoggingConfig.LOG_DIR, exist_ok=True)

    # Get log level from config
    log_level = getattr(logging, LoggingConfig.LOG_LEVEL.upper(), logging.INFO)

    # Create formatters
    detailed_formatter = logging.Formatter(
        '%(asctime)s - %(name)s - %(levelname)s - [%(filename)s:%(lineno)d] - %(message)s',
        datefmt=LoggingConfig.DATE_FORMAT
    )

    simple_formatter = logging.Formatter(
        '%(asctime)s - %(levelname)s - %(message)s',
        datefmt=LoggingConfig.DATE_FORMAT
    )

    # Configure root logger
    root_logger = logging.getLogger()
    root_logger.setLevel(log_level)

    # Remove existing handlers
    root_logger.handlers = []

    # Console handler (for development)
    console_handler = logging.StreamHandler(sys.stdout)
    console_handler.setLevel(log_level)
    console_handler.setFormatter(simple_formatter)
    root_logger.addHandler(console_handler)

    # File handler with rotation
    log_file_path = os.path.join(LoggingConfig.LOG_DIR, LoggingConfig.LOG_FILE)
    file_handler = logging.handlers.RotatingFileHandler(
        log_file_path,
        maxBytes=LoggingConfig.MAX_LOG_SIZE,
        backupCount=LoggingConfig.LOG_BACKUP_COUNT
    )
    file_handler.setLevel(log_level)
    file_handler.setFormatter(detailed_formatter)
    root_logger.addHandler(file_handler)

    # Error file handler (separate file for errors)
    error_log_path = os.path.join(LoggingConfig.LOG_DIR, 'errors.log')
    error_handler = logging.handlers.RotatingFileHandler(
        error_log_path,
        maxBytes=LoggingConfig.MAX_LOG_SIZE,
        backupCount=LoggingConfig.LOG_BACKUP_COUNT
    )
    error_handler.setLevel(logging.ERROR)
    error_handler.setFormatter(detailed_formatter)
    root_logger.addHandler(error_handler)

    # Configure Flask app logger
    app.logger.setLevel(log_level)

    # Suppress verbose third-party loggers
    logging.getLogger('werkzeug').setLevel(logging.WARNING)
    logging.getLogger('sqlalchemy.engine').setLevel(logging.WARNING)
    logging.getLogger('socketio').setLevel(logging.WARNING)
    logging.getLogger('engineio').setLevel(logging.WARNING)

    app.logger.info(f'Logging configured - Level: {LoggingConfig.LOG_LEVEL}')
    app.logger.info(f'Log files location: {LoggingConfig.LOG_DIR}')


class PerformanceLogger:
    """Logger for performance metrics"""

    def __init__(self):
        self.logger = logging.getLogger('performance')

    def log_query(self, query, duration_ms):
        """Log database query performance"""
        if duration_ms > 1000:  # Slow query threshold
            self.logger.warning(f'Slow query ({duration_ms}ms): {query[:200]}')
        else:
            self.logger.debug(f'Query ({duration_ms}ms): {query[:200]}')

    def log_request(self, method, endpoint, duration_ms, status_code):
        """Log HTTP request performance"""
        if duration_ms > 5000:  # Slow request threshold
            self.logger.warning(
                f'Slow request: {method} {endpoint} - {duration_ms}ms - Status: {status_code}'
            )
        else:
            self.logger.info(
                f'{method} {endpoint} - {duration_ms}ms - Status: {status_code}'
            )

    def log_external_api(self, service, endpoint, duration_ms, success):
        """Log external API call performance"""
        status = 'success' if success else 'failed'
        self.logger.info(
            f'External API [{service}] {endpoint} - {duration_ms}ms - {status}'
        )


class AuditLogger:
    """Logger for audit trail"""

    def __init__(self):
        self.logger = logging.getLogger('audit')
        self._setup_audit_file_handler()

    def _setup_audit_file_handler(self):
        """Setup dedicated audit log file"""
        os.makedirs(LoggingConfig.LOG_DIR, exist_ok=True)
        audit_log_path = os.path.join(LoggingConfig.LOG_DIR, 'audit.log')

        handler = logging.handlers.RotatingFileHandler(
            audit_log_path,
            maxBytes=LoggingConfig.MAX_LOG_SIZE,
            backupCount=LoggingConfig.LOG_BACKUP_COUNT
        )

        formatter = logging.Formatter(
            '%(asctime)s - %(message)s',
            datefmt=LoggingConfig.DATE_FORMAT
        )
        handler.setFormatter(formatter)

        self.logger.addHandler(handler)
        self.logger.setLevel(logging.INFO)

    def log_user_action(self, user_id, user_email, action, resource_type=None,
                        resource_id=None, ip_address=None, success=True):
        """Log user actions for audit trail"""
        status = 'SUCCESS' if success else 'FAILED'
        resource_info = f'{resource_type}:{resource_id}' if resource_type else 'N/A'

        self.logger.info(
            f'[{status}] User:{user_id}({user_email}) Action:{action} '
            f'Resource:{resource_info} IP:{ip_address}'
        )

    def log_auth_attempt(self, email, success, ip_address, reason=None):
        """Log authentication attempts"""
        status = 'SUCCESS' if success else 'FAILED'
        reason_str = f' - {reason}' if reason else ''

        self.logger.info(
            f'[{status}] AUTH Email:{email} IP:{ip_address}{reason_str}'
        )

    def log_permission_check(self, user_id, permission, resource, granted):
        """Log permission checks"""
        status = 'GRANTED' if granted else 'DENIED'
        self.logger.info(
            f'[{status}] PERMISSION User:{user_id} {permission} on {resource}'
        )


class SecurityLogger:
    """Logger for security events"""

    def __init__(self):
        self.logger = logging.getLogger('security')
        self._setup_security_file_handler()

    def _setup_security_file_handler(self):
        """Setup dedicated security log file"""
        os.makedirs(LoggingConfig.LOG_DIR, exist_ok=True)
        security_log_path = os.path.join(LoggingConfig.LOG_DIR, 'security.log')

        handler = logging.handlers.RotatingFileHandler(
            security_log_path,
            maxBytes=LoggingConfig.MAX_LOG_SIZE,
            backupCount=LoggingConfig.LOG_BACKUP_COUNT
        )

        formatter = logging.Formatter(
            '%(asctime)s - %(levelname)s - %(message)s',
            datefmt=LoggingConfig.DATE_FORMAT
        )
        handler.setFormatter(formatter)

        self.logger.addHandler(handler)
        self.logger.setLevel(logging.INFO)

    def log_suspicious_activity(self, event_type, description, ip_address=None,
                                 user_id=None, severity='MEDIUM'):
        """Log suspicious activity"""
        self.logger.warning(
            f'[{severity}] SUSPICIOUS: {event_type} - {description} '
            f'IP:{ip_address} User:{user_id}'
        )

    def log_rate_limit_exceeded(self, endpoint, ip_address):
        """Log rate limit violations"""
        self.logger.warning(
            f'RATE_LIMIT_EXCEEDED: {endpoint} from {ip_address}'
        )

    def log_invalid_token(self, token_type, ip_address):
        """Log invalid token attempts"""
        self.logger.warning(
            f'INVALID_TOKEN: {token_type} from {ip_address}'
        )

    def log_password_failure(self, email, ip_address, attempts):
        """Log password failures"""
        if attempts >= 5:
            self.logger.error(
                f'MULTIPLE_PASSWORD_FAILURES: {email} from {ip_address} ({attempts} attempts)'
            )
        else:
            self.logger.info(
                f'PASSWORD_FAILURE: {email} from {ip_address} (attempt {attempts})'
            )


# Global logger instances
performance_logger = PerformanceLogger()
audit_logger = AuditLogger()
security_logger = SecurityLogger()


def get_logger(name):
    """
    Get a logger instance with the given name

    Args:
        name: Logger name (usually __name__)

    Returns:
        logging.Logger instance
    """
    return logging.getLogger(name)
