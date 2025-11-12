import requests

# Login
login_resp = requests.post('http://localhost:8000/api/auth/login', json={
    'email': 'profiletest@test.com',
    'password': 'Test1234'
})
print("Login status:", login_resp.status_code)
token = login_resp.json()['token']
print("Token:", token[:50] + "...")

# Test profile update
headers = {'Authorization': f'Bearer {token}'}
profile_resp = requests.put('http://localhost:8000/api/profile', 
    json={'first_name': 'Updated', 'last_name': 'Profile', 'organization': 'Test Org'},
    headers=headers)
print("\nProfile update status:", profile_resp.status_code)
print("Response:", profile_resp.json())

# Test API key creation
apikey_resp = requests.post('http://localhost:8000/api/api-keys',
    json={'name': 'Test Key', 'description': 'My first API key'},
    headers=headers)
print("\nAPI key create status:", apikey_resp.status_code)
print("Response:", apikey_resp.json())
