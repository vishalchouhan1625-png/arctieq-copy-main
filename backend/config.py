"""
Application Configuration and Constants

This module centralizes all configuration values and magic numbers
to improve maintainability and readability.

Author: Arciteq Team
Version: 1.0.0
"""

import os


# ============================================================================
# APPLICATION SETTINGS
# ============================================================================

class AppConfig:
    """Application-wide configuration"""

    # Application name and version
    APP_NAME = 'Arciteq'
    APP_VERSION = '3.0.0'

    # Environment
    ENVIRONMENT = os.getenv('FLASK_ENV', 'development')
    IS_PRODUCTION = ENVIRONMENT == 'production'
    IS_DEVELOPMENT = ENVIRONMENT == 'development'


# ============================================================================
# DATABASE SETTINGS
# ============================================================================

class DatabaseConfig:
    """Database configuration"""

    # Connection pool settings
    POOL_SIZE = 10
    POOL_RECYCLE_SECONDS = 3600
    POOL_PRE_PING = True

    # Query settings
    PAGE_SIZE_DEFAULT = 50
    PAGE_SIZE_MAX = 100

    # Timeouts
    STATEMENT_TIMEOUT = 30000  # 30 seconds in milliseconds


# ============================================================================
# AUTHENTICATION SETTINGS
# ============================================================================

class AuthConfig:
    """Authentication and authorization settings"""

    # JWT token settings
    TOKEN_EXPIRATION_HOURS = 24
    REFRESH_TOKEN_EXPIRATION_DAYS = 30

    # Password requirements
    PASSWORD_MIN_LENGTH = 12  # NIST recommendation
    PASSWORD_REQUIRE_UPPERCASE = True
    PASSWORD_REQUIRE_LOWERCASE = True
    PASSWORD_REQUIRE_DIGIT = True
    PASSWORD_REQUIRE_SPECIAL = True

    # Session settings
    SESSION_TIMEOUT_HOURS = 24
    MAX_LOGIN_ATTEMPTS = 5
    LOCKOUT_DURATION_MINUTES = 30

    # MFA settings
    MFA_CODE_LENGTH = 6
    MFA_CODE_EXPIRATION_SECONDS = 300  # 5 minutes


# ============================================================================
# RATE LIMITING SETTINGS
# ============================================================================

class RateLimitConfig:
    """Rate limiting configuration"""

    # Default limits
    DEFAULT_PER_DAY = 1000
    DEFAULT_PER_HOUR = 100

    # Authentication endpoints (stricter)
    AUTH_REGISTER_PER_HOUR = 3
    AUTH_REGISTER_PER_DAY = 10
    AUTH_LOGIN_PER_MINUTE = 5
    AUTH_LOGIN_PER_HOUR = 20

    # API endpoints
    API_READ_PER_MINUTE = 60
    API_WRITE_PER_MINUTE = 30
    API_EXPORT_PER_HOUR = 10


# ============================================================================
# FILE UPLOAD SETTINGS
# ============================================================================

class UploadConfig:
    """File upload configuration"""

    # Size limits (in bytes)
    MAX_FILE_SIZE = 10 * 1024 * 1024  # 10 MB
    MAX_BATCH_SIZE = 50 * 1024 * 1024  # 50 MB for batch imports

    # Allowed file types
    ALLOWED_EXTENSIONS = {
        'csv', 'xlsx', 'xls', 'json', 'pdf'
    }

    # Upload directory
    UPLOAD_DIR = os.path.join(os.getcwd(), 'uploads')


# ============================================================================
# LOGGING SETTINGS
# ============================================================================

class LoggingConfig:
    """Logging configuration"""

    # Log levels
    LOG_LEVEL = os.getenv('LOG_LEVEL', 'INFO')

    # Log format
    LOG_FORMAT = '%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    DATE_FORMAT = '%Y-%m-%d %H:%M:%S'

    # Log file settings
    LOG_DIR = os.path.join(os.getcwd(), 'logs')
    LOG_FILE = 'arciteq.log'
    MAX_LOG_SIZE = 10 * 1024 * 1024  # 10 MB
    LOG_BACKUP_COUNT = 5


# ============================================================================
# CACHE SETTINGS
# ============================================================================

class CacheConfig:
    """Caching configuration"""

    # Cache timeouts (in seconds)
    SHORT_CACHE = 300  # 5 minutes
    MEDIUM_CACHE = 3600  # 1 hour
    LONG_CACHE = 86400  # 24 hours

    # HUD API cache
    HUD_CACHE_TIMEOUT = 3600  # 1 hour

    # Census API cache
    CENSUS_CACHE_TIMEOUT = 86400  # 24 hours (data changes infrequently)

    # FFIEC API cache
    FFIEC_CACHE_TIMEOUT = 3600  # 1 hour


# ============================================================================
# API SETTINGS
# ============================================================================

class APIConfig:
    """External API configuration"""

    # HUD API
    HUD_API_KEY = os.getenv('HUD_API_KEY')
    HUD_BASE_URL = 'https://www.huduser.gov/hudapi/public'
    HUD_TIMEOUT = 30  # seconds
    HUD_MAX_RETRIES = 3

    # Census Bureau API
    CENSUS_API_KEY = os.getenv('CENSUS_API_KEY')
    CENSUS_BASE_URL = 'https://api.census.gov/data'
    CENSUS_TIMEOUT = 30  # seconds

    # FFIEC API
    FFIEC_API_KEY = os.getenv('FFIEC_API_KEY')
    FFIEC_BASE_URL = 'https://cra.ffiec.gov/api'
    FFIEC_TIMEOUT = 30  # seconds


# ============================================================================
# BUSINESS LOGIC CONSTANTS
# ============================================================================

class BusinessConfig:
    """Business logic constants"""

    # EFS Algorithm weights
    EFS_FINANCIAL_WEIGHT = 0.30
    EFS_CAPACITY_WEIGHT = 0.25
    EFS_GEOGRAPHIC_WEIGHT = 0.20
    EFS_FEASIBILITY_WEIGHT = 0.15
    EFS_HISTORICAL_WEIGHT = 0.10

    # CVE Algorithm default weights
    CVE_EQUITY_WEIGHT = 0.25
    CVE_FINANCIAL_WEIGHT = 0.25
    CVE_CAPACITY_WEIGHT = 0.20
    CVE_COMMUNITY_WEIGHT = 0.15
    CVE_FEASIBILITY_WEIGHT = 0.15

    # Bias detection thresholds
    BIAS_LOW_THRESHOLD = 0.3
    BIAS_MODERATE_THRESHOLD = 0.5
    BIAS_HIGH_THRESHOLD = 0.7

    # Project validation
    MIN_PROJECT_UNITS = 1
    MAX_PROJECT_UNITS = 10000
    MIN_PROJECT_COST = 0
    MAX_PROJECT_COST = 1_000_000_000  # 1 billion


# ============================================================================
# ROLES AND PERMISSIONS
# ============================================================================

class RolesConfig:
    """Role and permission constants"""

    # System roles
    ROLE_ADMIN = 'admin'
    ROLE_MANAGER = 'manager'
    ROLE_ANALYST = 'analyst'
    ROLE_VIEWER = 'viewer'

    # Permission categories
    PERM_PROJECT_CREATE = 'project:create'
    PERM_PROJECT_READ = 'project:read'
    PERM_PROJECT_UPDATE = 'project:update'
    PERM_PROJECT_DELETE = 'project:delete'

    PERM_USER_CREATE = 'user:create'
    PERM_USER_READ = 'user:read'
    PERM_USER_UPDATE = 'user:update'
    PERM_USER_DELETE = 'user:delete'

    PERM_ROLE_CREATE = 'role:create'
    PERM_ROLE_READ = 'role:read'
    PERM_ROLE_UPDATE = 'role:update'
    PERM_ROLE_DELETE = 'role:delete'


# ============================================================================
# EMAIL SETTINGS
# ============================================================================

class EmailConfig:
    """Email configuration"""

    # SMTP settings
    SMTP_HOST = os.getenv('SMTP_HOST', 'smtp.gmail.com')
    SMTP_PORT = int(os.getenv('SMTP_PORT', 587))
    SMTP_USERNAME = os.getenv('SMTP_USERNAME')
    SMTP_PASSWORD = os.getenv('SMTP_PASSWORD')
    SMTP_USE_TLS = True

    # Email addresses
    FROM_EMAIL = os.getenv('SMTP_FROM_EMAIL', 'noreply@arciteq.com')
    FROM_NAME = os.getenv('SMTP_FROM_NAME', 'Arciteq Platform')
    SUPPORT_EMAIL = 'support@arciteq.com'

    # Email templates
    TEMPLATE_DIR = os.path.join(os.getcwd(), 'templates', 'email')


# ============================================================================
# NOTIFICATION SETTINGS
# ============================================================================

class NotificationConfig:
    """Notification configuration"""

    # Notification types
    TYPE_EMAIL = 'email'
    TYPE_IN_APP = 'in_app'
    TYPE_BOTH = 'both'

    # Priority levels
    PRIORITY_LOW = 'low'
    PRIORITY_NORMAL = 'normal'
    PRIORITY_HIGH = 'high'
    PRIORITY_URGENT = 'urgent'

    # Retention
    NOTIFICATION_RETENTION_DAYS = 30


# ============================================================================
# ERROR MESSAGES
# ============================================================================

class ErrorMessages:
    """Standardized error messages"""

    # Authentication
    AUTH_REQUIRED = 'Authentication required'
    AUTH_INVALID = 'Invalid credentials'
    AUTH_EXPIRED = 'Your session has expired'
    AUTH_INSUFFICIENT = 'Insufficient permissions'

    # Validation
    VALIDATION_REQUIRED = 'This field is required'
    VALIDATION_INVALID = 'Invalid value provided'
    VALIDATION_TOO_LONG = 'Value exceeds maximum length'
    VALIDATION_TOO_SHORT = 'Value is below minimum length'

    # Resources
    RESOURCE_NOT_FOUND = 'Resource not found'
    RESOURCE_EXISTS = 'Resource already exists'
    RESOURCE_DELETED = 'Resource has been deleted'

    # Server
    SERVER_ERROR = 'An internal server error occurred'
    SERVICE_UNAVAILABLE = 'Service temporarily unavailable'


# ============================================================================
# SUCCESS MESSAGES
# ============================================================================

class SuccessMessages:
    """Standardized success messages"""

    # CRUD operations
    CREATED = 'Resource created successfully'
    UPDATED = 'Resource updated successfully'
    DELETED = 'Resource deleted successfully'

    # Authentication
    LOGIN_SUCCESS = 'Login successful'
    LOGOUT_SUCCESS = 'Logout successful'
    REGISTER_SUCCESS = 'Registration successful'

    # Operations
    OPERATION_SUCCESS = 'Operation completed successfully'
    EXPORT_SUCCESS = 'Export completed successfully'
    IMPORT_SUCCESS = 'Import completed successfully'


# ============================================================================
# HTTP STATUS CODES
# ============================================================================

class StatusCodes:
    """HTTP status code constants"""

    # Success
    OK = 200
    CREATED = 201
    ACCEPTED = 202
    NO_CONTENT = 204

    # Client errors
    BAD_REQUEST = 400
    UNAUTHORIZED = 401
    FORBIDDEN = 403
    NOT_FOUND = 404
    METHOD_NOT_ALLOWED = 405
    CONFLICT = 409
    UNPROCESSABLE_ENTITY = 422
    TOO_MANY_REQUESTS = 429

    # Server errors
    INTERNAL_SERVER_ERROR = 500
    SERVICE_UNAVAILABLE = 503
