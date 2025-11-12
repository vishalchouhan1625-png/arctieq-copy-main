from app import app
from auth import decode_token, get_current_user
from flask import Flask
import sys

token = sys.argv[1]

with app.app_context():
    with app.test_request_context(headers={'Authorization': f'Bearer {token}'}):
        result = decode_token(token)
        print(f"Decoded token: {result}")
        
        user = get_current_user()
        print(f"Get current user: {user}")
        if user:
            print(f"User email: {user.email}")
