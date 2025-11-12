# Arciteq Authentication & Authorization Documentation

## Overview

Arciteq implements a comprehensive authentication and role-based access control (RBAC) system to secure the platform and manage user permissions effectively.

**Completed Features:**
- **AUTH-002:** User Registration and Onboarding
- **AUTH-005:** Role-Based Access Control (RBAC)

**Completion Date:** November 9, 2025

---

## Architecture

### Technology Stack
- **JWT (JSON Web Tokens):** Token-based authentication with 24-hour expiration
- **BCrypt:** Password hashing via Werkzeug's security utilities
- **Flask Decorators:** `@login_required`, `@role_required()`, `@permission_required()`
- **PostgreSQL:** User, role, and permission storage
- **SQLAlchemy ORM:** Database models and relationships

### Database Models

#### User Model
Stores user account information and authentication credentials.

**Fields:**
- `id`: Primary key
- `email`: Unique email address (indexed)
- `password_hash`: BCrypt-hashed password
- `first_name`, `last_name`: User's name
- `organization`: User's organization
- `job_title`: User's role in their organization
- `phone`: Contact number
- `is_active`: Account status (active/inactive)
- `is_verified`: Email verification status
- `verification_token`: Token for email verification
- `created_at`, `updated_at`, `last_login`: Timestamps

**Relationships:**
- Many-to-many with `Role` through `UserRole` association table

**Methods:**
- `set_password(password)`: Hash and store password
- `check_password(password)`: Verify password against hash
- `has_role(role_name)`: Check if user has a specific role
- `has_permission(permission_name)`: Check if user has a specific permission
- `to_dict(include_roles=False)`: Convert to JSON-serializable dict

#### Role Model
Defines user roles with associated permissions.

**Fields:**
- `id`: Primary key
- `name`: Unique role name (e.g., 'admin', 'manager')
- `description`: Role description
- `is_system_role`: If true, role cannot be deleted
- `created_at`, `updated_at`: Timestamps

**Relationships:**
- Many-to-many with `Permission` through `RolePermission` association table
- Many-to-many with `User` through `UserRole` association table

**Default Roles:**
1. **admin**: Full system access (21 permissions)
2. **manager**: Project management with limited admin rights (15 permissions)
3. **analyst**: Data analysis and read permissions (5 permissions)
4. **viewer**: Read-only access (3 permissions)

#### Permission Model
Defines granular permissions for resources and actions.

**Fields:**
- `id`: Primary key
- `name`: Unique permission name (format: `resource:action`)
- `description`: Permission description
- `resource`: Resource type (e.g., 'project', 'user', 'webhook')
- `action`: Action type (e.g., 'create', 'read', 'update', 'delete')
- `created_at`: Timestamp

**Permission Categories:**
- **project**: create, read, update, delete (4 permissions)
- **analysis**: run, view (2 permissions)
- **export**: create (1 permission)
- **webhook**: create, read, update, delete (4 permissions)
- **user**: create, read, update, delete (4 permissions)
- **role**: create, read, update, delete (4 permissions)
- **audit**: read (1 permission)
- **system**: admin (1 permission)

**Total:** 21 permissions

#### UserRole Association Table
Many-to-many relationship between users and roles.

**Fields:**
- `id`: Primary key
- `user_id`: Foreign key to `users.id`
- `role_id`: Foreign key to `roles.id`
- `assigned_at`: Timestamp of role assignment
- `assigned_by`: Foreign key to `users.id` (who assigned the role)

#### RolePermission Association Table
Many-to-many relationship between roles and permissions.

**Fields:**
- `id`: Primary key
- `role_id`: Foreign key to `roles.id`
- `permission_id`: Foreign key to `permissions.id`

---

## Authentication Flow

### 1. User Registration

**Endpoint:** `POST /api/auth/register`

**Rate Limit:** 5 requests per hour

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123",
  "first_name": "John",
  "last_name": "Doe",
  "organization": "Example Corp",
  "job_title": "Housing Analyst",
  "phone": "+1234567890"
}
```

**Password Requirements:**
- Minimum 8 characters
- At least one uppercase letter
- At least one lowercase letter
- At least one number

**Email Validation:**
- Must match regex: `^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$`

**Response:**
```json
{
  "message": "User registered successfully",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "organization": "Example Corp",
    "job_title": "Housing Analyst",
    "phone": "+1234567890",
    "is_active": true,
    "is_verified": false,
    "created_at": "2025-11-09T12:00:00.000000",
    "last_login": null,
    "roles": ["viewer"],
    "permissions": ["project:read", "analysis:view", "webhook:read"]
  }
}
```

**Default Behavior:**
- New users automatically receive the **viewer** role (read-only access)
- JWT token is generated with 24-hour expiration
- Password is hashed using BCrypt before storage

**Error Responses:**
- `400`: Invalid email format, weak password, or missing required fields
- `409`: Email already registered
- `500`: Server error

### 2. User Login

**Endpoint:** `POST /api/auth/login`

**Rate Limit:** 10 requests per hour

**Request Body:**
```json
{
  "email": "user@example.com",
  "password": "SecurePassword123"
}
```

**Response:**
```json
{
  "message": "Login successful",
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "organization": "Example Corp",
    "is_active": true,
    "is_verified": false,
    "last_login": "2025-11-09T12:30:00.000000",
    "roles": ["viewer"],
    "permissions": ["project:read", "analysis:view", "webhook:read"]
  }
}
```

**Error Responses:**
- `400`: Missing email or password
- `401`: Invalid credentials
- `403`: Account is inactive
- `500`: Server error

### 3. Token Usage

**JWT Token Structure:**
```json
{
  "user_id": 1,
  "exp": 1762703929,  // Expiration timestamp (24 hours from issuance)
  "iat": 1762617529   // Issued at timestamp
}
```

**Authorization Header:**
```
Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...
```

**Token Validation:**
- Automatically performed by `@login_required` decorator
- Checks token signature against `SECRET_KEY`
- Verifies expiration time
- Ensures user account is active

---

## Authorization (RBAC)

### Role Hierarchy

```
┌─────────────────────────────────────────────────────────┐
│                         ADMIN                           │
│              (21 permissions - full access)             │
├─────────────────────────────────────────────────────────┤
│                        MANAGER                          │
│      (15 permissions - project management + limited     │
│                      admin rights)                      │
├─────────────────────────────────────────────────────────┤
│                        ANALYST                          │
│    (5 permissions - read + analysis + export only)      │
├─────────────────────────────────────────────────────────┤
│                         VIEWER                          │
│             (3 permissions - read-only)                 │
└─────────────────────────────────────────────────────────┘
```

### Role Permissions Matrix

| Permission | Admin | Manager | Analyst | Viewer |
|------------|-------|---------|---------|--------|
| **Projects** |
| project:create | ✅ | ✅ | ❌ | ❌ |
| project:read | ✅ | ✅ | ✅ | ✅ |
| project:update | ✅ | ✅ | ❌ | ❌ |
| project:delete | ✅ | ✅ | ❌ | ❌ |
| **Analysis** |
| analysis:run | ✅ | ✅ | ✅ | ❌ |
| analysis:view | ✅ | ✅ | ✅ | ✅ |
| **Export** |
| export:create | ✅ | ✅ | ✅ | ❌ |
| **Webhooks** |
| webhook:create | ✅ | ✅ | ❌ | ❌ |
| webhook:read | ✅ | ✅ | ✅ | ✅ |
| webhook:update | ✅ | ✅ | ❌ | ❌ |
| webhook:delete | ✅ | ✅ | ❌ | ❌ |
| **Users** |
| user:create | ✅ | ❌ | ❌ | ❌ |
| user:read | ✅ | ✅ | ❌ | ❌ |
| user:update | ✅ | ✅ | ❌ | ❌ |
| user:delete | ✅ | ❌ | ❌ | ❌ |
| **Roles** |
| role:create | ✅ | ❌ | ❌ | ❌ |
| role:read | ✅ | ✅ | ❌ | ❌ |
| role:update | ✅ | ❌ | ❌ | ❌ |
| role:delete | ✅ | ❌ | ❌ | ❌ |
| **Audit** |
| audit:read | ✅ | ✅ | ❌ | ❌ |
| **System** |
| system:admin | ✅ | ❌ | ❌ | ❌ |

### Protection Decorators

#### @login_required
Requires valid JWT token. Injects `current_user` into function parameters.

**Usage:**
```python
@app.route('/api/protected')
@login_required
def protected_route(current_user):
    return jsonify({'message': f'Hello {current_user.email}'})
```

**Error Response:**
```json
{
  "error": "Authentication required",
  "message": "Please provide a valid authentication token"
}
```
**Status Code:** 401

#### @role_required(*role_names)
Requires user to have at least one of the specified roles.

**Usage:**
```python
@app.route('/api/admin')
@role_required('admin')
def admin_only(current_user):
    return jsonify({'message': 'Admin access granted'})

@app.route('/api/management')
@role_required('admin', 'manager')
def management_route(current_user):
    return jsonify({'message': 'Management access granted'})
```

**Error Response:**
```json
{
  "error": "Insufficient permissions",
  "message": "This endpoint requires one of the following roles: admin, manager"
}
```
**Status Code:** 403

#### @permission_required(*permission_names)
Requires user to have at least one of the specified permissions.

**Usage:**
```python
@app.route('/api/projects/create')
@permission_required('project:create')
def create_project(current_user):
    return jsonify({'message': 'Project created'})

@app.route('/api/users/delete')
@permission_required('user:delete', 'system:admin')
def delete_user(current_user):
    return jsonify({'message': 'User deleted'})
```

**Error Response:**
```json
{
  "error": "Insufficient permissions",
  "message": "This endpoint requires one of the following permissions: project:create"
}
```
**Status Code:** 403

---

## API Endpoints

### Authentication Endpoints

#### Get Current User
**Endpoint:** `GET /api/auth/me`
**Protection:** `@login_required`

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "organization": "Example Corp",
    "job_title": "Housing Analyst",
    "phone": "+1234567890",
    "is_active": true,
    "is_verified": false,
    "created_at": "2025-11-09T12:00:00.000000",
    "last_login": "2025-11-09T12:30:00.000000",
    "roles": ["viewer"],
    "permissions": ["project:read", "analysis:view", "webhook:read"]
  }
}
```

### User Management Endpoints

#### List All Users
**Endpoint:** `GET /api/users`
**Protection:** `@permission_required('user:read')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "users": [
    {
      "id": 1,
      "email": "user@example.com",
      "first_name": "John",
      "last_name": "Doe",
      "organization": "Example Corp",
      "is_active": true,
      "roles": ["viewer"],
      "permissions": ["project:read", "analysis:view", "webhook:read"]
    }
  ],
  "total": 1
}
```

#### Get User Details
**Endpoint:** `GET /api/users/<user_id>`
**Protection:** `@permission_required('user:read')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "user": {
    "id": 1,
    "email": "user@example.com",
    "first_name": "John",
    "last_name": "Doe",
    "organization": "Example Corp",
    "job_title": "Housing Analyst",
    "phone": "+1234567890",
    "is_active": true,
    "is_verified": false,
    "created_at": "2025-11-09T12:00:00.000000",
    "last_login": "2025-11-09T12:30:00.000000",
    "roles": ["viewer"],
    "permissions": ["project:read", "analysis:view", "webhook:read"]
  }
}
```

#### Update User
**Endpoint:** `PUT /api/users/<user_id>`
**Protection:** `@permission_required('user:update')`
**Allowed Roles:** admin, manager

**Request Body:**
```json
{
  "first_name": "Jane",
  "last_name": "Smith",
  "organization": "New Corp",
  "job_title": "Senior Analyst",
  "phone": "+9876543210",
  "is_active": true
}
```

**Response:**
```json
{
  "message": "User updated successfully",
  "user": { ... }
}
```

#### Delete User
**Endpoint:** `DELETE /api/users/<user_id>`
**Protection:** `@permission_required('user:delete')`
**Allowed Roles:** admin

**Security:**
- Users cannot delete their own account (prevents lockout)

**Response:**
```json
{
  "message": "User deleted successfully"
}
```

**Error Response (self-deletion):**
```json
{
  "error": "Cannot delete your own account"
}
```

#### Assign Role to User
**Endpoint:** `POST /api/users/<user_id>/roles`
**Protection:** `@permission_required('user:update')`
**Allowed Roles:** admin, manager

**Request Body:**
```json
{
  "role": "manager"
}
```

**Response:**
```json
{
  "message": "Role manager assigned successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "roles": ["viewer", "manager"],
    "permissions": [...]
  }
}
```

**Behavior:**
- Users can have multiple roles
- Permissions are cumulative (union of all role permissions)

#### Remove Role from User
**Endpoint:** `DELETE /api/users/<user_id>/roles/<role_id>`
**Protection:** `@permission_required('user:update')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "message": "Role removed successfully",
  "user": {
    "id": 1,
    "email": "user@example.com",
    "roles": ["viewer"],
    "permissions": [...]
  }
}
```

### Role Management Endpoints

#### List All Roles
**Endpoint:** `GET /api/roles`
**Protection:** `@permission_required('role:read')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "roles": [
    {
      "id": 1,
      "name": "admin",
      "description": "Full system administrator",
      "is_system_role": true,
      "created_at": "2025-11-09T10:00:00.000000",
      "permissions": [
        "project:create", "project:read", "project:update", "project:delete",
        "analysis:run", "analysis:view", "export:create",
        "webhook:create", "webhook:read", "webhook:update", "webhook:delete",
        "user:create", "user:read", "user:update", "user:delete",
        "role:create", "role:read", "role:update", "role:delete",
        "audit:read", "system:admin"
      ]
    },
    {
      "id": 2,
      "name": "manager",
      "description": "Project manager with limited admin rights",
      "is_system_role": true,
      "created_at": "2025-11-09T10:00:00.000000",
      "permissions": [
        "project:create", "project:read", "project:update", "project:delete",
        "analysis:run", "analysis:view", "export:create",
        "webhook:create", "webhook:read", "webhook:update", "webhook:delete",
        "user:read", "user:update", "role:read", "audit:read"
      ]
    },
    {
      "id": 3,
      "name": "analyst",
      "description": "Data analyst with read and analysis permissions",
      "is_system_role": true,
      "created_at": "2025-11-09T10:00:00.000000",
      "permissions": [
        "project:read", "analysis:run", "analysis:view",
        "export:create", "webhook:read"
      ]
    },
    {
      "id": 4,
      "name": "viewer",
      "description": "Read-only access",
      "is_system_role": true,
      "created_at": "2025-11-09T10:00:00.000000",
      "permissions": [
        "project:read", "analysis:view", "webhook:read"
      ]
    }
  ],
  "total": 4
}
```

#### Get Role Details
**Endpoint:** `GET /api/roles/<role_id>`
**Protection:** `@permission_required('role:read')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "role": {
    "id": 1,
    "name": "admin",
    "description": "Full system administrator",
    "is_system_role": true,
    "created_at": "2025-11-09T10:00:00.000000",
    "permissions": [...]
  }
}
```

#### List All Permissions
**Endpoint:** `GET /api/permissions`
**Protection:** `@permission_required('role:read')`
**Allowed Roles:** admin, manager

**Response:**
```json
{
  "permissions": [
    {
      "id": 1,
      "name": "project:create",
      "description": "Create new projects",
      "resource": "project",
      "action": "create"
    },
    {
      "id": 2,
      "name": "project:read",
      "description": "View projects",
      "resource": "project",
      "action": "read"
    },
    ...
  ],
  "total": 21
}
```

---

## Security Best Practices

### Password Security
- **BCrypt Hashing:** All passwords hashed using BCrypt with salt
- **No Plain Text Storage:** Passwords never stored in plain text
- **Strong Password Policy:** Enforced at registration and updates
- **Password Validation:** Checked server-side before storage

### Token Security
- **Short Expiration:** 24-hour token lifetime reduces exposure window
- **Secure Secret Key:** Uses `SECRET_KEY` from environment variables
- **HTTPS Required:** Should be enforced in production
- **Token Rotation:** Users must re-login after 24 hours

### Permission Security
- **Principle of Least Privilege:** New users start with viewer role
- **Granular Permissions:** 21 fine-grained permissions for precise control
- **Non-Deletable System Roles:** Core roles protected from accidental deletion
- **Self-Deletion Prevention:** Users cannot delete their own accounts

### Rate Limiting
- **Registration:** 5 requests/hour (prevents abuse)
- **Login:** 10 requests/hour (prevents brute force)
- **Redis-backed:** Uses Redis for distributed rate limiting

---

## Database Initialization

### Initial Setup

Run the initialization script to create tables and load defaults:

```bash
# Standard initialization
docker compose exec backend python init_db.py

# Drop existing tables and recreate (DESTRUCTIVE)
docker compose exec backend python init_db.py --drop

# Load sample projects for testing
docker compose exec backend python init_db.py --samples
```

### What Gets Created

1. **Database Tables:**
   - users
   - roles
   - permissions
   - user_roles (association)
   - role_permissions (association)

2. **Default Roles:**
   - admin (21 permissions)
   - manager (15 permissions)
   - analyst (5 permissions)
   - viewer (3 permissions)

3. **Default Permissions:**
   - 21 permissions across 7 resource types

### Database Schema

```
users                       roles
├── id (PK)                ├── id (PK)
├── email (unique)         ├── name (unique)
├── password_hash          ├── description
├── first_name             ├── is_system_role
├── last_name              ├── created_at
├── organization           └── updated_at
├── job_title                   │
├── phone                       │
├── is_active                   │
├── is_verified                 │
├── verification_token          │
├── created_at                  │
├── updated_at                  │
└── last_login                  │
      │                         │
      │                         │
      ├─────────────────────────┤
      │                         │
      ▼                         ▼
user_roles              role_permissions
├── id (PK)            ├── id (PK)
├── user_id (FK)       ├── role_id (FK)
├── role_id (FK)       └── permission_id (FK)
├── assigned_at
└── assigned_by (FK)
                              │
                              │
                              ▼
                        permissions
                        ├── id (PK)
                        ├── name (unique)
                        ├── description
                        ├── resource
                        ├── action
                        └── created_at
```

---

## Testing

### Test Results (November 9, 2025)

All authentication and authorization features tested successfully:

✅ **User Registration**
- Email validation working
- Password strength validation working
- Duplicate email detection working
- Default viewer role assignment working
- JWT token generation working

✅ **User Login**
- Credential validation working
- JWT token issuance working
- Last login timestamp update working
- Invalid credentials rejection working

✅ **Token Authentication**
- Bearer token validation working
- Token expiration handling working
- User lookup from token working
- Protected endpoint access working
- Missing token rejection working

✅ **Role-Based Access Control**
- Viewer role restrictions working (denied user:read)
- Admin role permissions working (allowed user:read)
- Manager role permissions working (allowed user:update)
- Multiple roles per user working
- Cumulative permissions working

✅ **User Management**
- List users working (admin/manager only)
- Get user details working
- Update user working
- Delete user working
- Self-deletion prevention working
- Role assignment working
- Role removal working

✅ **Role Management**
- List roles working
- Get role details working
- List permissions working
- All 4 default roles loaded correctly
- All 21 permissions loaded correctly

### Test Accounts Created

1. **test@arciteq.com** (viewer role)
2. **admin@arciteq.com** (viewer + manager roles)
3. **superadmin@arciteq.com** (viewer + admin roles)

---

## Future Enhancements

### Planned Features (Next Cycle)

1. **AUTH-003: Password Reset and Recovery**
   - Email-based password reset
   - Temporary reset tokens
   - Password change history

2. **AUTH-004: Multi-Factor Authentication (MFA)**
   - TOTP-based 2FA
   - SMS backup codes
   - Recovery codes

3. **AUTH-006: Organization/Tenant Management**
   - Multi-tenant support
   - Organization-level isolation
   - Tenant-specific roles

4. **AUTH-007: User Profile Management**
   - Avatar upload
   - Notification preferences
   - API key generation

5. **AUTH-008: Session Management**
   - Active session tracking
   - Remote logout
   - Concurrent session limits

### Technical Improvements

1. **Token Refresh:** Implement refresh tokens for seamless re-authentication
2. **Email Verification:** Add email verification workflow
3. **Audit Logging:** Log all authentication and authorization events
4. **OAuth Integration:** Support Google/Microsoft/GitHub OAuth
5. **API Keys:** Allow service accounts with API key authentication

---

## Troubleshooting

### Common Issues

#### 1. "Authentication required" despite providing token

**Cause:** Token expired, invalid, or malformed

**Solution:**
- Check token expiration (24-hour lifetime)
- Verify Authorization header format: `Bearer <token>`
- Ensure token is not truncated or modified
- Re-login to get a new token

#### 2. "Insufficient permissions" error

**Cause:** User's role doesn't have required permission

**Solution:**
- Check user's roles: `GET /api/auth/me`
- Verify role permissions: `GET /api/roles/<role_id>`
- Ask admin to assign appropriate role

#### 3. "Role name required" when assigning roles

**Cause:** Using wrong JSON field name

**Solution:**
- Use `"role": "role_name"` not `"role_id": 1`
- Example: `{"role": "manager"}`

#### 4. "Email already registered"

**Cause:** Email address already exists in database

**Solution:**
- Use different email address
- Or login with existing credentials

#### 5. Password validation errors

**Cause:** Password doesn't meet requirements

**Solution:**
- Ensure password has:
  - At least 8 characters
  - At least one uppercase letter
  - At least one lowercase letter
  - At least one number

### Debug Commands

```bash
# Check backend logs
docker compose logs backend --tail=50 -f

# Check database users
docker compose exec -T db psql -U arciteq -d arciteq -c "SELECT id, email, is_active FROM users;"

# Check user roles
docker compose exec -T db psql -U arciteq -d arciteq -c "SELECT u.email, r.name FROM users u JOIN user_roles ur ON u.id = ur.user_id JOIN roles r ON ur.role_id = r.id;"

# Check role permissions
docker compose exec -T db psql -U arciteq -d arciteq -c "SELECT r.name, p.name FROM roles r JOIN role_permissions rp ON r.id = rp.role_id JOIN permissions p ON rp.permission_id = p.id ORDER BY r.name, p.name;"

# Verify JWT secret is set
docker compose exec backend printenv SECRET_KEY
```

---

## Support

For issues or questions:
- GitHub Issues: https://github.com/anthropics/arciteq/issues
- Documentation: https://docs.arciteq.com
- Email: support@arciteq.com

---

**Document Version:** 1.0
**Last Updated:** November 9, 2025
**Authors:** Arciteq Development Team
