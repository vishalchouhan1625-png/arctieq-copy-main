import requests

# Login
login_resp = requests.post('http://localhost:8000/api/auth/login', json={
    'email': 'profiletest@test.com',
    'password': 'NewPass123'
})
token = login_resp.json()['token']
headers = {'Authorization': f'Bearer {token}'}

print("=== Testing Cycle 7 Features ===\n")

# Test 1: Get import template
print("1. Testing import template generation...")
template_resp = requests.get('http://localhost:8000/api/batch/template', headers=headers)
print(f"   Status: {template_resp.status_code}")
if template_resp.status_code == 200:
    print(f"   ✓ Template downloaded ({len(template_resp.content)} bytes)\n")
else:
    print(f"   ✗ Failed: {template_resp.text}\n")

# Test 2: Batch export projects
print("2. Testing batch export...")
export_resp = requests.post('http://localhost:8000/api/batch/export',
    json={'include_analysis': True},
    headers=headers)
print(f"   Status: {export_resp.status_code}")
if export_resp.status_code == 200:
    print(f"   ✓ Export generated ({len(export_resp.content)} bytes)\n")
else:
    print(f"   ✗ Failed: {export_resp.text}\n")

# Test 3: Historical trends
print("3. Testing historical trends analysis...")
trends_resp = requests.get('http://localhost:8000/api/historical/trends', headers=headers)
print(f"   Status: {trends_resp.status_code}")
if trends_resp.status_code == 200:
    data = trends_resp.json()
    print(f"   ✓ Found {data['total_months']} months of data")
    print(f"   ✓ Total projects: {data['total_projects']}")
    if data['trends']:
        print(f"   ✓ Latest month: {data['trends'][-1]['month']} ({data['trends'][-1]['project_count']} projects)\n")
else:
    print(f"   Response: {trends_resp.text}\n")

# Test 4: Allocation patterns
print("4. Testing allocation pattern analysis...")
patterns_resp = requests.post('http://localhost:8000/api/historical/patterns',
    json={'time_period': 'all', 'group_by': 'sponsor_type'},
    headers=headers)
print(f"   Status: {patterns_resp.status_code}")
if patterns_resp.status_code == 200:
    data = patterns_resp.json()
    print(f"   ✓ Analyzed {data['statistics']['total_projects']} projects")
    print(f"   ✓ Found {len(data['patterns'])} groups")
    if data['bias_indicators']:
        print(f"   ✓ Detected {len(data['bias_indicators'])} bias indicators")
    else:
        print(f"   ✓ No significant biases detected")
    print()
else:
    print(f"   Response: {patterns_resp.text}\n")

# Test 5: Historical statistics
print("5. Testing historical statistics...")
stats_resp = requests.get('http://localhost:8000/api/historical/statistics', headers=headers)
print(f"   Status: {stats_resp.status_code}")
if stats_resp.status_code == 200:
    data = stats_resp.json()
    print(f"   ✓ Total projects: {data['overview']['total_projects']}")
    print(f"   ✓ Total funding: ${data['overview']['total_funding_allocated']:,.0f}")
    print(f"   ✓ Mean EFS: {data['efs_statistics']['mean']}")
    print(f"   ✓ Distributions: {len(data['distributions']['by_sponsor_type'])} sponsor types")
    print()

print("=== All Cycle 7 Features Tested! ===")
