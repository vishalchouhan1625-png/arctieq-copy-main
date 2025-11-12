"""
Database Initialization Script for Arciteq

This script initializes the PostgreSQL database with:
- All required tables
- Default CVE weight presets
- Initial sample data (optional)

Usage:
    python init_db.py

Author: Arciteq Team
Version: 1.0.0
"""

import os
import json
from datetime import datetime
from app import app
from models import db, Project, CVEWeightPreset, Role, Permission, RolePermission, UserActionLog, APIKey, Notification, PerformanceMetric

# Default CVE weight presets
DEFAULT_PRESETS = {
    'balanced': {
        'name': 'Balanced (Default)',
        'description': 'Equal consideration of all criteria',
        'weights': {
            'equity_score': 0.20,
            'financial_strength': 0.25,
            'organizational_capacity': 0.20,
            'community_impact': 0.15,
            'project_feasibility': 0.20
        }
    },
    'equity_focused': {
        'name': 'Equity Focused',
        'description': 'Prioritizes equity and community impact',
        'weights': {
            'equity_score': 0.35,
            'financial_strength': 0.15,
            'organizational_capacity': 0.15,
            'community_impact': 0.20,
            'project_feasibility': 0.15
        }
    },
    'financial_priority': {
        'name': 'Financial Priority',
        'description': 'Emphasizes financial strength and feasibility',
        'weights': {
            'equity_score': 0.10,
            'financial_strength': 0.35,
            'organizational_capacity': 0.15,
            'community_impact': 0.10,
            'project_feasibility': 0.30
        }
    },
    'capacity_building': {
        'name': 'Capacity Building',
        'description': 'Prioritizes organizational capacity and community impact',
        'weights': {
            'equity_score': 0.10,
            'financial_strength': 0.15,
            'organizational_capacity': 0.35,
            'community_impact': 0.25,
            'project_feasibility': 0.15
        }
    },
    'community_first': {
        'name': 'Community First',
        'description': 'Maximizes community impact and equity',
        'weights': {
            'equity_score': 0.25,
            'financial_strength': 0.15,
            'organizational_capacity': 0.15,
            'community_impact': 0.30,
            'project_feasibility': 0.15
        }
    }
}


def init_database(drop_existing=False):
    """
    Initialize the database with all tables and default data

    Args:
        drop_existing: If True, drops all existing tables first
    """
    with app.app_context():
        print("Initializing Arciteq database...")

        if drop_existing:
            print("Dropping existing tables...")
            db.drop_all()

        print("Creating tables...")
        db.create_all()

        print("Loading default CVE weight presets...")
        load_default_presets()

        print("Loading default roles and permissions...")
        load_default_roles_and_permissions()

        print("Database initialization complete!")
        print(f"Tables created: {db.metadata.tables.keys()}")


def load_default_presets():
    """Load default CVE weight presets into the database"""
    with app.app_context():
        for preset_id, preset_data in DEFAULT_PRESETS.items():
            # Check if preset already exists
            existing = CVEWeightPreset.query.filter_by(preset_id=preset_id).first()
            if existing:
                print(f"  Preset '{preset_id}' already exists, skipping...")
                continue

            # Create new preset
            preset = CVEWeightPreset(
                preset_id=preset_id,
                name=preset_data['name'],
                description=preset_data['description'],
                equity_score=preset_data['weights']['equity_score'],
                financial_strength=preset_data['weights']['financial_strength'],
                organizational_capacity=preset_data['weights']['organizational_capacity'],
                community_impact=preset_data['weights']['community_impact'],
                project_feasibility=preset_data['weights']['project_feasibility'],
                is_default=True
            )

            db.session.add(preset)
            print(f"  Created preset: {preset_data['name']}")

        db.session.commit()
        print(f"Loaded {len(DEFAULT_PRESETS)} default presets")


def load_sample_projects():
    """Load sample LIHTC projects for testing"""
    with app.app_context():
        print("Loading sample projects...")

        sample_projects = [
            {
                'name': 'Sunrise Apartments',
                'location': 'Chicago, IL',
                'state': 'IL',
                'sponsor_type': 'Nonprofit',
                'developer_type': 'nonprofit',
                'total_cost': 5000000,
                'lihtc_amount': 1000000,
                'units': 50,
                'ami_targeting': '60%',
                'location_type': 'urban',
                'project_size': 50,
                'developer_experience': 8,
                'funding_sources': 3,
                'community_support': 0.85,
                'median_income_ratio': 0.60
            },
            {
                'name': 'Greenfield Housing',
                'location': 'Austin, TX',
                'state': 'TX',
                'sponsor_type': 'For-Profit',
                'developer_type': 'for-profit',
                'total_cost': 8000000,
                'lihtc_amount': 1500000,
                'units': 75,
                'ami_targeting': '50%',
                'location_type': 'suburban',
                'project_size': 75,
                'developer_experience': 12,
                'funding_sources': 4,
                'community_support': 0.70,
                'median_income_ratio': 0.50
            },
            {
                'name': 'Valley View Commons',
                'location': 'Phoenix, AZ',
                'state': 'AZ',
                'sponsor_type': 'CHDO',
                'developer_type': 'chdo',
                'total_cost': 3500000,
                'lihtc_amount': 750000,
                'units': 35,
                'ami_targeting': '80%',
                'location_type': 'urban',
                'project_size': 35,
                'developer_experience': 5,
                'funding_sources': 2,
                'community_support': 0.92,
                'median_income_ratio': 0.80
            }
        ]

        for project_data in sample_projects:
            # Check if project already exists
            existing = Project.query.filter_by(name=project_data['name']).first()
            if existing:
                print(f"  Project '{project_data['name']}' already exists, skipping...")
                continue

            project = Project(**project_data)
            db.session.add(project)
            print(f"  Created project: {project_data['name']}")

        db.session.commit()
        print(f"Loaded {len(sample_projects)} sample projects")


def load_default_roles_and_permissions():
    """Load default roles and permissions into the database"""
    with app.app_context():
        # Define all permissions
        permissions_data = [
            # Project permissions
            {'name': 'project:create', 'description': 'Create new projects', 'resource': 'project', 'action': 'create'},
            {'name': 'project:read', 'description': 'View projects', 'resource': 'project', 'action': 'read'},
            {'name': 'project:update', 'description': 'Edit projects', 'resource': 'project', 'action': 'update'},
            {'name': 'project:delete', 'description': 'Delete projects', 'resource': 'project', 'action': 'delete'},

            # Analysis permissions
            {'name': 'analysis:run', 'description': 'Run EFS/CVE analysis', 'resource': 'analysis', 'action': 'create'},
            {'name': 'analysis:view', 'description': 'View analysis results', 'resource': 'analysis', 'action': 'read'},

            # Export permissions
            {'name': 'export:create', 'description': 'Generate exports', 'resource': 'export', 'action': 'create'},

            # Webhook permissions
            {'name': 'webhook:create', 'description': 'Create webhooks', 'resource': 'webhook', 'action': 'create'},
            {'name': 'webhook:read', 'description': 'View webhooks', 'resource': 'webhook', 'action': 'read'},
            {'name': 'webhook:update', 'description': 'Edit webhooks', 'resource': 'webhook', 'action': 'update'},
            {'name': 'webhook:delete', 'description': 'Delete webhooks', 'resource': 'webhook', 'action': 'delete'},

            # User management permissions
            {'name': 'user:create', 'description': 'Create users', 'resource': 'user', 'action': 'create'},
            {'name': 'user:read', 'description': 'View users', 'resource': 'user', 'action': 'read'},
            {'name': 'user:update', 'description': 'Edit users', 'resource': 'user', 'action': 'update'},
            {'name': 'user:delete', 'description': 'Delete users', 'resource': 'user', 'action': 'delete'},

            # Role management permissions
            {'name': 'role:create', 'description': 'Create roles', 'resource': 'role', 'action': 'create'},
            {'name': 'role:read', 'description': 'View roles', 'resource': 'role', 'action': 'read'},
            {'name': 'role:update', 'description': 'Edit roles', 'resource': 'role', 'action': 'update'},
            {'name': 'role:delete', 'description': 'Delete roles', 'resource': 'role', 'action': 'delete'},

            # Audit log permissions
            {'name': 'audit:read', 'description': 'View audit logs', 'resource': 'audit', 'action': 'read'},

            # System permissions
            {'name': 'system:admin', 'description': 'Full system access', 'resource': 'system', 'action': 'admin'},
        ]

        # Create permissions
        permissions = {}
        for perm_data in permissions_data:
            existing = Permission.query.filter_by(name=perm_data['name']).first()
            if not existing:
                perm = Permission(**perm_data)
                db.session.add(perm)
                permissions[perm_data['name']] = perm
                print(f"  Created permission: {perm_data['name']}")
            else:
                permissions[perm_data['name']] = existing

        db.session.commit()

        # Define roles with their permissions
        roles_data = {
            'admin': {
                'description': 'Full system administrator',
                'is_system_role': True,
                'permissions': [p['name'] for p in permissions_data]  # All permissions
            },
            'manager': {
                'description': 'Project manager with limited admin rights',
                'is_system_role': True,
                'permissions': [
                    'project:create', 'project:read', 'project:update', 'project:delete',
                    'analysis:run', 'analysis:view',
                    'export:create',
                    'webhook:create', 'webhook:read', 'webhook:update', 'webhook:delete',
                    'user:read', 'user:update',
                    'role:read',
                    'audit:read'
                ]
            },
            'analyst': {
                'description': 'Data analyst with read and analysis permissions',
                'is_system_role': True,
                'permissions': [
                    'project:read',
                    'analysis:run', 'analysis:view',
                    'export:create',
                    'webhook:read'
                ]
            },
            'viewer': {
                'description': 'Read-only access',
                'is_system_role': True,
                'permissions': [
                    'project:read',
                    'analysis:view',
                    'webhook:read'
                ]
            }
        }

        # Create roles and assign permissions
        for role_name, role_info in roles_data.items():
            existing_role = Role.query.filter_by(name=role_name).first()
            if existing_role:
                print(f"  Role '{role_name}' already exists, skipping...")
                continue

            role = Role(
                name=role_name,
                description=role_info['description'],
                is_system_role=role_info['is_system_role']
            )
            db.session.add(role)
            db.session.flush()  # Get role ID

            # Assign permissions to role
            for perm_name in role_info['permissions']:
                if perm_name in permissions:
                    role_perm = RolePermission(
                        role_id=role.id,
                        permission_id=permissions[perm_name].id
                    )
                    db.session.add(role_perm)

            print(f"  Created role: {role_name} with {len(role_info['permissions'])} permissions")

        db.session.commit()
        print(f"Loaded {len(roles_data)} default roles with permissions")


if __name__ == '__main__':
    import sys

    # Check for flags
    drop_existing = '--drop' in sys.argv or '-d' in sys.argv
    load_samples = '--samples' in sys.argv or '-s' in sys.argv

    if drop_existing:
        response = input("WARNING: This will drop all existing tables. Continue? (yes/no): ")
        if response.lower() != 'yes':
            print("Aborted.")
            sys.exit(0)

    # Initialize database
    init_database(drop_existing=drop_existing)

    # Load sample projects if requested
    if load_samples:
        load_sample_projects()

    print("\nDatabase ready!")
    print("Connection string:", os.getenv('DATABASE_URL', 'Not configured'))
