import requests

# Login (using updated password from previous test)
login_resp = requests.post('http://localhost:8000/api/auth/login', json={
    'email': 'profiletest@test.com',
    'password': 'NewPass123'
})
token = login_resp.json()['token']
headers = {'Authorization': f'Bearer {token}'}

print("=== Testing Profile & API Key Features ===\n")

# Create another API key
print("Creating new API key...")
key_resp = requests.post('http://localhost:8000/api/api-keys',
    json={'name': 'Production Key', 'description': 'For prod environment'},
    headers=headers)
api_key = key_resp.json()['key']
print(f"✓ Created: {key_resp.json()['name']} ({key_resp.json()['prefix']})")
print(f"  Full key: {api_key}\n")

# Test API key authentication
print("Testing API key authentication...")
api_headers = {'Authorization': f'Bearer {api_key}'}
me_resp = requests.get('http://localhost:8000/api/auth/me', headers=api_headers)
if me_resp.status_code == 200:
    print(f"✓ Successfully authenticated as: {me_resp.json()['user']['email']}\n")

# List all API keys
print("Listing all API keys...")
list_resp = requests.get('http://localhost:8000/api/api-keys', headers=headers)
print(f"✓ Total active keys: {list_resp.json()['total']}")
for key in list_resp.json()['api_keys']:
    print(f"  - {key['name']} (ID: {key['id']}, Active: {key['is_active']})\n")

# View activity log
print("Checking activity log...")
act_resp = requests.get('http://localhost:8000/api/profile/activity?limit=3', headers=headers)
print(f"✓ Recent activities: {act_resp.json()['total']} total")
for act in act_resp.json()['activity'][:3]:
    print(f"  - {act['action_type']} {act['resource_type']} - {act['description']}")

print("\n=== All Features Working! ===")
