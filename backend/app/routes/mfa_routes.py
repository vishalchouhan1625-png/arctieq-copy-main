"""
Multi-Factor Authentication (MFA) Routes - Feature AUTH-004

Provides TOTP-based MFA functionality:
- MFA setup with QR code generation
- TOTP verification
- Backup code generation and verification
- MFA enable/disable

Author: Arciteq Team
Version: 1.0.0
"""

from flask import Blueprint, request, jsonify
import pyotp
import qrcode
import io
import base64
import json
import secrets
from models import db, User
from auth import get_current_user, token_required

mfa_bp = Blueprint('mfa', __name__, url_prefix='/api/auth/mfa')


@mfa_bp.route('/setup', methods=['POST'])
@token_required
def setup_mfa(current_user):
    """
    Generate MFA secret and QR code for user (Feature: AUTH-004)

    Returns:
        JSON with secret key, QR code image (base64), and setup instructions
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        # Generate new secret if not exists
        if not user.mfa_secret:
            secret = pyotp.random_base32()
        else:
            # Return existing secret if MFA is already set up but not enabled
            secret = user.mfa_secret

        # Create TOTP URI for QR code
        totp_uri = pyotp.totp.TOTP(secret).provisioning_uri(
            name=user.email,
            issuer_name='Arciteq Platform'
        )

        # Generate QR code
        qr = qrcode.QRCode(version=1, box_size=10, border=5)
        qr.add_data(totp_uri)
        qr.make(fit=True)

        img = qr.make_image(fill_color="black", back_color="white")

        # Convert to base64
        buffered = io.BytesIO()
        img.save(buffered, format="PNG")
        qr_code_base64 = base64.b64encode(buffered.getvalue()).decode()

        # Generate backup codes
        backup_codes = [secrets.token_hex(4).upper() for _ in range(10)]

        # Store secret and backup codes (but don't enable MFA yet)
        user.mfa_secret = secret
        user.mfa_backup_codes = json.dumps(backup_codes)
        db.session.commit()

        return jsonify({
            'success': True,
            'secret': secret,
            'qr_code': f'data:image/png;base64,{qr_code_base64}',
            'backup_codes': backup_codes,
            'instructions': [
                '1. Scan the QR code with your authenticator app (Google Authenticator, Authy, etc.)',
                '2. Or manually enter the secret key in your app',
                '3. Verify the code to enable MFA',
                '4. Save your backup codes in a secure location'
            ],
            'message': 'MFA setup initiated. Verify a code to enable MFA.'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to setup MFA'
        }), 500


@mfa_bp.route('/verify', methods=['POST'])
def verify_mfa_code():
    """
    Verify TOTP code or backup code (Feature: AUTH-004)

    Request Body:
    {
        "email": "user@example.com",
        "code": "123456"
    }

    Returns:
        JSON with verification status
    """
    try:
        data = request.get_json()

        if not data or 'email' not in data or 'code' not in data:
            return jsonify({
                'error': 'Missing required fields',
                'message': 'Email and code are required'
            }), 400

        email = data['email']
        code = data['code'].replace(' ', '').replace('-', '')

        user = User.query.filter_by(email=email).first()

        if not user or not user.mfa_enabled:
            return jsonify({
                'error': 'MFA not enabled',
                'message': 'MFA is not enabled for this user'
            }), 400

        # Try TOTP verification first
        totp = pyotp.TOTP(user.mfa_secret)
        if totp.verify(code, valid_window=1):  # Allow 1 step tolerance
            return jsonify({
                'success': True,
                'verified': True,
                'method': 'totp',
                'message': 'Code verified successfully'
            })

        # Try backup code verification
        if user.mfa_backup_codes:
            backup_codes = json.loads(user.mfa_backup_codes)
            code_upper = code.upper()

            if code_upper in backup_codes:
                # Remove used backup code
                backup_codes.remove(code_upper)
                user.mfa_backup_codes = json.dumps(backup_codes)
                db.session.commit()

                return jsonify({
                    'success': True,
                    'verified': True,
                    'method': 'backup_code',
                    'remaining_codes': len(backup_codes),
                    'message': 'Backup code verified successfully',
                    'warning': 'Backup code has been consumed' if len(backup_codes) > 0 else 'This was your last backup code!'
                })

        return jsonify({
            'success': False,
            'verified': False,
            'message': 'Invalid verification code'
        }), 401

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to verify code'
        }), 500


@mfa_bp.route('/enable', methods=['POST'])
@token_required
def enable_mfa(current_user):
    """
    Enable MFA after verifying a code (Feature: AUTH-004)

    Request Body:
    {
        "code": "123456"
    }

    Returns:
        JSON with enable status
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        if user.mfa_enabled:
            return jsonify({
                'error': 'MFA already enabled',
                'message': 'MFA is already enabled for your account'
            }), 400

        if not user.mfa_secret:
            return jsonify({
                'error': 'MFA not set up',
                'message': 'Please set up MFA first using /api/auth/mfa/setup'
            }), 400

        data = request.get_json()

        if not data or 'code' not in data:
            return jsonify({
                'error': 'Missing code',
                'message': 'Verification code is required'
            }), 400

        code = data['code'].replace(' ', '')

        # Verify the code
        totp = pyotp.TOTP(user.mfa_secret)
        if not totp.verify(code, valid_window=1):
            return jsonify({
                'success': False,
                'message': 'Invalid verification code. Please try again.'
            }), 401

        # Enable MFA
        user.mfa_enabled = True
        db.session.commit()

        # Get remaining backup codes
        backup_code_count = 0
        if user.mfa_backup_codes:
            backup_code_count = len(json.loads(user.mfa_backup_codes))

        return jsonify({
            'success': True,
            'mfa_enabled': True,
            'backup_codes_remaining': backup_code_count,
            'message': 'MFA has been successfully enabled for your account'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to enable MFA'
        }), 500


@mfa_bp.route('/disable', methods=['POST'])
@token_required
def disable_mfa(current_user):
    """
    Disable MFA after verifying a code or password (Feature: AUTH-004)

    Request Body:
    {
        "code": "123456",  # MFA code
        "password": "user_password"  # Required for security
    }

    Returns:
        JSON with disable status
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        if not user.mfa_enabled:
            return jsonify({
                'error': 'MFA not enabled',
                'message': 'MFA is not enabled for your account'
            }), 400

        data = request.get_json()

        if not data or 'password' not in data:
            return jsonify({
                'error': 'Missing password',
                'message': 'Password is required to disable MFA'
            }), 400

        # Verify password
        if not user.check_password(data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid password'
            }), 401

        # If code provided, verify it
        if 'code' in data:
            code = data['code'].replace(' ', '')
            totp = pyotp.TOTP(user.mfa_secret)

            if not totp.verify(code, valid_window=1):
                return jsonify({
                    'success': False,
                    'message': 'Invalid MFA code'
                }), 401

        # Disable MFA
        user.mfa_enabled = False
        # Optional: Clear MFA secret and backup codes for complete removal
        # user.mfa_secret = None
        # user.mfa_backup_codes = None
        db.session.commit()

        return jsonify({
            'success': True,
            'mfa_enabled': False,
            'message': 'MFA has been disabled for your account'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to disable MFA'
        }), 500


@mfa_bp.route('/status', methods=['GET'])
@token_required
def mfa_status(current_user):
    """
    Get MFA status for current user (Feature: AUTH-004)

    Returns:
        JSON with MFA status and configuration
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        backup_code_count = 0
        if user.mfa_backup_codes:
            backup_code_count = len(json.loads(user.mfa_backup_codes))

        return jsonify({
            'success': True,
            'mfa_enabled': user.mfa_enabled,
            'mfa_setup': user.mfa_secret is not None,
            'backup_codes_remaining': backup_code_count,
            'email': user.email
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to get MFA status'
        }), 500


@mfa_bp.route('/regenerate-backup-codes', methods=['POST'])
@token_required
def regenerate_backup_codes(current_user):
    """
    Regenerate backup codes (Feature: AUTH-004)

    Request Body:
    {
        "code": "123456",  # MFA code for verification
        "password": "user_password"  # Additional security
    }

    Returns:
        JSON with new backup codes
    """
    try:
        user = current_user

        if not user:
            return jsonify({
                'error': 'User not found',
                'message': 'Authentication required'
            }), 401

        if not user.mfa_enabled:
            return jsonify({
                'error': 'MFA not enabled',
                'message': 'MFA must be enabled to regenerate backup codes'
            }), 400

        data = request.get_json()

        if not data or 'code' not in data or 'password' not in data:
            return jsonify({
                'error': 'Missing required fields',
                'message': 'Code and password are required'
            }), 400

        # Verify password
        if not user.check_password(data['password']):
            return jsonify({
                'success': False,
                'message': 'Invalid password'
            }), 401

        # Verify MFA code
        code = data['code'].replace(' ', '')
        totp = pyotp.TOTP(user.mfa_secret)

        if not totp.verify(code, valid_window=1):
            return jsonify({
                'success': False,
                'message': 'Invalid MFA code'
            }), 401

        # Generate new backup codes
        new_backup_codes = [secrets.token_hex(4).upper() for _ in range(10)]
        user.mfa_backup_codes = json.dumps(new_backup_codes)
        db.session.commit()

        return jsonify({
            'success': True,
            'backup_codes': new_backup_codes,
            'message': 'Backup codes regenerated successfully. Please save them in a secure location.'
        })

    except Exception as e:
        return jsonify({
            'success': False,
            'error': str(e),
            'message': 'Failed to regenerate backup codes'
        }), 500
