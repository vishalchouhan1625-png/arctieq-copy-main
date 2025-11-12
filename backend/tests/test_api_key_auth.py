from app import app
from auth import validate_api_key

with app.app_context():
    api_key = 'arc_942264b4d8b4ab8390e927701c0dd08b'
    user, key_obj = validate_api_key(api_key)
    if user:
        print(f'✓ API key valid! User: {user.email}')
        print(f'  Key name: {key_obj.name}')
        print(f'  Key active: {key_obj.is_active}')
        print(f'  Key expired: {key_obj.is_expired()}')
    else:
        print('✗ API key invalid')
