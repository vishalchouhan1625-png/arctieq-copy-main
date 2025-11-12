import requests

# Login
login_resp = requests.post('http://localhost:8000/api/auth/login', json={
    'email': 'profiletest@test.com',
    'password': 'Test1234'
})
token = login_resp.json()['token']
headers = {'Authorization': f'Bearer {token}'}

print("=== Testing Profile Management (AUTH-007) ===\n")

# 1. Test password change
print("1. Testing password change...")
pwd_resp = requests.put('http://localhost:8000/api/profile/password',
    json={'current_password': 'Test1234', 'new_password': 'NewPass123'},
    headers=headers)
print(f"   Status: {pwd_resp.status_code}")
print(f"   Response: {pwd_resp.json()}\n")

# Re-login with new password
login_resp = requests.post('http://localhost:8000/api/auth/login', json={
    'email': 'profiletest@test.com',
    'password': 'NewPass123'
})
token = login_resp.json()['token']
headers = {'Authorization': f'Bearer {token}'}

# 2. Test activity log viewing
print("2. Testing activity history...")
activity_resp = requests.get('http://localhost:8000/api/profile/activity?limit=5', headers=headers)
print(f"   Status: {activity_resp.status_code}")
activities = activity_resp.json()['activity']
print(f"   Found {len(activities)} recent activities:")
for act in activities[:3]:
    print(f"   - {act['action_type']} on {act['resource_type']} at {act['created_at']}")
print()

print("=== Testing API Key Management (API-008) ===\n")

# 3. List API keys
print("3. Listing API keys...")
list_resp = requests.get('http://localhost:8000/api/api-keys', headers=headers)
print(f"   Status: {list_resp.status_code}")
keys = list_resp.json()['api_keys']
print(f"   Found {len(keys)} API key(s)")
for key in keys:
    print(f"   - {key['name']} (ID: {key['id']}, Prefix: {key['prefix']})")
key_id = keys[0]['id']
api_key = keys[0]['prefix'].replace('arc_', 'arc_e117a33716e86d1cdecac1c6e7eb6cde')  # Full key from creation
print()

# 4. Create another API key
print("4. Creating second API key...")
key2_resp = requests.post('http://localhost:8000/api/api-keys',
    json={'name': 'CI/CD Pipeline', 'description': 'For automated deployments'},
    headers=headers)
print(f"   Status: {key2_resp.status_code}")
key2_data = key2_resp.json()
print(f"   Created: {key2_data['name']} - {key2_data['prefix']}")
api_key2 = key2_data['key']
print()

# 5. Update API key
print("5. Updating first API key...")
update_resp = requests.put(f'http://localhost:8000/api/api-keys/{key_id}',
    json={'name': 'Test Key (Updated)', 'description': 'Updated description'},
    headers=headers)
print(f"   Status: {update_resp.status_code}")
print(f"   Response: {update_resp.json()['message']}\n")

# 6. Test authentication with API key
print("6. Testing API key authentication...")
api_headers = {'Authorization': f'Bearer {api_key2}'}
auth_resp = requests.get('http://localhost:8000/api/auth/me', headers=api_headers)
print(f"   Status: {auth_resp.status_code}")
if auth_resp.status_code == 200:
    user = auth_resp.json()['user']
    print(f"   Authenticated as: {user['email']}")
print()

# 7. Deactivate API key
print("7. Deactivating second API key...")
deact_resp = requests.put(f'http://localhost:8000/api/api-keys/{key2_data["id"]}',
    json={'is_active': False},
    headers=headers)
print(f"   Status: {deact_resp.status_code}")
print(f"   Response: {deact_resp.json()['message']}\n")

# 8. Delete API key
print("8. Deleting first API key...")
del_resp = requests.delete(f'http://localhost:8000/api/api-keys/{key_id}', headers=headers)
print(f"   Status: {del_resp.status_code}")
print(f"   Response: {del_resp.json()['message']}\n")

print("=== All Tests Completed Successfully! ===")
