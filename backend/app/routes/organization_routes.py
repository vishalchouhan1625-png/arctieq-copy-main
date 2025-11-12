"""
Organization Management Routes - Feature AUTH-006

Provides multi-tenant organization functionality:
- Organization CRUD operations
- Member management (add, remove, update roles)
- Organization settings
- Data isolation by organization

Author: Arciteq Team
Version: 1.0.0
"""

from flask import Blueprint, request, jsonify
import json
import re
from models import db, User, Organization, OrganizationMember
from auth import get_current_user, token_required

org_bp = Blueprint('organizations', __name__, url_prefix='/api/organizations')


def slugify(text):
    """Convert text to URL-friendly slug"""
    text = text.lower().strip()
    text = re.sub(r'[^\w\s-]', '', text)
    text = re.sub(r'[-\s]+', '-', text)
    return text


def check_org_permission(user, org_id, required_role=None):
    """Check if user has permission to access organization"""
    membership = OrganizationMember.query.filter_by(
        organization_id=org_id,
        user_id=user.id
    ).first()

    if not membership:
        return False, "Not a member of this organization"

    if required_role:
        role_hierarchy = {'owner': 4, 'admin': 3, 'member': 2, 'viewer': 1}
        user_level = role_hierarchy.get(membership.role, 0)
        required_level = role_hierarchy.get(required_role, 0)

        if user_level < required_level:
            return False, f"Requires {required_role} role or higher"

    return True, membership


@org_bp.route('', methods=['POST'])
@token_required
def create_organization(current_user):
    """
    Create a new organization (Feature: AUTH-006)

    Request Body:
    {
        "name": "Acme Housing Authority",
        "description": "State housing agency",
        "plan": "enterprise",  # Optional: free, basic, pro, enterprise
        "max_users": 50,  # Optional
        "max_projects": 1000  # Optional
    }

    Returns:
        JSON with created organization
    """
    try:
        # current_user is provided by @token_required decorator
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        data = request.get_json()

        if not data or 'name' not in data:
            return jsonify({
                'error': 'Missing name',
                'message': 'Organization name is required'
            }), 400

        name = data['name'].strip()
        slug = slugify(name)

        # Check if slug already exists
        if Organization.query.filter_by(slug=slug).first():
            # Add unique suffix
            counter = 1
            new_slug = f"{slug}-{counter}"
            while Organization.query.filter_by(slug=new_slug).first():
                counter += 1
                new_slug = f"{slug}-{counter}"
            slug = new_slug

        # Create organization
        org = Organization(
            name=name,
            slug=slug,
            description=data.get('description'),
            plan=data.get('plan', 'free'),
            max_users=data.get('max_users', 5 if data.get('plan', 'free') == 'free' else 50),
            max_projects=data.get('max_projects', 100 if data.get('plan', 'free') == 'free' else 1000),
            settings=json.dumps(data.get('settings', {}))
        )

        db.session.add(org)
        db.session.flush()  # Get org.id

        # Add creator as owner
        membership = OrganizationMember(
            organization_id=org.id,
            user_id=user.id,
            role='owner',
            permissions=json.dumps(['*'])  # Owner has all permissions
        )

        db.session.add(membership)
        db.session.commit()

        return jsonify({
            'success': True,
            'organization': org.to_dict(include_members=True),
            'message': 'Organization created successfully'
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to create organization'
        }), 500


@org_bp.route('', methods=['GET'])
@token_required
def list_organizations(current_user):
    """
    List all organizations user belongs to (Feature: AUTH-006)

    Returns:
        JSON with list of organizations
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Get all memberships
        memberships = OrganizationMember.query.filter_by(user_id=user.id).all()

        organizations = []
        for membership in memberships:
            org_dict = membership.organization.to_dict()
            org_dict['user_role'] = membership.role
            org_dict['user_permissions'] = json.loads(membership.permissions) if membership.permissions else []
            organizations.append(org_dict)

        return jsonify({
            'success': True,
            'organizations': organizations,
            'count': len(organizations)
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to list organizations'
        }), 500


@org_bp.route('/<int:org_id>', methods=['GET'])
@token_required
def get_organization(current_user, org_id):
    """
    Get organization details (Feature: AUTH-006)

    Returns:
        JSON with organization details
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission
        has_permission, result = check_org_permission(user, org_id)
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        org = Organization.query.get(org_id)

        if not org:
            return jsonify({
                'error': 'Organization not found',
                'message': f'Organization with ID {org_id} does not exist'
            }), 404

        return jsonify({
            'success': True,
            'organization': org.to_dict(include_members=True)
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to get organization'
        }), 500


@org_bp.route('/<int:org_id>', methods=['PUT'])
@token_required
def update_organization(current_user, org_id):
    """
    Update organization details (Feature: AUTH-006)

    Request Body:
    {
        "name": "Updated Name",
        "description": "Updated description",
        "settings": {...}
    }

    Returns:
        JSON with updated organization
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission (requires admin or owner)
        has_permission, result = check_org_permission(user, org_id, required_role='admin')
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        org = Organization.query.get(org_id)

        if not org:
            return jsonify({
                'error': 'Organization not found',
                'message': f'Organization with ID {org_id} does not exist'
            }), 404

        data = request.get_json()

        # Update allowed fields
        if 'name' in data:
            org.name = data['name']
            org.slug = slugify(data['name'])

        if 'description' in data:
            org.description = data['description']

        if 'settings' in data:
            org.settings = json.dumps(data['settings'])

        # Only owners can update plan and limits
        membership = result
        if membership.role == 'owner':
            if 'plan' in data:
                org.plan = data['plan']
            if 'max_users' in data:
                org.max_users = data['max_users']
            if 'max_projects' in data:
                org.max_projects = data['max_projects']

        db.session.commit()

        return jsonify({
            'success': True,
            'organization': org.to_dict(include_members=True),
            'message': 'Organization updated successfully'
        })

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to update organization'
        }), 500


@org_bp.route('/<int:org_id>', methods=['DELETE'])
@token_required
def delete_organization(current_user, org_id):
    """
    Delete organization (Feature: AUTH-006)
    Only owners can delete organizations

    Returns:
        JSON with deletion status
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission (requires owner)
        has_permission, result = check_org_permission(user, org_id, required_role='owner')
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        org = Organization.query.get(org_id)

        if not org:
            return jsonify({
                'error': 'Organization not found',
                'message': f'Organization with ID {org_id} does not exist'
            }), 404

        org_name = org.name

        # Delete organization (cascade will handle members)
        db.session.delete(org)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': f'Organization "{org_name}" deleted successfully'
        })

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to delete organization'
        }), 500


@org_bp.route('/<int:org_id>/members', methods=['POST'])
@token_required
def add_member(current_user, org_id):
    """
    Add member to organization (Feature: AUTH-006)

    Request Body:
    {
        "email": "user@example.com",  # or "user_id": 123
        "role": "member",  # owner, admin, member, viewer
        "permissions": ["projects.read", "projects.write"]  # Optional
    }

    Returns:
        JSON with added member details
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission (requires admin or owner)
        has_permission, result = check_org_permission(user, org_id, required_role='admin')
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        data = request.get_json()

        if not data or ('email' not in data and 'user_id' not in data):
            return jsonify({
                'error': 'Missing user identifier',
                'message': 'Email or user_id is required'
            }), 400

        # Find user
        if 'email' in data:
            target_user = User.query.filter_by(email=data['email']).first()
        else:
            target_user = User.query.get(data['user_id'])

        if not target_user:
            return jsonify({
                'error': 'User not found',
                'message': 'The specified user does not exist'
            }), 404

        # Check if already a member
        existing = OrganizationMember.query.filter_by(
            organization_id=org_id,
            user_id=target_user.id
        ).first()

        if existing:
            return jsonify({
                'error': 'Already a member',
                'message': 'User is already a member of this organization'
            }), 400

        # Check member limit
        org = Organization.query.get(org_id)
        current_member_count = OrganizationMember.query.filter_by(organization_id=org_id).count()

        if current_member_count >= org.max_users:
            return jsonify({
                'error': 'Member limit reached',
                'message': f'Organization has reached its maximum of {org.max_users} users'
            }), 400

        # Create membership
        role = data.get('role', 'member')
        permissions = data.get('permissions', [])

        membership = OrganizationMember(
            organization_id=org_id,
            user_id=target_user.id,
            role=role,
            permissions=json.dumps(permissions)
        )

        db.session.add(membership)
        db.session.commit()

        return jsonify({
            'success': True,
            'member': membership.to_dict(include_user=True),
            'message': f'User {target_user.email} added to organization'
        }), 201

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to add member'
        }), 500


@org_bp.route('/<int:org_id>/members/<int:user_id>', methods=['DELETE'])
@token_required
def remove_member(current_user, org_id, user_id):
    """
    Remove member from organization (Feature: AUTH-006)

    Returns:
        JSON with removal status
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission (requires admin or owner, or self-removal)
        is_self = (user.id == user_id)

        if not is_self:
            has_permission, result = check_org_permission(user, org_id, required_role='admin')
            if not has_permission:
                return jsonify({
                    'error': 'Access denied',
                    'message': result
                }), 403

        # Find membership
        membership = OrganizationMember.query.filter_by(
            organization_id=org_id,
            user_id=user_id
        ).first()

        if not membership:
            return jsonify({
                'error': 'Membership not found',
                'message': 'User is not a member of this organization'
            }), 404

        # Prevent removing the last owner
        if membership.role == 'owner':
            owner_count = OrganizationMember.query.filter_by(
                organization_id=org_id,
                role='owner'
            ).count()

            if owner_count <= 1:
                return jsonify({
                    'error': 'Cannot remove last owner',
                    'message': 'Organization must have at least one owner'
                }), 400

        # Remove membership
        db.session.delete(membership)
        db.session.commit()

        return jsonify({
            'success': True,
            'message': 'Member removed from organization'
        })

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to remove member'
        }), 500


@org_bp.route('/<int:org_id>/members/<int:user_id>', methods=['PUT'])
@token_required
def update_member(current_user, org_id, user_id):
    """
    Update member role/permissions (Feature: AUTH-006)

    Request Body:
    {
        "role": "admin",
        "permissions": ["projects.read", "projects.write"]
    }

    Returns:
        JSON with updated member details
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission (requires admin or owner)
        has_permission, result = check_org_permission(user, org_id, required_role='admin')
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        # Find membership
        membership = OrganizationMember.query.filter_by(
            organization_id=org_id,
            user_id=user_id
        ).first()

        if not membership:
            return jsonify({
                'error': 'Membership not found',
                'message': 'User is not a member of this organization'
            }), 404

        data = request.get_json()

        # Update role
        if 'role' in data:
            # Prevent changing the last owner's role
            if membership.role == 'owner' and data['role'] != 'owner':
                owner_count = OrganizationMember.query.filter_by(
                    organization_id=org_id,
                    role='owner'
                ).count()

                if owner_count <= 1:
                    return jsonify({
                        'error': 'Cannot change last owner role',
                        'message': 'Organization must have at least one owner'
                    }), 400

            membership.role = data['role']

        # Update permissions
        if 'permissions' in data:
            membership.permissions = json.dumps(data['permissions'])

        db.session.commit()

        return jsonify({
            'success': True,
            'member': membership.to_dict(include_user=True),
            'message': 'Member updated successfully'
        })

    except Exception as e:
        db.session.rollback()
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to update member'
        }), 500


@org_bp.route('/<int:org_id>/members', methods=['GET'])
@token_required
def list_members(current_user, org_id):
    """
    List organization members (Feature: AUTH-006)

    Returns:
        JSON with list of members
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Check permission
        has_permission, result = check_org_permission(user, org_id)
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        # Get all members
        members = OrganizationMember.query.filter_by(organization_id=org_id).all()

        return jsonify({
            'success': True,
            'members': [m.to_dict(include_user=True) for m in members],
            'count': len(members)
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to list members'
        }), 500


@org_bp.route('/organizations/<int:org_id>/projects', methods=['GET'])
@token_required
def get_organization_projects(user, org_id):
    """
    Get all projects for a specific organization

    Access: Members (any role)

    Returns:
        200: List of projects with pagination
        403: User not a member
        404: Organization not found
        500: Server error
    """
    try:
        # Check permission
        has_permission, result = check_org_permission(user, org_id)
        if not has_permission:
            return jsonify({
                'error': 'Access denied',
                'message': result
            }), 403

        from models import Project

        # Get pagination parameters
        page = request.args.get('page', 1, type=int)
        per_page = request.args.get('per_page', 50, type=int)

        # Get filters
        state = request.args.get('state', None)
        search = request.args.get('search', None)

        # Build query
        query = Project.query.filter_by(organization_id=org_id)

        if state:
            query = query.filter_by(state=state)

        if search:
            query = query.filter(Project.name.ilike(f'%{search}%'))

        # Order by most recent first
        query = query.order_by(Project.created_at.desc())

        # Get total count
        total = query.count()

        # Paginate
        projects = query.limit(per_page).offset((page - 1) * per_page).all()

        return jsonify({
            'success': True,
            'projects': [p.to_dict() for p in projects],
            'pagination': {
                'page': page,
                'per_page': per_page,
                'total': total,
                'pages': (total + per_page - 1) // per_page
            }
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to get organization projects'
        }), 500
