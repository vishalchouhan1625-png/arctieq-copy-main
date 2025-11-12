# Arciteq Features 3 & 4 - Documentation

## Overview
This document covers the implementation of Features 3 and 4 from the Arciteq product backlog, completed as part of the iterative development cycle.

**Completion Date**: November 9, 2025
**Features Implemented**:
- ALG-005: CVE Custom Criteria Weighting
- API-009: Webhook Support for Integrations

---

## Feature 3: ALG-005 - CVE Custom Criteria Weighting

### Description
Allows users to customize the weighting criteria used in the Comparative Viability Engine (CVE) algorithm. Instead of using fixed weights, users can select from predefined presets or create custom weight distributions to match their specific evaluation priorities.

### Endpoints Implemented

#### 1. List All Weight Presets
**GET** `/api/cve/weights/presets`

Returns all available weight presets (both default and custom).

**Example Request**:
```bash
curl http://localhost:8000/api/cve/weights/presets
```

**Example Response**:
```json
{
  "default_presets": {
    "balanced": {
      "name": "Balanced (Default)",
      "description": "Equal consideration of all criteria",
      "weights": {
        "equity_score": 0.20,
        "financial_strength": 0.25,
        "organizational_capacity": 0.20,
        "community_impact": 0.15,
        "project_feasibility": 0.20
      }
    },
    "equity_focused": {
      "name": "Equity Focused",
      "description": "Prioritizes equity and community impact",
      "weights": {
        "equity_score": 0.35,
        "financial_strength": 0.15,
        "organizational_capacity": 0.15,
        "community_impact": 0.20,
        "project_feasibility": 0.15
      }
    },
    "financial_priority": {
      "name": "Financial Priority",
      "description": "Emphasizes financial strength and feasibility",
      "weights": {
        "equity_score": 0.10,
        "financial_strength": 0.35,
        "organizational_capacity": 0.15,
        "community_impact": 0.10,
        "project_feasibility": 0.30
      }
    },
    "capacity_building": {
      "name": "Capacity Building",
      "description": "Prioritizes organizational capacity and community impact",
      "weights": {
        "equity_score": 0.10,
        "financial_strength": 0.15,
        "organizational_capacity": 0.35,
        "community_impact": 0.25,
        "project_feasibility": 0.15
      }
    },
    "community_first": {
      "name": "Community First",
      "description": "Maximizes community impact and equity",
      "weights": {
        "equity_score": 0.25,
        "financial_strength": 0.15,
        "organizational_capacity": 0.15,
        "community_impact": 0.30,
        "project_feasibility": 0.15
      }
    }
  },
  "custom_presets": {},
  "total_presets": 5
}
```

#### 2. Get Specific Preset
**GET** `/api/cve/weights/preset/<preset_id>`

Retrieves a specific weight preset by ID.

**Example Request**:
```bash
curl http://localhost:8000/api/cve/weights/preset/equity_focused
```

**Example Response**:
```json
{
  "name": "Equity Focused",
  "description": "Prioritizes equity and community impact",
  "weights": {
    "equity_score": 0.35,
    "financial_strength": 0.15,
    "organizational_capacity": 0.15,
    "community_impact": 0.20,
    "project_feasibility": 0.15
  }
}
```

#### 3. Validate Custom Weights
**POST** `/api/cve/weights/validate`

Validates that custom weights meet the required criteria:
- All 5 criteria must be present
- Each weight must be between 0 and 1
- Total weights must sum to 1.0 (±0.01 tolerance)

**Example Request**:
```bash
curl -X POST http://localhost:8000/api/cve/weights/validate \
  -H "Content-Type: application/json" \
  -d '{
    "weights": {
      "equity_score": 0.25,
      "financial_strength": 0.25,
      "organizational_capacity": 0.25,
      "community_impact": 0.15,
      "project_feasibility": 0.10
    }
  }'
```

**Example Response (Valid)**:
```json
{
  "valid": true,
  "message": "Valid",
  "weights": {
    "equity_score": 0.25,
    "financial_strength": 0.25,
    "organizational_capacity": 0.25,
    "community_impact": 0.15,
    "project_feasibility": 0.10
  },
  "total": 1.0
}
```

**Example Response (Invalid)**:
```json
{
  "valid": false,
  "error": "Weights must sum to 1.0 (currently: 0.95)"
}
```

#### 4. Save Custom Preset
**POST** `/api/cve/weights/custom`

Creates a new custom weight preset.

**Example Request**:
```bash
curl -X POST http://localhost:8000/api/cve/weights/custom \
  -H "Content-Type: application/json" \
  -d '{
    "name": "My Custom Weights",
    "description": "Optimized for our specific use case",
    "weights": {
      "equity_score": 0.30,
      "financial_strength": 0.20,
      "organizational_capacity": 0.20,
      "community_impact": 0.20,
      "project_feasibility": 0.10
    }
  }'
```

**Example Response**:
```json
{
  "message": "Custom preset saved successfully",
  "preset": {
    "id": "custom_20251109153000",
    "name": "My Custom Weights",
    "description": "Optimized for our specific use case",
    "weights": {
      "equity_score": 0.30,
      "financial_strength": 0.20,
      "organizational_capacity": 0.20,
      "community_impact": 0.20,
      "project_feasibility": 0.10
    },
    "created_at": "2025-11-09T15:30:00"
  }
}
```

#### 5. Delete Custom Preset
**DELETE** `/api/cve/weights/custom/<preset_id>`

Deletes a custom weight preset.

**Example Request**:
```bash
curl -X DELETE http://localhost:8000/api/cve/weights/custom/custom_20251109153000
```

**Example Response**:
```json
{
  "message": "Preset deleted successfully",
  "deleted_id": "custom_20251109153000"
}
```

#### 6. Compare Projects with Custom Weights
**POST** `/api/compare/custom`

Compares multiple projects using either a preset ID or custom weights.

**Example Request (Using Preset)**:
```bash
curl -X POST http://localhost:8000/api/compare/custom \
  -H "Content-Type: application/json" \
  -d '{
    "projects": [
      {
        "name": "Sunrise Apartments",
        "equity_score": 0.85,
        "financial_strength": 0.72,
        "organizational_capacity": 0.68,
        "community_impact": 0.81,
        "project_feasibility": 0.75
      },
      {
        "name": "Greenfield Housing",
        "equity_score": 0.78,
        "financial_strength": 0.88,
        "organizational_capacity": 0.85,
        "community_impact": 0.65,
        "project_feasibility": 0.82
      }
    ],
    "preset_id": "equity_focused"
  }'
```

**Example Request (Using Custom Weights)**:
```bash
curl -X POST http://localhost:8000/api/compare/custom \
  -H "Content-Type: application/json" \
  -d '{
    "projects": [...],
    "custom_weights": {
      "equity_score": 0.30,
      "financial_strength": 0.20,
      "organizational_capacity": 0.20,
      "community_impact": 0.20,
      "project_feasibility": 0.10
    }
  }'
```

**Example Response**:
```json
{
  "ranked_projects": [
    {
      "rank": 1,
      "name": "Greenfield Housing",
      "cve_score": 0.825,
      "percentile": 100.0,
      "equity_score": 0.78,
      "financial_strength": 0.88,
      "organizational_capacity": 0.85,
      "community_impact": 0.65,
      "project_feasibility": 0.82,
      "weighted_contributions": {
        "equity_score": 0.273,
        "financial_strength": 0.132,
        "organizational_capacity": 0.128,
        "community_impact": 0.130,
        "project_feasibility": 0.123
      }
    }
  ],
  "weights_used": {
    "equity_score": 0.35,
    "financial_strength": 0.15,
    "organizational_capacity": 0.15,
    "community_impact": 0.20,
    "project_feasibility": 0.15
  },
  "total_projects": 2,
  "analysis_date": "2025-11-09T15:34:29"
}
```

### Available Weight Presets

| Preset ID | Name | Focus Area | Use Case |
|-----------|------|------------|----------|
| `balanced` | Balanced (Default) | Equal consideration | General purpose evaluation |
| `equity_focused` | Equity Focused | Equity & Community | Prioritizing underserved communities |
| `financial_priority` | Financial Priority | Financial & Feasibility | Risk-averse funders |
| `capacity_building` | Capacity Building | Organizational Capacity | Supporting emerging developers |
| `community_first` | Community First | Community Impact | Community-driven initiatives |

---

## Feature 4: API-009 - Webhook Support for Integrations

### Description
Enables integration with external systems through HTTP webhooks. When specific events occur in the Arciteq platform (project analysis, bias detection, etc.), registered webhooks receive automated notifications via HTTP POST requests.

### Supported Events

| Event Type | Description | Triggered When |
|------------|-------------|----------------|
| `project_analyzed` | Project analysis completed | `/api/analyze` endpoint processes a project |
| `bias_detected` | Bias detected in analysis | Bias detection system finds issues |
| `cve_calculated` | CVE score calculated | `/api/compare` or `/api/compare/custom` completes |
| `export_generated` | Export file created | Excel/PDF export completes |
| `test_event` | Test webhook delivery | Manual webhook test triggered |

### Endpoints Implemented

#### 1. Register Webhook
**POST** `/api/webhooks`

Registers a new webhook endpoint.

**Example Request**:
```bash
curl -X POST http://localhost:8000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://your-domain.com/webhook-endpoint",
    "events": ["project_analyzed", "bias_detected"],
    "name": "My Integration Webhook"
  }'
```

**Example Response**:
```json
{
  "message": "Webhook registered successfully",
  "webhook": {
    "id": "wh_20251109153418_0",
    "url": "https://your-domain.com/webhook-endpoint",
    "events": ["project_analyzed", "bias_detected"],
    "name": "My Integration Webhook",
    "active": true,
    "created_at": "2025-11-09T15:34:18.960084"
  }
}
```

#### 2. List All Webhooks
**GET** `/api/webhooks`

Returns all registered webhooks.

**Example Request**:
```bash
curl http://localhost:8000/api/webhooks
```

**Example Response**:
```json
{
  "webhooks": [
    {
      "id": "wh_20251109153418_0",
      "url": "https://your-domain.com/webhook-endpoint",
      "events": ["project_analyzed", "bias_detected"],
      "name": "My Integration Webhook",
      "active": true,
      "created_at": "2025-11-09T15:34:18.960084"
    }
  ],
  "total": 1
}
```

#### 3. Get Webhook Details
**GET** `/api/webhooks/<webhook_id>`

Retrieves details for a specific webhook.

**Example Request**:
```bash
curl http://localhost:8000/api/webhooks/wh_20251109153418_0
```

**Example Response**:
```json
{
  "id": "wh_20251109153418_0",
  "url": "https://your-domain.com/webhook-endpoint",
  "events": ["project_analyzed", "bias_detected"],
  "name": "My Integration Webhook",
  "active": true,
  "created_at": "2025-11-09T15:34:18.960084"
}
```

#### 4. Delete Webhook
**DELETE** `/api/webhooks/<webhook_id>`

Deletes a registered webhook.

**Example Request**:
```bash
curl -X DELETE http://localhost:8000/api/webhooks/wh_20251109153418_0
```

**Example Response**:
```json
{
  "message": "Webhook deleted successfully",
  "deleted_id": "wh_20251109153418_0"
}
```

#### 5. Test Webhook
**POST** `/api/webhooks/<webhook_id>/test`

Sends a test event to verify webhook connectivity.

**Example Request**:
```bash
curl -X POST http://localhost:8000/api/webhooks/wh_20251109153418_0/test
```

**Example Response**:
```json
{
  "message": "Test webhook sent",
  "webhook_id": "wh_20251109153418_0"
}
```

**Test Webhook Payload**:
```json
{
  "event": "test_event",
  "timestamp": "2025-11-09T15:34:18.960084",
  "data": {
    "message": "This is a test webhook from Arciteq",
    "webhook_id": "wh_20251109153418_0"
  }
}
```

#### 6. View Webhook Logs
**GET** `/api/webhooks/logs`

Returns the last 50 webhook delivery logs.

**Example Request**:
```bash
curl http://localhost:8000/api/webhooks/logs
```

**Example Response**:
```json
{
  "logs": [
    {
      "webhook_id": "wh_20251109153418_0",
      "event_type": "test_event",
      "timestamp": "2025-11-09T15:34:18.960084",
      "status": "success",
      "response_code": 200,
      "response_time_ms": 245
    },
    {
      "webhook_id": "wh_20251109153418_0",
      "event_type": "project_analyzed",
      "timestamp": "2025-11-09T15:30:00.123456",
      "status": "failed",
      "error": "Connection timeout"
    }
  ],
  "total": 2
}
```

### Webhook Payload Format

All webhook deliveries use the following JSON structure:

```json
{
  "event": "event_type",
  "timestamp": "ISO 8601 timestamp",
  "data": {
    // Event-specific data
  }
}
```

**Example Payloads**:

**project_analyzed Event**:
```json
{
  "event": "project_analyzed",
  "timestamp": "2025-11-09T15:34:18.960084",
  "data": {
    "project_name": "Sunrise Apartments",
    "efs_score": 0.234,
    "friction_level": "Low"
  }
}
```

**bias_detected Event**:
```json
{
  "event": "bias_detected",
  "timestamp": "2025-11-09T15:34:18.960084",
  "data": {
    "bias_type": "geographic",
    "severity": "medium",
    "projects_affected": 3
  }
}
```

**cve_calculated Event**:
```json
{
  "event": "cve_calculated",
  "timestamp": "2025-11-09T15:34:18.960084",
  "data": {
    "total_projects": 5,
    "top_project": "Greenfield Housing",
    "top_score": 0.892
  }
}
```

**export_generated Event**:
```json
{
  "event": "export_generated",
  "timestamp": "2025-11-09T15:34:18.960084",
  "data": {
    "export_type": "efs_excel",
    "project_name": "Sunrise Apartments"
  }
}
```

### Webhook Delivery Behavior

- **Timeout**: 5 seconds per webhook delivery
- **Method**: HTTP POST with JSON body
- **Headers**: `Content-Type: application/json`
- **Retry Policy**: Currently no automatic retries (future enhancement)
- **Logging**: Last 100 delivery attempts are stored in memory
- **Async**: Webhooks are triggered asynchronously and don't block the main request

### Security Considerations

1. **HTTPS Recommended**: Always use HTTPS URLs for production webhooks
2. **Validation**: Verify webhook payloads using timestamps and event data
3. **IP Filtering**: Consider implementing IP allowlisting on your webhook endpoint
4. **Secrets** (Future): Webhook signatures will be added in a future update

---

## Testing the Features

### Test CVE Custom Weights

```bash
# 1. List available presets
curl http://localhost:8000/api/cve/weights/presets

# 2. Compare projects with equity-focused preset
curl -X POST http://localhost:8000/api/compare/custom \
  -H "Content-Type: application/json" \
  -d '{
    "projects": [
      {
        "name": "Project A",
        "equity_score": 0.85,
        "financial_strength": 0.70,
        "organizational_capacity": 0.75,
        "community_impact": 0.80,
        "project_feasibility": 0.72
      },
      {
        "name": "Project B",
        "equity_score": 0.65,
        "financial_strength": 0.90,
        "organizational_capacity": 0.85,
        "community_impact": 0.60,
        "project_feasibility": 0.88
      }
    ],
    "preset_id": "equity_focused"
  }'

# 3. Validate custom weights
curl -X POST http://localhost:8000/api/cve/weights/validate \
  -H "Content-Type: application/json" \
  -d '{
    "weights": {
      "equity_score": 0.40,
      "financial_strength": 0.20,
      "organizational_capacity": 0.15,
      "community_impact": 0.15,
      "project_feasibility": 0.10
    }
  }'
```

### Test Webhook Integration

```bash
# 1. Register a webhook (use webhook.site for testing)
curl -X POST http://localhost:8000/api/webhooks \
  -H "Content-Type: application/json" \
  -d '{
    "url": "https://webhook.site/unique-id",
    "events": ["project_analyzed", "export_generated"],
    "name": "Test Webhook"
  }'

# 2. Test the webhook
# Note: Replace webhook_id with the actual ID from step 1
curl -X POST http://localhost:8000/api/webhooks/wh_20251109153418_0/test

# 3. Trigger an actual event by analyzing a project
curl -X POST http://localhost:8000/api/analyze \
  -H "Content-Type: application/json" \
  -d '{
    "name": "Test Project",
    "location": "Chicago, IL",
    "sponsor_type": "Nonprofit",
    "total_cost": 5000000,
    "lihtc_amount": 1000000,
    "units": 50,
    "ami_targeting": "60%"
  }'

# 4. Check webhook delivery logs
curl http://localhost:8000/api/webhooks/logs

# 5. List all webhooks
curl http://localhost:8000/api/webhooks

# 6. Delete the webhook when done testing
curl -X DELETE http://localhost:8000/api/webhooks/wh_20251109153418_0
```

---

## Implementation Details

### Technical Stack
- **Python**: 3.11
- **Dependencies**:
  - `requests==2.31.0` (for webhook HTTP calls)
  - Existing Flask dependencies

### Storage
- **Weight Presets**: In-memory dictionaries (5 default presets)
- **Custom Presets**: In-memory dictionary (will be migrated to database)
- **Webhooks**: In-memory dictionary (will be migrated to database)
- **Webhook Logs**: In-memory list, capped at 100 entries (will be migrated to database)

### Future Enhancements
1. **Database Persistence**: Migrate presets and webhooks to PostgreSQL
2. **Webhook Retry Logic**: Implement exponential backoff retry mechanism
3. **Webhook Signatures**: Add HMAC signatures for security
4. **Rate Limiting**: Per-webhook rate limits to prevent abuse
5. **Webhook Analytics**: Dashboard showing delivery success rates
6. **Batch Webhooks**: Send multiple events in a single payload
7. **Custom Headers**: Allow users to specify custom HTTP headers

---

## API Endpoint Summary

### CVE Custom Weights (6 Endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/cve/weights/presets` | List all presets |
| GET | `/api/cve/weights/preset/<id>` | Get specific preset |
| POST | `/api/cve/weights/validate` | Validate custom weights |
| POST | `/api/cve/weights/custom` | Save custom preset |
| DELETE | `/api/cve/weights/custom/<id>` | Delete custom preset |
| POST | `/api/compare/custom` | Compare with custom/preset weights |

### Webhooks (6 Endpoints)
| Method | Endpoint | Description |
|--------|----------|-------------|
| GET | `/api/webhooks` | List all webhooks |
| POST | `/api/webhooks` | Register new webhook |
| GET | `/api/webhooks/<id>` | Get webhook details |
| DELETE | `/api/webhooks/<id>` | Delete webhook |
| POST | `/api/webhooks/<id>/test` | Test webhook delivery |
| GET | `/api/webhooks/logs` | View delivery logs |

---

## Support & Troubleshooting

### Common Issues

**Weight Validation Fails**:
- Ensure all 5 criteria are present in the weights object
- Verify weights sum to exactly 1.0 (±0.01 tolerance)
- Check that all weights are between 0 and 1

**Webhook Not Receiving Events**:
- Verify webhook URL is publicly accessible
- Check webhook logs: `GET /api/webhooks/logs`
- Test webhook manually: `POST /api/webhooks/<id>/test`
- Ensure webhook is active and events are subscribed

**Webhook Timeout**:
- Webhook endpoints must respond within 5 seconds
- Consider implementing async processing on your webhook receiver
- Check network connectivity and firewall rules

---

**Arciteq** - AI-Powered Bias Elimination for Affordable Housing Finance
