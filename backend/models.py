"""
Database Models for Arciteq Backend

This module defines all SQLAlchemy models for the Arciteq platform:
- Projects and analysis results
- Webhooks and delivery logs
- CVE custom weight presets
- API request audit logs

Author: Arciteq Team
Version: 1.0.0
"""

from flask_sqlalchemy import SQLAlchemy
from datetime import datetime
import json
from werkzeug.security import generate_password_hash, check_password_hash

db = SQLAlchemy()


# ============================================================================
# AUTHENTICATION & AUTHORIZATION MODELS (Features: AUTH-002, AUTH-005)
# ============================================================================

class User(db.Model):
    """Model for user accounts"""
    __tablename__ = 'users'

    id = db.Column(db.Integer, primary_key=True)
    email = db.Column(db.String(255), unique=True, nullable=False, index=True)
    password_hash = db.Column(db.String(255), nullable=False)
    first_name = db.Column(db.String(100))
    last_name = db.Column(db.String(100))
    organization = db.Column(db.String(200))
    job_title = db.Column(db.String(100))
    phone = db.Column(db.String(20))

    # Account status
    is_active = db.Column(db.Boolean, default=True)
    is_verified = db.Column(db.Boolean, default=False)
    verification_token = db.Column(db.String(255))

    # MFA (Multi-Factor Authentication) - Feature AUTH-004
    mfa_enabled = db.Column(db.Boolean, default=False)
    mfa_secret = db.Column(db.String(32))  # Base32 encoded secret for TOTP
    mfa_backup_codes = db.Column(db.Text)  # JSON array of backup codes

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)
    last_login = db.Column(db.DateTime)

    # Relationships
    roles = db.relationship('UserRole', foreign_keys='UserRole.user_id', back_populates='user', cascade='all, delete-orphan')

    def set_password(self, password):
        """Hash and set the user's password"""
        self.password_hash = generate_password_hash(password)

    def check_password(self, password):
        """Check if the provided password matches the hash"""
        return check_password_hash(self.password_hash, password)

    def has_role(self, role_name):
        """Check if user has a specific role"""
        return any(ur.role.name == role_name for ur in self.roles)

    def has_permission(self, permission_name):
        """Check if user has a specific permission"""
        for user_role in self.roles:
            if any(rp.permission.name == permission_name for rp in user_role.role.permissions):
                return True
        return False

    def to_dict(self, include_roles=False):
        """Convert user to dictionary"""
        result = {
            'id': self.id,
            'email': self.email,
            'first_name': self.first_name,
            'last_name': self.last_name,
            'organization': self.organization,
            'job_title': self.job_title,
            'phone': self.phone,
            'is_active': self.is_active,
            'is_verified': self.is_verified,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'last_login': self.last_login.isoformat() if self.last_login else None
        }

        if include_roles:
            result['roles'] = [ur.role.name for ur in self.roles]
            result['permissions'] = list(set(
                rp.permission.name for ur in self.roles for rp in ur.role.permissions
            ))

        return result


class Role(db.Model):
    """Model for user roles"""
    __tablename__ = 'roles'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(50), unique=True, nullable=False)
    description = db.Column(db.String(255))
    is_system_role = db.Column(db.Boolean, default=False)  # Cannot be deleted

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    permissions = db.relationship('RolePermission', back_populates='role', cascade='all, delete-orphan')
    users = db.relationship('UserRole', back_populates='role', cascade='all, delete-orphan')

    def to_dict(self, include_permissions=False):
        """Convert role to dictionary"""
        result = {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'is_system_role': self.is_system_role,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

        if include_permissions:
            result['permissions'] = [rp.permission.name for rp in self.permissions]

        return result


class Permission(db.Model):
    """Model for permissions"""
    __tablename__ = 'permissions'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), unique=True, nullable=False)
    description = db.Column(db.String(255))
    resource = db.Column(db.String(50))  # e.g., 'project', 'user', 'webhook'
    action = db.Column(db.String(50))    # e.g., 'create', 'read', 'update', 'delete'

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    roles = db.relationship('RolePermission', back_populates='permission', cascade='all, delete-orphan')

    def to_dict(self):
        """Convert permission to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'resource': self.resource,
            'action': self.action
        }


class UserRole(db.Model):
    """Association table for users and roles"""
    __tablename__ = 'user_roles'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    role_id = db.Column(db.Integer, db.ForeignKey('roles.id'), nullable=False)
    assigned_at = db.Column(db.DateTime, default=datetime.utcnow)
    assigned_by = db.Column(db.Integer, db.ForeignKey('users.id'))

    # Relationships
    user = db.relationship('User', foreign_keys=[user_id], back_populates='roles')
    role = db.relationship('Role', foreign_keys=[role_id], back_populates='users')
    assigner = db.relationship('User', foreign_keys=[assigned_by])


class RolePermission(db.Model):
    """Association table for roles and permissions"""
    __tablename__ = 'role_permissions'

    id = db.Column(db.Integer, primary_key=True)
    role_id = db.Column(db.Integer, db.ForeignKey('roles.id'), nullable=False)
    permission_id = db.Column(db.Integer, db.ForeignKey('permissions.id'), nullable=False)

    # Relationships
    role = db.relationship('Role', back_populates='permissions')
    permission = db.relationship('Permission', back_populates='roles')


# ============================================================================
# EXISTING MODELS (Projects, Webhooks, CVE Presets, Audit Logs)
# ============================================================================


class Project(db.Model):
    """Model for storing LIHTC project data"""
    __tablename__ = 'projects'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    location = db.Column(db.String(200))
    state = db.Column(db.String(2))
    sponsor_type = db.Column(db.String(100))
    developer_type = db.Column(db.String(100))
    total_cost = db.Column(db.Float)
    lihtc_amount = db.Column(db.Float)
    units = db.Column(db.Integer)
    ami_targeting = db.Column(db.String(50))
    location_type = db.Column(db.String(50))
    project_size = db.Column(db.Integer)
    developer_experience = db.Column(db.Integer)
    funding_sources = db.Column(db.Integer)
    community_support = db.Column(db.Float)
    median_income_ratio = db.Column(db.Float)

    # Multi-tenant organization support - Session 24
    organization_id = db.Column(db.Integer, db.ForeignKey('organizations.id', ondelete='CASCADE'), nullable=False, index=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id', ondelete='SET NULL'), index=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    analyses = db.relationship('ProjectAnalysis', back_populates='project', cascade='all, delete-orphan')
    organization = db.relationship('Organization', backref='projects')
    user = db.relationship('User', backref='created_projects')

    def to_dict(self):
        """Convert project to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'location': self.location,
            'state': self.state,
            'sponsor_type': self.sponsor_type,
            'developer_type': self.developer_type,
            'total_cost': self.total_cost,
            'lihtc_amount': self.lihtc_amount,
            'units': self.units,
            'ami_targeting': self.ami_targeting,
            'location_type': self.location_type,
            'project_size': self.project_size,
            'developer_experience': self.developer_experience,
            'funding_sources': self.funding_sources,
            'community_support': self.community_support,
            'median_income_ratio': self.median_income_ratio,
            'organization_id': self.organization_id,
            'user_id': self.user_id,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class ProjectAnalysis(db.Model):
    """Model for storing EFS and CVE analysis results"""
    __tablename__ = 'project_analyses'

    id = db.Column(db.Integer, primary_key=True)
    project_id = db.Column(db.Integer, db.ForeignKey('projects.id'), nullable=False)

    # EFS Scores
    efs_score = db.Column(db.Float)
    friction_level = db.Column(db.String(50))
    financial_structure_score = db.Column(db.Float)
    organizational_capacity_score = db.Column(db.Float)
    geographic_equity_score = db.Column(db.Float)
    project_feasibility_score = db.Column(db.Float)
    historical_bias_score = db.Column(db.Float)

    # CVE Scores
    cve_score = db.Column(db.Float)
    equity_score = db.Column(db.Float)
    financial_strength = db.Column(db.Float)
    organizational_capacity = db.Column(db.Float)
    community_impact = db.Column(db.Float)
    project_feasibility = db.Column(db.Float)

    # Analysis metadata
    analysis_type = db.Column(db.String(50))  # 'efs', 'cve', 'both'
    recommendations = db.Column(db.Text)  # JSON string

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    project = db.relationship('Project', back_populates='analyses')

    def to_dict(self):
        """Convert analysis to dictionary"""
        result = {
            'id': self.id,
            'project_id': self.project_id,
            'analysis_type': self.analysis_type,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

        if self.efs_score is not None:
            result['efs'] = {
                'score': self.efs_score,
                'friction_level': self.friction_level,
                'dimensions': {
                    'financial_structure': self.financial_structure_score,
                    'organizational_capacity': self.organizational_capacity_score,
                    'geographic_equity': self.geographic_equity_score,
                    'project_feasibility': self.project_feasibility_score,
                    'historical_bias': self.historical_bias_score
                }
            }

        if self.cve_score is not None:
            result['cve'] = {
                'score': self.cve_score,
                'equity_score': self.equity_score,
                'financial_strength': self.financial_strength,
                'organizational_capacity': self.organizational_capacity,
                'community_impact': self.community_impact,
                'project_feasibility': self.project_feasibility
            }

        if self.recommendations:
            result['recommendations'] = json.loads(self.recommendations)

        return result


class Webhook(db.Model):
    """Model for storing webhook registrations"""
    __tablename__ = 'webhooks'

    id = db.Column(db.Integer, primary_key=True)
    webhook_id = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(200), nullable=False)
    url = db.Column(db.String(500), nullable=False)
    events = db.Column(db.Text, nullable=False)  # JSON array of event types
    active = db.Column(db.Boolean, default=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    logs = db.relationship('WebhookLog', back_populates='webhook', cascade='all, delete-orphan')

    def to_dict(self):
        """Convert webhook to dictionary"""
        return {
            'id': self.webhook_id,
            'name': self.name,
            'url': self.url,
            'events': json.loads(self.events) if isinstance(self.events, str) else self.events,
            'active': self.active,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class APIKey(db.Model):
    """Model for storing API keys for programmatic access (Feature: API-008)"""
    __tablename__ = 'api_keys'

    id = db.Column(db.Integer, primary_key=True)

    # User context
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)

    # Key details
    key_hash = db.Column(db.String(255), unique=True, nullable=False, index=True)  # SHA256 hash of the key
    prefix = db.Column(db.String(20), nullable=False)  # First 8 chars for identification (e.g., "arc_1234")
    name = db.Column(db.String(200), nullable=False)  # User-friendly name
    description = db.Column(db.Text)  # Optional description

    # Key status and lifecycle
    is_active = db.Column(db.Boolean, default=True, index=True)
    last_used_at = db.Column(db.DateTime)
    expires_at = db.Column(db.DateTime)  # Optional expiration

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    user = db.relationship('User', foreign_keys=[user_id], backref='api_keys')

    def to_dict(self, include_full_key=False):
        """Convert API key to dictionary"""
        result = {
            'id': self.id,
            'user_id': self.user_id,
            'prefix': self.prefix,
            'name': self.name,
            'description': self.description,
            'is_active': self.is_active,
            'last_used_at': self.last_used_at.isoformat() if self.last_used_at else None,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

        # Never include the hash in the response
        # Only include full key during creation (passed separately)

        return result

    def is_expired(self):
        """Check if the API key is expired"""
        if not self.expires_at:
            return False
        return datetime.utcnow() > self.expires_at

    def is_valid(self):
        """Check if the API key is valid (active and not expired)"""
        return self.is_active and not self.is_expired()


class WebhookLog(db.Model):
    """Model for storing webhook delivery logs"""
    __tablename__ = 'webhook_logs'

    id = db.Column(db.Integer, primary_key=True)
    webhook_id = db.Column(db.Integer, db.ForeignKey('webhooks.id'), nullable=False)
    event_type = db.Column(db.String(100), nullable=False)
    status = db.Column(db.String(50), nullable=False)  # 'success', 'failed'
    response_code = db.Column(db.Integer)
    response_time_ms = db.Column(db.Integer)
    error_message = db.Column(db.Text)
    payload = db.Column(db.Text)  # JSON payload sent

    # Timestamp
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    webhook = db.relationship('Webhook', back_populates='logs')

    def to_dict(self):
        """Convert webhook log to dictionary"""
        result = {
            'id': self.id,
            'webhook_id': self.webhook.webhook_id if self.webhook else None,
            'event_type': self.event_type,
            'status': self.status,
            'timestamp': self.created_at.isoformat() if self.created_at else None
        }

        if self.response_code:
            result['response_code'] = self.response_code
        if self.response_time_ms:
            result['response_time_ms'] = self.response_time_ms
        if self.error_message:
            result['error'] = self.error_message

        return result


class CVEWeightPreset(db.Model):
    """Model for storing custom CVE weight presets"""
    __tablename__ = 'cve_weight_presets'

    id = db.Column(db.Integer, primary_key=True)
    preset_id = db.Column(db.String(100), unique=True, nullable=False)
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)

    # Weights
    equity_score = db.Column(db.Float, nullable=False)
    financial_strength = db.Column(db.Float, nullable=False)
    organizational_capacity = db.Column(db.Float, nullable=False)
    community_impact = db.Column(db.Float, nullable=False)
    project_feasibility = db.Column(db.Float, nullable=False)

    # Metadata
    is_default = db.Column(db.Boolean, default=False)
    created_by = db.Column(db.String(200))  # Future: user ID

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    def to_dict(self):
        """Convert preset to dictionary"""
        return {
            'id': self.preset_id,
            'name': self.name,
            'description': self.description,
            'weights': {
                'equity_score': self.equity_score,
                'financial_strength': self.financial_strength,
                'organizational_capacity': self.organizational_capacity,
                'community_impact': self.community_impact,
                'project_feasibility': self.project_feasibility
            },
            'is_default': self.is_default,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }


class AuditLog(db.Model):
    """Model for storing API request audit logs"""
    __tablename__ = 'audit_logs'

    id = db.Column(db.Integer, primary_key=True)

    # Request details
    method = db.Column(db.String(10), nullable=False)
    endpoint = db.Column(db.String(500), nullable=False)
    ip_address = db.Column(db.String(45))  # IPv6 support
    user_agent = db.Column(db.String(500))

    # Request/Response data
    request_data = db.Column(db.Text)  # JSON request body
    response_status = db.Column(db.Integer)
    response_time_ms = db.Column(db.Integer)

    # Error tracking
    error_message = db.Column(db.Text)

    # User context (for future authentication)
    user_id = db.Column(db.String(100))

    # Timestamp
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    def to_dict(self):
        """Convert audit log to dictionary"""
        result = {
            'id': self.id,
            'method': self.method,
            'endpoint': self.endpoint,
            'ip_address': self.ip_address,
            'response_status': self.response_status,
            'response_time_ms': self.response_time_ms,
            'timestamp': self.created_at.isoformat() if self.created_at else None
        }

        if self.error_message:
            result['error'] = self.error_message
        if self.user_id:
            result['user_id'] = self.user_id

        return result


class UserActionLog(db.Model):
    """Model for storing user action audit logs (Feature: AUTH-009)"""
    __tablename__ = 'user_action_logs'

    id = db.Column(db.Integer, primary_key=True)

    # User context
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)
    user_email = db.Column(db.String(255))  # Denormalized for easier querying

    # Action details
    action_type = db.Column(db.String(50), nullable=False, index=True)  # 'login', 'logout', 'create', 'update', 'delete'
    resource_type = db.Column(db.String(50))  # 'user', 'role', 'project', 'webhook', etc.
    resource_id = db.Column(db.String(100))  # ID of the resource affected
    description = db.Column(db.Text)  # Human-readable description

    # Request context
    ip_address = db.Column(db.String(45))
    user_agent = db.Column(db.String(500))
    endpoint = db.Column(db.String(500))

    # Extra data (renamed from metadata to avoid SQLAlchemy reserved word)
    extra_data = db.Column(db.Text)  # JSON data for additional context
    success = db.Column(db.Boolean, default=True)
    error_message = db.Column(db.Text)

    # Timestamp
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    # Relationship
    user = db.relationship('User', foreign_keys=[user_id], backref='action_logs')

    def to_dict(self):
        """Convert user action log to dictionary"""
        result = {
            'id': self.id,
            'user_id': self.user_id,
            'user_email': self.user_email,
            'action_type': self.action_type,
            'resource_type': self.resource_type,
            'resource_id': self.resource_id,
            'description': self.description,
            'ip_address': self.ip_address,
            'endpoint': self.endpoint,
            'success': self.success,
            'timestamp': self.created_at.isoformat() if self.created_at else None
        }

        if self.extra_data:
            try:
                result['metadata'] = json.loads(self.extra_data)
            except:
                result['metadata'] = self.extra_data

        if self.error_message:
            result['error'] = self.error_message

        return result


class Notification(db.Model):
    """Model for storing user notifications (Features: NOTIF-001, NOTIF-002)"""
    __tablename__ = 'notifications'

    id = db.Column(db.Integer, primary_key=True)

    # User context
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, index=True)

    # Notification details
    type = db.Column(db.String(50), nullable=False, index=True)  # 'email', 'in_app', 'both'
    category = db.Column(db.String(50), nullable=False)  # 'analysis_complete', 'user_action', 'system_alert', etc.
    title = db.Column(db.String(200), nullable=False)
    message = db.Column(db.Text, nullable=False)

    # Additional data
    action_url = db.Column(db.String(500))  # Optional URL for action button
    action_text = db.Column(db.String(100))  # Text for action button
    priority = db.Column(db.String(20), default='normal')  # 'low', 'normal', 'high', 'urgent'

    # Status tracking
    is_read = db.Column(db.Boolean, default=False, index=True)
    read_at = db.Column(db.DateTime)

    # Email tracking (for email notifications)
    email_sent = db.Column(db.Boolean, default=False)
    email_sent_at = db.Column(db.DateTime)
    email_error = db.Column(db.Text)

    # Metadata
    extra_data = db.Column(db.Text)  # JSON for additional context

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)
    expires_at = db.Column(db.DateTime)  # Optional expiration for temporary notifications

    # Relationship
    user = db.relationship('User', foreign_keys=[user_id], backref='notifications')

    def to_dict(self):
        """Convert notification to dictionary"""
        result = {
            'id': self.id,
            'user_id': self.user_id,
            'type': self.type,
            'category': self.category,
            'title': self.title,
            'message': self.message,
            'action_url': self.action_url,
            'action_text': self.action_text,
            'priority': self.priority,
            'is_read': self.is_read,
            'read_at': self.read_at.isoformat() if self.read_at else None,
            'email_sent': self.email_sent,
            'email_sent_at': self.email_sent_at.isoformat() if self.email_sent_at else None,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'expires_at': self.expires_at.isoformat() if self.expires_at else None
        }

        if self.extra_data:
            try:
                result['metadata'] = json.loads(self.extra_data)
            except:
                result['metadata'] = self.extra_data

        return result

    def mark_as_read(self):
        """Mark notification as read"""
        self.is_read = True
        self.read_at = datetime.utcnow()


class NotificationPreference(db.Model):
    """Model for storing user notification preferences (Feature: NOTIF-002)"""
    __tablename__ = 'notification_preferences'

    id = db.Column(db.Integer, primary_key=True)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False, unique=True, index=True)

    # Global notification toggles
    email_notifications = db.Column(db.Boolean, default=True)
    push_notifications = db.Column(db.Boolean, default=False)
    in_app_notifications = db.Column(db.Boolean, default=True)

    # Category-specific preferences (stored as JSON)
    notification_types = db.Column(db.Text)  # JSON: {'analysis_complete': {'email': True, ...}, ...}

    # Quiet hours settings (stored as JSON)
    quiet_hours = db.Column(db.Text)  # JSON: {'enabled': True, 'start': '22:00', 'end': '08:00', 'timezone': 'UTC'}

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    user = db.relationship('User', foreign_keys=[user_id], backref='notification_preferences')

    def to_dict(self):
        """Convert preferences to dictionary"""
        result = {
            'user_id': self.user_id,
            'email_notifications': self.email_notifications,
            'push_notifications': self.push_notifications,
            'in_app_notifications': self.in_app_notifications,
            'notification_types': json.loads(self.notification_types) if self.notification_types else {},
            'quiet_hours': json.loads(self.quiet_hours) if self.quiet_hours else {},
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }
        return result


class ScheduledReport(db.Model):
    """Model for storing scheduled report configurations (Feature: REPORT-002)"""
    __tablename__ = 'scheduled_reports'

    id = db.Column(db.Integer, primary_key=True)

    # Report configuration
    name = db.Column(db.String(200), nullable=False)
    description = db.Column(db.Text)

    # Schedule configuration
    frequency = db.Column(db.String(20), nullable=False)  # 'daily', 'weekly', 'monthly'
    day = db.Column(db.String(20))  # Day of week (for weekly) or day of month (for monthly)
    time = db.Column(db.String(10), nullable=False)  # Time in HH:MM format
    timezone = db.Column(db.String(50), default='UTC')

    # Report content
    metrics = db.Column(db.Text, nullable=False)  # JSON array of metrics to include
    filters = db.Column(db.Text)  # JSON object of filters to apply
    format = db.Column(db.String(20), default='pdf')  # 'pdf', 'excel', 'csv'

    # Recipients
    recipients = db.Column(db.Text, nullable=False)  # JSON array of email addresses

    # Status
    active = db.Column(db.Boolean, default=True, index=True)
    last_run = db.Column(db.DateTime)
    next_run = db.Column(db.DateTime, index=True)
    last_status = db.Column(db.String(50))  # 'success', 'failed', 'pending'
    last_error = db.Column(db.Text)

    # Metadata
    created_by = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationship
    creator = db.relationship('User', foreign_keys=[created_by], backref='scheduled_reports')

    def to_dict(self):
        """Convert scheduled report to dictionary"""
        return {
            'id': self.id,
            'name': self.name,
            'description': self.description,
            'frequency': self.frequency,
            'day': self.day,
            'time': self.time,
            'timezone': self.timezone,
            'metrics': json.loads(self.metrics) if self.metrics else [],
            'filters': json.loads(self.filters) if self.filters else {},
            'format': self.format,
            'recipients': json.loads(self.recipients) if self.recipients else [],
            'active': self.active,
            'last_run': self.last_run.isoformat() if self.last_run else None,
            'next_run': self.next_run.isoformat() if self.next_run else None,
            'last_status': self.last_status,
            'created_by': self.created_by,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }


class PerformanceMetric(db.Model):
    """Model for tracking endpoint performance metrics (Feature: PERF-001)"""
    __tablename__ = 'performance_metrics'

    id = db.Column(db.Integer, primary_key=True)

    # Request details
    endpoint = db.Column(db.String(500), nullable=False, index=True)
    method = db.Column(db.String(10), nullable=False)

    # Performance metrics
    response_time = db.Column(db.Float, nullable=False)  # in seconds
    cpu_time = db.Column(db.Float)  # CPU time in seconds
    memory_usage = db.Column(db.Integer)  # Memory in bytes

    # Database metrics
    db_query_count = db.Column(db.Integer, default=0)
    db_query_time = db.Column(db.Float, default=0.0)  # Total DB time in seconds

    # Response details
    status_code = db.Column(db.Integer, nullable=False)
    response_size = db.Column(db.Integer)  # Response size in bytes

    # User context
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), index=True)
    ip_address = db.Column(db.String(45))

    # Metadata
    extra_data = db.Column(db.Text)  # JSON with additional metrics
    created_at = db.Column(db.DateTime, default=datetime.utcnow, index=True)

    user = db.relationship('User', foreign_keys=[user_id], backref='performance_metrics')

    def to_dict(self):
        """Convert to dictionary"""
        result = {
            'id': self.id,
            'endpoint': self.endpoint,
            'method': self.method,
            'response_time': self.response_time,
            'cpu_time': self.cpu_time,
            'memory_usage': self.memory_usage,
            'db_query_count': self.db_query_count,
            'db_query_time': self.db_query_time,
            'status_code': self.status_code,
            'response_size': self.response_size,
            'user_id': self.user_id,
            'ip_address': self.ip_address,
            'created_at': self.created_at.isoformat() if self.created_at else None
        }

        if self.extra_data:
            try:
                result['extra_data'] = json.loads(self.extra_data)
            except:
                result['extra_data'] = self.extra_data

        return result


# ============================================================================
# ORGANIZATION MODELS (Feature: AUTH-006 - Multi-Tenant Management)
# ============================================================================

class Organization(db.Model):
    """Model for organizations/tenants"""
    __tablename__ = 'organizations'

    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(200), nullable=False)
    slug = db.Column(db.String(100), unique=True, nullable=False, index=True)
    description = db.Column(db.Text)

    # Organization settings (stored as JSON)
    settings = db.Column(db.Text)  # JSON object with custom settings

    # Subscription/plan info
    plan = db.Column(db.String(50), default='free')  # free, basic, pro, enterprise
    max_users = db.Column(db.Integer, default=5)
    max_projects = db.Column(db.Integer, default=100)

    # Status
    is_active = db.Column(db.Boolean, default=True)

    # Timestamps
    created_at = db.Column(db.DateTime, default=datetime.utcnow)
    updated_at = db.Column(db.DateTime, default=datetime.utcnow, onupdate=datetime.utcnow)

    # Relationships
    members = db.relationship('OrganizationMember', back_populates='organization', cascade='all, delete-orphan')

    def to_dict(self, include_members=False):
        """Convert organization to dictionary"""
        result = {
            'id': self.id,
            'name': self.name,
            'slug': self.slug,
            'description': self.description,
            'plan': self.plan,
            'max_users': self.max_users,
            'max_projects': self.max_projects,
            'is_active': self.is_active,
            'created_at': self.created_at.isoformat() if self.created_at else None,
            'updated_at': self.updated_at.isoformat() if self.updated_at else None
        }

        if self.settings:
            try:
                result['settings'] = json.loads(self.settings)
            except:
                result['settings'] = {}
        else:
            result['settings'] = {}

        if include_members:
            result['members'] = [m.to_dict() for m in self.members]
            result['member_count'] = len(self.members)

        return result


class OrganizationMember(db.Model):
    """Model for organization membership (many-to-many relationship)"""
    __tablename__ = 'organization_members'

    id = db.Column(db.Integer, primary_key=True)
    organization_id = db.Column(db.Integer, db.ForeignKey('organizations.id'), nullable=False)
    user_id = db.Column(db.Integer, db.ForeignKey('users.id'), nullable=False)

    # Role within the organization
    role = db.Column(db.String(50), default='member')  # owner, admin, member, viewer

    # Custom permissions for this user in this org (stored as JSON array)
    permissions = db.Column(db.Text)  # JSON array of permission strings

    # Timestamps
    joined_at = db.Column(db.DateTime, default=datetime.utcnow)

    # Relationships
    organization = db.relationship('Organization', back_populates='members')
    user = db.relationship('User', backref='organization_memberships')

    # Composite unique constraint
    __table_args__ = (
        db.UniqueConstraint('organization_id', 'user_id', name='unique_org_user'),
    )

    def to_dict(self, include_user=False, include_org=False):
        """Convert membership to dictionary"""
        result = {
            'id': self.id,
            'organization_id': self.organization_id,
            'user_id': self.user_id,
            'role': self.role,
            'joined_at': self.joined_at.isoformat() if self.joined_at else None
        }

        if self.permissions:
            try:
                result['permissions'] = json.loads(self.permissions)
            except:
                result['permissions'] = []
        else:
            result['permissions'] = []

        if include_user and self.user:
            result['user'] = {
                'id': self.user.id,
                'email': self.user.email,
                'first_name': self.user.first_name,
                'last_name': self.user.last_name
            }

        if include_org and self.organization:
            result['organization'] = self.organization.to_dict()

        return result
