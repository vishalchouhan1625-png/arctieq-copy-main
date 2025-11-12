"""
Real-time Data Synchronization Routes
Feature: DATA-004 - Real-time data synchronization
Session 25 - November 11, 2025

WebSocket-based real-time updates for:
- Project changes (create, update, delete)
- Analysis completions
- Organization member activity
- System notifications

Uses Flask-SocketIO for WebSocket support with rooms for organization isolation.
"""

from flask import request
from flask_socketio import SocketIO, emit, join_room, leave_room, rooms
from functools import wraps
import jwt
import os

# Initialize SocketIO (will be attached to Flask app in main app.py)
socketio = SocketIO(cors_allowed_origins="*", async_mode='eventlet')

# In-memory tracking of connected users
connected_users = {}  # {user_id: [socket_ids]}


def socket_authenticated(f):
    """
    Decorator to verify JWT token for WebSocket events
    Token should be sent in handshake query params or auth dict
    """
    @wraps(f)
    def wrapped(*args, **kwargs):
        try:
            # Try to get token from auth dict or query params
            token = None
            if hasattr(request, 'args'):
                token = request.args.get('token')

            if not token and hasattr(request, 'headers'):
                auth_header = request.headers.get('Authorization', '')
                if auth_header.startswith('Bearer '):
                    token = auth_header.split(' ')[1]

            if not token:
                emit('error', {'message': 'Authentication required'})
                return False

            # Verify token
            secret_key = os.getenv('SECRET_KEY', 'your-secret-key-here')
            payload = jwt.decode(token, secret_key, algorithms=['HS256'])
            user_id = payload.get('user_id')

            if not user_id:
                emit('error', {'message': 'Invalid token'})
                return False

            # Add user_id to kwargs for handler
            return f(user_id=user_id, *args, **kwargs)

        except jwt.ExpiredSignatureError:
            emit('error', {'message': 'Token expired'})
            return False
        except jwt.InvalidTokenError:
            emit('error', {'message': 'Invalid token'})
            return False
        except Exception as e:
            emit('error', {'message': f'Authentication error: {str(e)}'})
            return False

    return wrapped


@socketio.on('connect')
def handle_connect():
    """
    Handle client connection
    Client should send token in connection request
    """
    print(f"Client connected: {request.sid}")
    emit('connected', {'message': 'Connected to Arciteq real-time server', 'sid': request.sid})


@socketio.on('disconnect')
def handle_disconnect():
    """
    Handle client disconnection
    Clean up user tracking and leave all rooms
    """
    print(f"Client disconnected: {request.sid}")

    # Remove from connected_users tracking
    for user_id, socket_ids in list(connected_users.items()):
        if request.sid in socket_ids:
            socket_ids.remove(request.sid)
            if not socket_ids:
                del connected_users[user_id]
            break


@socketio.on('authenticate')
@socket_authenticated
def handle_authenticate(user_id=None):
    """
    Authenticate user and join organization rooms

    Expected data: {
        'token': 'jwt_token',
        'organization_ids': [1, 2, 3]  # Optional: specific orgs to join
    }
    """
    try:
        from models import OrganizationMember

        # Track connected user
        if user_id not in connected_users:
            connected_users[user_id] = []
        if request.sid not in connected_users[user_id]:
            connected_users[user_id].append(request.sid)

        # Get user's organizations
        memberships = OrganizationMember.query.filter_by(user_id=user_id).all()
        org_ids = [m.organization_id for m in memberships]

        # Join organization rooms
        for org_id in org_ids:
            room = f"org_{org_id}"
            join_room(room)

        # Join personal user room
        user_room = f"user_{user_id}"
        join_room(user_room)

        emit('authenticated', {
            'user_id': user_id,
            'organizations': org_ids,
            'rooms': [f"org_{oid}" for oid in org_ids] + [user_room],
            'message': 'Successfully authenticated and joined organization rooms'
        })

        print(f"User {user_id} authenticated and joined {len(org_ids)} organization rooms")

    except Exception as e:
        emit('error', {'message': f'Authentication failed: {str(e)}'})


@socketio.on('join_organization')
@socket_authenticated
def handle_join_organization(data, user_id=None):
    """
    Join a specific organization room

    Expected data: {
        'organization_id': 1
    }
    """
    try:
        from models import OrganizationMember

        org_id = data.get('organization_id')
        if not org_id:
            emit('error', {'message': 'organization_id required'})
            return

        # Verify membership
        member = OrganizationMember.query.filter_by(
            user_id=user_id,
            organization_id=org_id
        ).first()

        if not member:
            emit('error', {'message': 'Not a member of this organization'})
            return

        room = f"org_{org_id}"
        join_room(room)

        emit('joined_organization', {
            'organization_id': org_id,
            'room': room,
            'message': f'Joined organization {org_id}'
        })

    except Exception as e:
        emit('error', {'message': f'Failed to join organization: {str(e)}'})


@socketio.on('leave_organization')
def handle_leave_organization(data):
    """
    Leave a specific organization room

    Expected data: {
        'organization_id': 1
    }
    """
    try:
        org_id = data.get('organization_id')
        if not org_id:
            emit('error', {'message': 'organization_id required'})
            return

        room = f"org_{org_id}"
        leave_room(room)

        emit('left_organization', {
            'organization_id': org_id,
            'message': f'Left organization {org_id}'
        })

    except Exception as e:
        emit('error', {'message': f'Failed to leave organization: {str(e)}'})


@socketio.on('ping')
def handle_ping():
    """
    Ping-pong for connection health check
    """
    emit('pong', {'timestamp': request.sid})


# ============================================================================
# Server-side event emitters (called from API routes)
# ============================================================================

def emit_project_created(project_data, organization_id):
    """
    Emit project created event to organization room
    Called from project creation endpoint
    """
    try:
        room = f"org_{organization_id}"
        socketio.emit('project_created', {
            'project': project_data,
            'organization_id': organization_id,
            'message': f"New project created: {project_data.get('name')}"
        }, room=room)
        print(f"Emitted project_created to {room}")
    except Exception as e:
        print(f"Error emitting project_created: {e}")


def emit_project_updated(project_data, organization_id):
    """
    Emit project updated event to organization room
    """
    try:
        room = f"org_{organization_id}"
        socketio.emit('project_updated', {
            'project': project_data,
            'organization_id': organization_id,
            'message': f"Project updated: {project_data.get('name')}"
        }, room=room)
        print(f"Emitted project_updated to {room}")
    except Exception as e:
        print(f"Error emitting project_updated: {e}")


def emit_project_deleted(project_id, project_name, organization_id):
    """
    Emit project deleted event to organization room
    """
    try:
        room = f"org_{organization_id}"
        socketio.emit('project_deleted', {
            'project_id': project_id,
            'project_name': project_name,
            'organization_id': organization_id,
            'message': f"Project deleted: {project_name}"
        }, room=room)
        print(f"Emitted project_deleted to {room}")
    except Exception as e:
        print(f"Error emitting project_deleted: {e}")


def emit_analysis_completed(analysis_data, organization_id, user_id):
    """
    Emit analysis completed event to organization room and user
    """
    try:
        # To organization
        org_room = f"org_{organization_id}"
        socketio.emit('analysis_completed', {
            'analysis': analysis_data,
            'organization_id': organization_id,
            'message': 'Analysis completed'
        }, room=org_room)

        # To specific user
        user_room = f"user_{user_id}"
        socketio.emit('your_analysis_completed', {
            'analysis': analysis_data,
            'message': 'Your analysis is ready'
        }, room=user_room)

        print(f"Emitted analysis_completed to {org_room} and {user_room}")
    except Exception as e:
        print(f"Error emitting analysis_completed: {e}")


def emit_member_activity(activity_data, organization_id):
    """
    Emit member activity to organization room
    Examples: member joined, member left, role changed
    """
    try:
        room = f"org_{organization_id}"
        socketio.emit('member_activity', {
            'activity': activity_data,
            'organization_id': organization_id
        }, room=room)
        print(f"Emitted member_activity to {room}")
    except Exception as e:
        print(f"Error emitting member_activity: {e}")


def emit_notification(notification_data, user_id):
    """
    Emit notification to specific user
    """
    try:
        room = f"user_{user_id}"
        socketio.emit('notification', {
            'notification': notification_data
        }, room=room)
        print(f"Emitted notification to {room}")
    except Exception as e:
        print(f"Error emitting notification: {e}")


def get_connected_users():
    """
    Get list of currently connected users
    For admin/monitoring purposes
    """
    return {
        'total_connections': sum(len(sids) for sids in connected_users.values()),
        'unique_users': len(connected_users),
        'users': {uid: len(sids) for uid, sids in connected_users.items()}
    }
