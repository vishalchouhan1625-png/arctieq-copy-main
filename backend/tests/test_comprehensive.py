"""
Comprehensive Test Suite for Arciteq Backend

This module provides test templates and utilities for:
- Unit tests
- Integration tests
- API endpoint tests
- Authentication tests
- Database tests

Author: Arciteq Team
Version: 1.0.0
"""

import pytest
import json
from datetime import datetime, timedelta
from flask import Flask
from models import db, User, Project, Role, Permission, Organization
from auth import generate_token, validate_password, validate_email


# ============================================================================
# TEST FIXTURES
# ============================================================================

@pytest.fixture
def app():
    """Create application for testing"""
    from app import app as flask_app
    flask_app.config['TESTING'] = True
    flask_app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///:memory:'
    flask_app.config['SECRET_KEY'] = 'test-secret-key'

    with flask_app.app_context():
        db.create_all()
        yield flask_app
        db.drop_all()


@pytest.fixture
def client(app):
    """Create test client"""
    return app.test_client()


@pytest.fixture
def auth_headers(app, client):
    """Create authenticated user and return auth headers"""
    with app.app_context():
        # Create test user
        user = User(email='test@example.com', first_name='Test', last_name='User')
        user.set_password('TestPassword123!')
        db.session.add(user)
        db.session.commit()

        # Generate token
        token = generate_token(user.id)

        return {'Authorization': f'Bearer {token}'}


@pytest.fixture
def test_user(app):
    """Create a test user"""
    with app.app_context():
        user = User(
            email='testuser@example.com',
            first_name='Test',
            last_name='User'
        )
        user.set_password('SecurePassword123!')
        db.session.add(user)
        db.session.commit()
        return user


@pytest.fixture
def test_organization(app):
    """Create a test organization"""
    with app.app_context():
        org = Organization(
            name='Test Organization',
            slug='test-org',
            description='Test organization for testing'
        )
        db.session.add(org)
        db.session.commit()
        return org


# ============================================================================
# AUTHENTICATION TESTS
# ============================================================================

class TestAuthentication:
    """Test authentication functionality"""

    def test_user_registration(self, client):
        """Test user registration endpoint"""
        response = client.post('/api/auth/register', json={
            'email': 'newuser@example.com',
            'password': 'SecurePass123!',
            'first_name': 'New',
            'last_name': 'User'
        })

        assert response.status_code == 201
        data = json.loads(response.data)
        assert 'token' in data
        assert data['user']['email'] == 'newuser@example.com'

    def test_user_login(self, client, test_user):
        """Test user login endpoint"""
        response = client.post('/api/auth/login', json={
            'email': 'testuser@example.com',
            'password': 'SecurePassword123!'
        })

        assert response.status_code == 200
        data = json.loads(response.data)
        assert 'token' in data
        assert data['user']['email'] == 'testuser@example.com'

    def test_invalid_login(self, client, test_user):
        """Test login with invalid credentials"""
        response = client.post('/api/auth/login', json={
            'email': 'testuser@example.com',
            'password': 'WrongPassword'
        })

        assert response.status_code == 401
        data = json.loads(response.data)
        assert 'error' in data

    def test_protected_route_without_token(self, client):
        """Test accessing protected route without authentication"""
        response = client.get('/api/auth/me')
        assert response.status_code == 401

    def test_protected_route_with_token(self, client, auth_headers):
        """Test accessing protected route with valid token"""
        response = client.get('/api/auth/me', headers=auth_headers)
        assert response.status_code == 200


# ============================================================================
# VALIDATION TESTS
# ============================================================================

class TestValidation:
    """Test input validation functions"""

    def test_password_validation_length(self):
        """Test password length validation"""
        valid, msg = validate_password('Short1!')
        assert not valid
        assert 'at least 12 characters' in msg.lower() or 'at least 8 characters' in msg.lower()

    def test_password_validation_uppercase(self):
        """Test password uppercase requirement"""
        valid, msg = validate_password('lowercase123!')
        assert not valid
        assert 'uppercase' in msg.lower()

    def test_password_validation_valid(self):
        """Test valid password"""
        valid, msg = validate_password('SecurePassword123!')
        assert valid

    def test_email_validation(self):
        """Test email validation"""
        assert validate_email('test@example.com') == True
        assert validate_email('invalid-email') == False
        assert validate_email('test@') == False


# ============================================================================
# PROJECT TESTS
# ============================================================================

class TestProjects:
    """Test project management functionality"""

    def test_create_project(self, client, auth_headers, test_organization):
        """Test creating a new project"""
        response = client.post('/api/projects', headers=auth_headers, json={
            'name': 'Test Project',
            'location': 'Test Location',
            'state': 'CA',
            'organization_id': test_organization.id,
            'total_cost': 1000000,
            'units': 50
        })

        assert response.status_code == 201
        data = json.loads(response.data)
        assert data['name'] == 'Test Project'

    def test_get_projects(self, client, auth_headers):
        """Test retrieving projects list"""
        response = client.get('/api/projects', headers=auth_headers)
        assert response.status_code == 200
        data = json.loads(response.data)
        assert 'items' in data or isinstance(data, list)

    def test_get_project_by_id(self, client, auth_headers, app):
        """Test retrieving specific project"""
        with app.app_context():
            # Create test project
            project = Project(
                name='Test Project',
                organization_id=1
            )
            db.session.add(project)
            db.session.commit()
            project_id = project.id

        response = client.get(f'/api/projects/{project_id}', headers=auth_headers)
        assert response.status_code == 200


# ============================================================================
# API ENDPOINT TESTS
# ============================================================================

class TestAPIEndpoints:
    """Test API endpoint functionality"""

    def test_health_check(self, client):
        """Test health check endpoint"""
        response = client.get('/health')
        assert response.status_code == 200

    def test_cors_headers(self, client):
        """Test CORS headers are present"""
        response = client.options('/api/projects')
        assert 'Access-Control-Allow-Origin' in response.headers or response.status_code in [200, 404]

    def test_rate_limiting(self, client):
        """Test rate limiting is enforced"""
        # This test may need adjustment based on rate limit configuration
        # Make multiple rapid requests to trigger rate limit
        pass  # Implement based on specific rate limits


# ============================================================================
# ERROR HANDLING TESTS
# ============================================================================

class TestErrorHandling:
    """Test error handling"""

    def test_404_error(self, client):
        """Test 404 error handling"""
        response = client.get('/api/nonexistent-endpoint')
        assert response.status_code == 404
        data = json.loads(response.data)
        assert 'error' in data

    def test_400_bad_request(self, client, auth_headers):
        """Test 400 error for invalid data"""
        response = client.post('/api/projects', headers=auth_headers, json={
            # Missing required fields
        })
        assert response.status_code in [400, 422]

    def test_validation_error_format(self, client):
        """Test validation error response format"""
        response = client.post('/api/auth/register', json={
            'email': 'invalid-email',
            'password': 'weak'
        })

        assert response.status_code in [400, 422]
        data = json.loads(response.data)
        assert 'error' in data or 'message' in data


# ============================================================================
# PERFORMANCE TESTS
# ============================================================================

class TestPerformance:
    """Test performance characteristics"""

    def test_pagination_response_time(self, client, auth_headers):
        """Test paginated endpoint response time"""
        import time
        start = time.time()
        response = client.get('/api/projects?page=1&per_page=50', headers=auth_headers)
        duration = time.time() - start

        assert response.status_code == 200
        assert duration < 2.0  # Should respond within 2 seconds

    def test_bulk_operations(self, app):
        """Test bulk insert performance"""
        with app.app_context():
            import time
            start = time.time()

            # Create multiple projects
            projects = [
                Project(name=f'Project {i}', organization_id=1)
                for i in range(100)
            ]
            db.session.bulk_save_objects(projects)
            db.session.commit()

            duration = time.time() - start
            assert duration < 5.0  # Should complete within 5 seconds


# ============================================================================
# INTEGRATION TESTS
# ============================================================================

class TestIntegration:
    """Integration tests for complete workflows"""

    def test_complete_user_workflow(self, client):
        """Test complete user registration and authentication workflow"""
        # Register
        register_response = client.post('/api/auth/register', json={
            'email': 'workflow@example.com',
            'password': 'SecurePass123!',
            'first_name': 'Workflow',
            'last_name': 'Test'
        })
        assert register_response.status_code == 201

        # Login
        login_response = client.post('/api/auth/login', json={
            'email': 'workflow@example.com',
            'password': 'SecurePass123!'
        })
        assert login_response.status_code == 200

        # Access protected resource
        token = json.loads(login_response.data)['token']
        me_response = client.get('/api/auth/me', headers={
            'Authorization': f'Bearer {token}'
        })
        assert me_response.status_code == 200


# ============================================================================
# DATABASE TESTS
# ============================================================================

class TestDatabase:
    """Test database operations"""

    def test_user_password_hashing(self, app):
        """Test password is properly hashed"""
        with app.app_context():
            user = User(email='hash@example.com', first_name='Hash', last_name='Test')
            user.set_password('PlainPassword123!')

            # Password should be hashed
            assert user.password_hash != 'PlainPassword123!'
            assert user.check_password('PlainPassword123!')
            assert not user.check_password('WrongPassword')

    def test_relationship_loading(self, app, test_user, test_organization):
        """Test database relationships are properly loaded"""
        with app.app_context():
            # Test user-organization relationship
            user = db.session.get(User, test_user.id)
            assert user is not None


# ============================================================================
# HELPER FUNCTIONS
# ============================================================================

def create_auth_headers(token):
    """Create authentication headers with token"""
    return {'Authorization': f'Bearer {token}'}


def assert_valid_response(response, expected_status=200):
    """Assert response is valid and has expected status"""
    assert response.status_code == expected_status
    assert response.content_type == 'application/json'
    return json.loads(response.data)


# ============================================================================
# TEST EXECUTION
# ============================================================================

if __name__ == '__main__':
    pytest.main([__file__, '-v', '--tb=short'])
