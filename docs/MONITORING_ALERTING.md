# Monitoring & Alerting Strategy

**Version:** 1.0
**Last Updated:** Session 28
**Feature:** INFRA-003 - Comprehensive Monitoring & Alerting

---

## Executive Summary

This document outlines the comprehensive monitoring and alerting strategy for the ArctiEQ platform. It covers application metrics, infrastructure monitoring, logging strategies, alerting rules, and observability best practices to ensure system health, performance, and reliability.

---

## Table of Contents

1. [Overview](#overview)
2. [Monitoring Architecture](#monitoring-architecture)
3. [AWS CloudWatch Integration](#aws-cloudwatch-integration)
4. [Application Performance Monitoring](#application-performance-monitoring)
5. [Logging Strategy](#logging-strategy)
6. [Metrics Collection](#metrics-collection)
7. [Alerting Rules & Thresholds](#alerting-rules--thresholds)
8. [Dashboards & Visualization](#dashboards--visualization)
9. [On-Call & Incident Response](#on-call--incident-response)
10. [Cost Monitoring](#cost-monitoring)

---

## Overview

### Monitoring Goals

- **Visibility**: Real-time insight into system health and performance
- **Proactive Detection**: Identify issues before they impact users
- **Root Cause Analysis**: Quickly diagnose and resolve incidents
- **Performance Optimization**: Track and improve application performance
- **Compliance**: Meet audit and regulatory requirements

### Key Metrics (Golden Signals)

1. **Latency**: How long it takes to service a request
2. **Traffic**: How much demand is being placed on the system
3. **Errors**: The rate of requests that fail
4. **Saturation**: How "full" the service is (CPU, memory, disk)

### Technology Stack

- **AWS CloudWatch**: Logs, metrics, alarms
- **Sentry**: Error tracking and performance monitoring
- **Prometheus** (optional): Time-series metrics collection
- **Grafana** (optional): Advanced visualization
- **PagerDuty**: On-call alerting and incident management
- **Datadog** (alternative): All-in-one monitoring solution

---

## Monitoring Architecture

```
┌─────────────────────────────────────────────────────────────────┐
│                      Application Layer                          │
├─────────────────────────────────────────────────────────────────┤
│  Backend (Flask)          Frontend (React)                      │
│  • Custom Metrics         • Error Tracking (Sentry)             │
│  • Structured Logging     • Performance Monitoring              │
│  • Health Endpoints       • User Analytics                      │
└──────────────┬────────────────────────┬─────────────────────────┘
               │                        │
               ▼                        ▼
┌──────────────────────────┐   ┌──────────────────────────┐
│    AWS CloudWatch        │   │    Sentry.io             │
│  • Logs Aggregation      │   │  • Error Tracking        │
│  • Metrics Collection    │   │  • Performance Traces    │
│  • Alarms & Thresholds   │   │  • Release Tracking      │
└──────────────┬───────────┘   └──────────────────────────┘
               │
               ▼
┌──────────────────────────────────────────────────────────────────┐
│                    Infrastructure Layer                          │
├──────────────────────────────────────────────────────────────────┤
│  ECS Metrics     RDS Metrics     ALB Metrics     S3 Metrics      │
│  • CPU/Memory    • Connections   • Request Rate  • Storage       │
│  • Task Count    • Latency       • 5xx Errors    • GET/PUT       │
│  • Network I/O   • Disk IOPS     • Target Health • Access Logs   │
└──────────────────────────┬───────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                    Alerting & Notification                       │
├──────────────────────────────────────────────────────────────────┤
│  CloudWatch Alarms → SNS → Slack/Email/PagerDuty                │
│  Sentry Alerts → Email/Slack                                    │
│  Cost Anomalies → AWS Budgets → Email                           │
└──────────────────────────────────────────────────────────────────┘
                           │
                           ▼
┌──────────────────────────────────────────────────────────────────┐
│                  Visualization & Analysis                        │
├──────────────────────────────────────────────────────────────────┤
│  • CloudWatch Dashboards   • Grafana (optional)                 │
│  • Sentry Dashboards       • Custom Analytics                   │
│  • Cost Explorer           • Business Intelligence              │
└──────────────────────────────────────────────────────────────────┘
```

---

## AWS CloudWatch Integration

### Log Groups Structure

```
/aws/ecs/arctieq-prod/backend          # Backend application logs
/aws/ecs/arctieq-prod/websocket        # WebSocket server logs
/aws/rds/instance/arctieq-prod-db/     # Database logs
  ├── postgresql                       # PostgreSQL query logs
  └── error                            # PostgreSQL error logs
/aws/lambda/arctieq-*                  # Lambda function logs
/aws/elasticloadbalancing/app/arctieq-prod-alb  # ALB access logs
```

### Log Retention Policy

| Log Group | Retention Period | Reasoning |
|-----------|------------------|-----------|
| Backend Application | 30 days | Balance cost vs debugging needs |
| WebSocket | 14 days | High volume, less critical |
| RDS Error Logs | 90 days | Compliance, troubleshooting |
| RDS Query Logs | 7 days | High volume, performance analysis |
| ALB Access Logs | 30 days | Security audits, traffic analysis |
| Lambda Functions | 14 days | Event-driven, less frequent |

### CloudWatch Metrics Namespace

```
ArctiEQ/Application
├── API
│   ├── RequestCount (per endpoint)
│   ├── ResponseTime (p50, p95, p99)
│   ├── ErrorRate (4xx, 5xx)
│   └── ActiveConnections
├── Database
│   ├── QueryDuration (per query type)
│   ├── ConnectionPoolUtilization
│   └── SlowQueryCount
├── Business
│   ├── ProjectsCreated
│   ├── ProjectsApproved
│   ├── MLPredictionsRun
│   └── ActiveUsers
└── System
    ├── MemoryUtilization
    ├── DiskUsage
    └── CacheHitRate
```

### CloudWatch Logs Insights Queries

**1. Top 10 Slowest API Endpoints (Last Hour)**
```sql
fields @timestamp, request_path, response_time_ms
| filter @message like /API Request/
| sort response_time_ms desc
| limit 10
```

**2. Error Rate by Endpoint**
```sql
fields request_path, status_code
| filter status_code >= 400
| stats count() as error_count by request_path, status_code
| sort error_count desc
```

**3. Database Connection Pool Metrics**
```sql
fields @timestamp, pool_size, pool_available, pool_overflow
| filter @message like /Database Pool/
| stats avg(pool_size) as avg_size,
        min(pool_available) as min_available,
        max(pool_overflow) as max_overflow
        by bin(5m)
```

**4. User Authentication Events**
```sql
fields @timestamp, user_id, event_type, ip_address
| filter event_type in ["login", "logout", "failed_login"]
| sort @timestamp desc
| limit 100
```

**5. WebSocket Connection Metrics**
```sql
fields @timestamp, event, connection_id, room
| filter @message like /WebSocket/
| stats count() as event_count by event, room
```

---

## Application Performance Monitoring

### Backend Instrumentation (Flask)

**Custom Middleware for Request Tracking**
```python
# backend/app/middleware/monitoring.py
import time
import logging
from functools import wraps
from flask import request, g
import boto3

logger = logging.getLogger(__name__)
cloudwatch = boto3.client('cloudwatch', region_name='us-west-2')

def track_request_metrics(f):
    """Decorator to track API request metrics"""
    @wraps(f)
    def decorated_function(*args, **kwargs):
        g.start_time = time.time()

        try:
            response = f(*args, **kwargs)
            status_code = response.status_code if hasattr(response, 'status_code') else 200

            duration_ms = (time.time() - g.start_time) * 1000

            # Log structured data
            logger.info(
                "API Request",
                extra={
                    'method': request.method,
                    'path': request.path,
                    'status_code': status_code,
                    'response_time_ms': duration_ms,
                    'user_id': getattr(g, 'user_id', None),
                    'ip_address': request.remote_addr
                }
            )

            # Send custom metric to CloudWatch
            cloudwatch.put_metric_data(
                Namespace='ArctiEQ/Application',
                MetricData=[
                    {
                        'MetricName': 'ResponseTime',
                        'Value': duration_ms,
                        'Unit': 'Milliseconds',
                        'Dimensions': [
                            {'Name': 'Endpoint', 'Value': request.path},
                            {'Name': 'Method', 'Value': request.method}
                        ]
                    },
                    {
                        'MetricName': 'RequestCount',
                        'Value': 1,
                        'Unit': 'Count',
                        'Dimensions': [
                            {'Name': 'Endpoint', 'Value': request.path},
                            {'Name': 'StatusCode', 'Value': str(status_code)}
                        ]
                    }
                ]
            )

            return response

        except Exception as e:
            duration_ms = (time.time() - g.start_time) * 1000

            logger.error(
                "API Request Failed",
                extra={
                    'method': request.method,
                    'path': request.path,
                    'error': str(e),
                    'response_time_ms': duration_ms
                },
                exc_info=True
            )

            # Send error metric
            cloudwatch.put_metric_data(
                Namespace='ArctiEQ/Application',
                MetricData=[
                    {
                        'MetricName': 'ErrorCount',
                        'Value': 1,
                        'Unit': 'Count',
                        'Dimensions': [
                            {'Name': 'Endpoint', 'Value': request.path},
                            {'Name': 'ErrorType', 'Value': type(e).__name__}
                        ]
                    }
                ]
            )

            raise

    return decorated_function


# Apply to all routes
from app import app

@app.before_request
def before_request():
    g.start_time = time.time()
    g.request_id = request.headers.get('X-Request-ID', str(uuid.uuid4()))

@app.after_request
def after_request(response):
    if hasattr(g, 'start_time'):
        duration_ms = (time.time() - g.start_time) * 1000
        response.headers['X-Response-Time'] = f"{duration_ms:.2f}ms"
        response.headers['X-Request-ID'] = g.request_id
    return response
```

**Structured Logging Configuration**
```python
# backend/app/config/logging.py
import logging
import json
from datetime import datetime

class JSONFormatter(logging.Formatter):
    """Format logs as JSON for CloudWatch Logs Insights"""

    def format(self, record):
        log_data = {
            'timestamp': datetime.utcnow().isoformat(),
            'level': record.levelname,
            'logger': record.name,
            'message': record.getMessage(),
            'module': record.module,
            'function': record.funcName,
            'line': record.lineno
        }

        # Add extra fields
        if hasattr(record, 'user_id'):
            log_data['user_id'] = record.user_id
        if hasattr(record, 'request_path'):
            log_data['request_path'] = record.request_path
        if hasattr(record, 'response_time_ms'):
            log_data['response_time_ms'] = record.response_time_ms

        # Add exception info if present
        if record.exc_info:
            log_data['exception'] = self.formatException(record.exc_info)

        return json.dumps(log_data)

# Configure logging
logging.basicConfig(
    level=logging.INFO,
    format='%(message)s',
    handlers=[
        logging.StreamHandler()  # CloudWatch captures stdout
    ]
)

# Apply JSON formatter
for handler in logging.root.handlers:
    handler.setFormatter(JSONFormatter())
```

### Frontend Monitoring (Sentry)

**Sentry Integration**
```javascript
// frontend/src/main.jsx
import * as Sentry from "@sentry/react";
import { BrowserTracing } from "@sentry/tracing";

Sentry.init({
  dsn: import.meta.env.VITE_SENTRY_DSN,
  integrations: [
    new BrowserTracing(),
    new Sentry.Replay({
      maskAllText: true,
      blockAllMedia: true,
    }),
  ],

  // Performance Monitoring
  tracesSampleRate: 1.0,  // 100% of transactions
  tracePropagationTargets: ["localhost", "api.arctieq.com"],

  // Session Replay
  replaysSessionSampleRate: 0.1,  // 10% of sessions
  replaysOnErrorSampleRate: 1.0,  // 100% of sessions with errors

  environment: import.meta.env.VITE_ENVIRONMENT,
  release: import.meta.env.VITE_APP_VERSION,

  beforeSend(event, hint) {
    // Filter out non-critical errors
    if (event.exception) {
      const error = hint.originalException;
      if (error && error.message && error.message.includes('ResizeObserver')) {
        return null;  // Ignore ResizeObserver errors
      }
    }
    return event;
  },
});
```

**Custom Performance Tracking**
```javascript
// frontend/src/utils/monitoring.js
import * as Sentry from "@sentry/react";

export const trackAPICall = async (endpoint, options) => {
  const transaction = Sentry.startTransaction({
    op: "http.client",
    name: `API ${options.method || 'GET'} ${endpoint}`,
  });

  try {
    const response = await fetch(endpoint, options);

    transaction.setStatus(response.ok ? "ok" : "unknown_error");
    transaction.setData("http.status_code", response.status);

    return response;
  } catch (error) {
    transaction.setStatus("internal_error");
    Sentry.captureException(error);
    throw error;
  } finally {
    transaction.finish();
  }
};

export const trackComponentRender = (componentName) => {
  const span = Sentry.startSpan({
    op: "react.render",
    description: componentName,
  });

  return () => span.finish();
};
```

---

## Logging Strategy

### Log Levels

| Level | Usage | Examples |
|-------|-------|----------|
| **DEBUG** | Detailed diagnostic info (dev only) | Variable values, function calls |
| **INFO** | General informational messages | Request received, user logged in |
| **WARNING** | Warning messages (potential issues) | Deprecated API usage, slow query |
| **ERROR** | Error events (still functioning) | Failed API call, validation error |
| **CRITICAL** | Critical errors (system failure) | Database down, out of memory |

### Structured Logging Format

**Standard Log Entry:**
```json
{
  "timestamp": "2024-01-15T12:34:56.789Z",
  "level": "INFO",
  "logger": "app.routes.projects",
  "message": "Project created successfully",
  "request_id": "550e8400-e29b-41d4-a716-446655440000",
  "user_id": 123,
  "project_id": 456,
  "response_time_ms": 145.23,
  "metadata": {
    "project_name": "Affordable Housing Complex",
    "total_cost": 5000000
  }
}
```

**Error Log Entry:**
```json
{
  "timestamp": "2024-01-15T12:35:10.123Z",
  "level": "ERROR",
  "logger": "app.services.ml_service",
  "message": "ML prediction failed",
  "request_id": "550e8400-e29b-41d4-a716-446655440001",
  "user_id": 123,
  "project_id": 456,
  "error_type": "ConnectionError",
  "error_message": "Failed to connect to ML service",
  "stack_trace": "Traceback (most recent call last):\n  File ...",
  "metadata": {
    "ml_service_url": "http://ml-service:5000",
    "retry_count": 3
  }
}
```

### Log Aggregation Pipeline

```
Application Logs (stdout)
         ↓
  CloudWatch Logs Agent
         ↓
  CloudWatch Log Groups
         ↓
    Log Insights Queries
         ↓
  ┌──────────────────────┐
  │ Analysis & Alerting  │
  ├──────────────────────┤
  │ • Error Rate Trends  │
  │ • Slow Query Detection
  │ • Security Events    │
  │ • Anomaly Detection  │
  └──────────────────────┘
```

### Security & Compliance Logging

**Audit Log Events:**
- User authentication (login, logout, failed attempts)
- Authorization changes (role assignments, permissions)
- Data access (sensitive data queries)
- Configuration changes (settings, feature flags)
- Administrative actions (user creation, deletion)

**PII Redaction:**
```python
import re

def redact_pii(log_message):
    """Redact personally identifiable information from logs"""
    # Redact email addresses
    log_message = re.sub(r'\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Z|a-z]{2,}\b', '[EMAIL_REDACTED]', log_message)

    # Redact SSN
    log_message = re.sub(r'\b\d{3}-\d{2}-\d{4}\b', '[SSN_REDACTED]', log_message)

    # Redact phone numbers
    log_message = re.sub(r'\b\d{3}[-.]?\d{3}[-.]?\d{4}\b', '[PHONE_REDACTED]', log_message)

    # Redact credit card numbers
    log_message = re.sub(r'\b\d{4}[-\s]?\d{4}[-\s]?\d{4}[-\s]?\d{4}\b', '[CC_REDACTED]', log_message)

    return log_message
```

---

## Metrics Collection

### Custom Application Metrics

**Business Metrics (Daily):**
```python
# backend/app/utils/metrics.py
import boto3
from datetime import datetime

cloudwatch = boto3.client('cloudwatch')

def track_project_created(project_type, total_cost):
    """Track project creation metrics"""
    cloudwatch.put_metric_data(
        Namespace='ArctiEQ/Business',
        MetricData=[
            {
                'MetricName': 'ProjectsCreated',
                'Value': 1,
                'Unit': 'Count',
                'Timestamp': datetime.utcnow(),
                'Dimensions': [
                    {'Name': 'ProjectType', 'Value': project_type}
                ]
            },
            {
                'MetricName': 'TotalProjectCost',
                'Value': total_cost,
                'Unit': 'None',
                'Timestamp': datetime.utcnow()
            }
        ]
    )

def track_ml_prediction(prediction_type, confidence, processing_time_ms):
    """Track ML prediction metrics"""
    cloudwatch.put_metric_data(
        Namespace='ArctiEQ/ML',
        MetricData=[
            {
                'MetricName': 'PredictionsRun',
                'Value': 1,
                'Unit': 'Count',
                'Dimensions': [
                    {'Name': 'PredictionType', 'Value': prediction_type}
                ]
            },
            {
                'MetricName': 'PredictionConfidence',
                'Value': confidence,
                'Unit': 'Percent',
                'Dimensions': [
                    {'Name': 'PredictionType', 'Value': prediction_type}
                ]
            },
            {
                'MetricName': 'PredictionProcessingTime',
                'Value': processing_time_ms,
                'Unit': 'Milliseconds'
            }
        ]
    )
```

### Infrastructure Metrics (AWS)

**ECS Metrics:**
- CPUUtilization (Target: <70%)
- MemoryUtilization (Target: <80%)
- TaskCount (Min: 2, Max: 10)
- NetworkRxBytes, NetworkTxBytes

**RDS Metrics:**
- CPUUtilization (Target: <70%)
- DatabaseConnections (Monitor for connection leaks)
- ReadLatency, WriteLatency (Target: <10ms)
- FreeableMemory (Monitor for memory pressure)
- DiskQueueDepth (Target: <10)

**ALB Metrics:**
- RequestCount (Track traffic patterns)
- TargetResponseTime (Target: <500ms p99)
- HTTPCode_Target_5XX_Count (Target: <1% of requests)
- HealthyHostCount (Must be ≥1 at all times)
- UnHealthyHostCount (Target: 0)

---

## Alerting Rules & Thresholds

### Critical Alerts (Page Immediately)

**1. Backend Service Down**
```yaml
Metric: AWS/ECS/HealthyHostCount
Condition: < 1 for 2 consecutive periods (2 minutes)
Action: Page on-call engineer via PagerDuty
Severity: Critical
```

**2. Database Connection Failure**
```yaml
Metric: Custom/Database/ConnectionPoolExhausted
Condition: > 0 for 1 period (1 minute)
Action: Page on-call engineer + DBA
Severity: Critical
```

**3. High Error Rate**
```yaml
Metric: AWS/ApplicationELB/HTTPCode_Target_5XX_Count
Condition: > 50 requests in 5 minutes
Action: Page on-call engineer
Severity: Critical
```

**4. RDS Storage Full**
```yaml
Metric: AWS/RDS/FreeStorageSpace
Condition: < 5 GB
Action: Page on-call engineer + DBA
Severity: Critical
```

### High Priority Alerts (Slack + Email)

**5. Elevated Response Time**
```yaml
Metric: AWS/ApplicationELB/TargetResponseTime
Condition: p99 > 2 seconds for 10 minutes
Action: Slack #alerts + Email
Severity: High
```

**6. High CPU Utilization**
```yaml
Metric: AWS/ECS/CPUUtilization
Condition: > 80% for 10 minutes
Action: Slack #alerts
Severity: High
```

**7. Database Slow Queries**
```yaml
Metric: Custom/Database/SlowQueryCount
Condition: > 10 in 5 minutes
Action: Slack #database-alerts
Severity: High
```

**8. Authentication Failures Spike**
```yaml
Metric: Custom/Auth/FailedLoginAttempts
Condition: > 50 in 5 minutes
Action: Slack #security-alerts + Email
Severity: High (Potential security incident)
```

### Warning Alerts (Slack Only)

**9. Memory Utilization High**
```yaml
Metric: AWS/ECS/MemoryUtilization
Condition: > 70% for 15 minutes
Action: Slack #alerts
Severity: Warning
```

**10. Database Connection Pool Low**
```yaml
Metric: Custom/Database/AvailableConnections
Condition: < 10 for 5 minutes
Action: Slack #database-alerts
Severity: Warning
```

**11. Disk Usage High**
```yaml
Metric: AWS/RDS/FreeStorageSpace
Condition: < 20% of total
Action: Slack #alerts
Severity: Warning
```

### CloudWatch Alarm Configuration

```python
# terraform/modules/monitoring/cloudwatch_alarms.tf
resource "aws_cloudwatch_metric_alarm" "backend_service_down" {
  alarm_name          = "arctieq-prod-backend-service-down"
  comparison_operator = "LessThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "HealthyHostCount"
  namespace           = "AWS/ApplicationELB"
  period              = "60"
  statistic           = "Minimum"
  threshold           = "1"
  alarm_description   = "CRITICAL: Backend service has no healthy hosts"
  treat_missing_data  = "breaching"

  dimensions = {
    TargetGroup  = aws_lb_target_group.backend.arn_suffix
    LoadBalancer = aws_lb.main.arn_suffix
  }

  alarm_actions = [
    aws_sns_topic.critical_alerts.arn
  ]

  ok_actions = [
    aws_sns_topic.critical_alerts.arn
  ]
}

resource "aws_cloudwatch_metric_alarm" "high_error_rate" {
  alarm_name          = "arctieq-prod-high-error-rate"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "1"
  metric_name         = "HTTPCode_Target_5XX_Count"
  namespace           = "AWS/ApplicationELB"
  period              = "300"
  statistic           = "Sum"
  threshold           = "50"
  alarm_description   = "CRITICAL: High 5xx error rate (>50 in 5 min)"

  dimensions = {
    LoadBalancer = aws_lb.main.arn_suffix
  }

  alarm_actions = [aws_sns_topic.critical_alerts.arn]
}

resource "aws_cloudwatch_metric_alarm" "rds_cpu_high" {
  alarm_name          = "arctieq-prod-rds-cpu-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "CPUUtilization"
  namespace           = "AWS/RDS"
  period              = "300"
  statistic           = "Average"
  threshold           = "80"
  alarm_description   = "HIGH: RDS CPU utilization >80%"

  dimensions = {
    DBInstanceIdentifier = aws_db_instance.main.id
  }

  alarm_actions = [aws_sns_topic.high_priority_alerts.arn]
}
```

---

## Dashboards & Visualization

### CloudWatch Dashboard (Main Overview)

```json
{
  "widgets": [
    {
      "type": "metric",
      "properties": {
        "title": "API Request Rate",
        "metrics": [
          ["AWS/ApplicationELB", "RequestCount", {"stat": "Sum", "period": 60}]
        ],
        "region": "us-west-2",
        "yAxis": {"left": {"label": "Requests/min"}}
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "API Response Time (p50, p95, p99)",
        "metrics": [
          ["AWS/ApplicationELB", "TargetResponseTime", {"stat": "p50"}],
          ["...", {"stat": "p95"}],
          ["...", {"stat": "p99"}]
        ],
        "region": "us-west-2",
        "yAxis": {"left": {"label": "Seconds"}}
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "Error Rate (4xx, 5xx)",
        "metrics": [
          ["AWS/ApplicationELB", "HTTPCode_Target_4XX_Count", {"stat": "Sum", "color": "#ff9900"}],
          [".", "HTTPCode_Target_5XX_Count", {"stat": "Sum", "color": "#d62728"}]
        ],
        "region": "us-west-2",
        "yAxis": {"left": {"label": "Count"}}
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "ECS Task CPU & Memory",
        "metrics": [
          ["AWS/ECS", "CPUUtilization", {"stat": "Average"}],
          [".", "MemoryUtilization", {"stat": "Average"}]
        ],
        "region": "us-west-2",
        "yAxis": {"left": {"label": "Percent"}}
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "Database Connections",
        "metrics": [
          ["AWS/RDS", "DatabaseConnections", {"stat": "Average"}]
        ],
        "region": "us-west-2",
        "yAxis": {"left": {"label": "Connections"}}
      }
    },
    {
      "type": "log",
      "properties": {
        "title": "Recent Errors (Last Hour)",
        "query": "SOURCE '/aws/ecs/arctieq-prod/backend'\n| fields @timestamp, level, message, error_message\n| filter level = 'ERROR'\n| sort @timestamp desc\n| limit 20",
        "region": "us-west-2"
      }
    }
  ]
}
```

### Business Metrics Dashboard

```json
{
  "widgets": [
    {
      "type": "metric",
      "properties": {
        "title": "Projects Created (Daily)",
        "metrics": [
          ["ArctiEQ/Business", "ProjectsCreated", {"stat": "Sum", "period": 86400}]
        ],
        "region": "us-west-2"
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "ML Predictions Run",
        "metrics": [
          ["ArctiEQ/ML", "PredictionsRun", {"stat": "Sum", "period": 3600}]
        ],
        "region": "us-west-2"
      }
    },
    {
      "type": "metric",
      "properties": {
        "title": "Active Users (Hourly)",
        "metrics": [
          ["ArctiEQ/Business", "ActiveUsers", {"stat": "Sum", "period": 3600}]
        ],
        "region": "us-west-2"
      }
    }
  ]
}
```

### Grafana Dashboard (Optional - Advanced)

**Prometheus Metrics Export:**
```python
# backend/app/utils/prometheus.py
from prometheus_client import Counter, Histogram, Gauge, generate_latest
from flask import Response

# Define metrics
REQUEST_COUNT = Counter('http_requests_total', 'Total HTTP requests', ['method', 'endpoint', 'status'])
REQUEST_LATENCY = Histogram('http_request_duration_seconds', 'HTTP request latency', ['method', 'endpoint'])
ACTIVE_CONNECTIONS = Gauge('websocket_active_connections', 'Active WebSocket connections')
DB_CONNECTIONS = Gauge('database_connections_active', 'Active database connections')

@app.route('/metrics')
def metrics():
    """Prometheus metrics endpoint"""
    return Response(generate_latest(), mimetype='text/plain')
```

**Grafana Panels:**
1. Request Rate (Requests/sec)
2. Latency Heatmap (p50, p95, p99)
3. Error Rate (Errors/sec by endpoint)
4. WebSocket Connections (Active connections over time)
5. Database Pool Utilization (%)

---

## On-Call & Incident Response

### On-Call Rotation

**Schedule:**
- Primary on-call: 1-week rotation
- Secondary on-call: Escalation after 15 minutes
- DBA on-call: For database-specific issues

**PagerDuty Integration:**
```python
# backend/app/utils/pagerduty.py
import requests

PAGERDUTY_INTEGRATION_KEY = "your-integration-key"

def trigger_incident(title, severity, description, details=None):
    """Trigger PagerDuty incident"""
    payload = {
        "routing_key": PAGERDUTY_INTEGRATION_KEY,
        "event_action": "trigger",
        "payload": {
            "summary": title,
            "severity": severity,  # critical, error, warning, info
            "source": "arctieq-prod",
            "custom_details": details or {}
        }
    }

    response = requests.post(
        "https://events.pagerduty.com/v2/enqueue",
        json=payload
    )

    return response.json()

# Usage
trigger_incident(
    title="Backend Service Down - No Healthy Hosts",
    severity="critical",
    description="All ECS tasks are unhealthy",
    details={
        "cluster": "arctieq-prod",
        "service": "arctieq-backend-prod",
        "healthy_count": 0
    }
)
```

### Incident Response Runbook

**1. Service Down Incident**
```bash
# Check ECS service status
aws ecs describe-services \
  --cluster arctieq-prod \
  --services arctieq-backend-prod

# Check recent task failures
aws ecs list-tasks \
  --cluster arctieq-prod \
  --service-name arctieq-backend-prod \
  --desired-status STOPPED

# View task logs
aws logs tail /aws/ecs/arctieq-prod/backend --follow

# Emergency scale up
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --desired-count 5

# Rollback to previous task definition
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --task-definition arctieq-backend-prod:42
```

**2. Database Connection Issue**
```bash
# Check active connections
psql $DATABASE_URL -c "SELECT count(*) FROM pg_stat_activity;"

# Kill long-running queries
psql $DATABASE_URL -c "SELECT pg_terminate_backend(pid) FROM pg_stat_activity WHERE state = 'active' AND query_start < NOW() - INTERVAL '10 minutes';"

# Check connection pool status
# (View application logs for pool metrics)

# Restart backend service (drains connections)
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --force-new-deployment
```

**3. High Error Rate**
```bash
# Check CloudWatch Logs for errors in last 10 minutes
aws logs tail /aws/ecs/arctieq-prod/backend \
  --since 10m \
  --filter-pattern "ERROR"

# Check Sentry for error spike
# (View Sentry dashboard)

# Check ALB target health
aws elbv2 describe-target-health \
  --target-group-arn arn:aws:elasticloadbalancing:...

# If needed, rollback deployment
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --task-definition arctieq-backend-prod:42
```

### Post-Incident Review (PIR)

**Template:**
```markdown
# Post-Incident Review: [Incident Title]

**Date:** 2024-01-15
**Duration:** 45 minutes (12:00 PM - 12:45 PM PST)
**Severity:** High
**Responders:** Alice (Primary), Bob (Secondary)

## Summary
Brief description of what happened.

## Timeline
- 12:00 PM: Alert triggered (High 5xx error rate)
- 12:05 PM: On-call engineer paged
- 12:10 PM: Root cause identified (database connection leak)
- 12:25 PM: Fix deployed (connection pool configuration update)
- 12:45 PM: Service fully recovered

## Root Cause
Connection pool was not releasing connections after long-running queries, causing pool exhaustion.

## Impact
- 500+ user requests failed (5xx errors)
- ~10% of active users affected
- No data loss

## Resolution
- Updated connection pool configuration (max_overflow=10)
- Added connection timeout (30 seconds)
- Restarted backend service

## Action Items
1. [Alice] Add connection pool metrics dashboard (Due: 2024-01-20)
2. [Bob] Implement connection leak detection alerts (Due: 2024-01-22)
3. [Team] Review database query patterns for long-running queries (Due: 2024-01-25)

## Lessons Learned
- Need better connection pool monitoring
- Should have load tested with realistic connection patterns
```

---

## Cost Monitoring

### AWS Cost Anomaly Detection

**Setup:**
```bash
# Enable Cost Anomaly Detection
aws ce create-anomaly-monitor \
  --anomaly-monitor Name=ArctiEQ-CostMonitor,MonitorType=CUSTOM \
  --cost-expression file://cost-filter.json

# Create subscription for alerts
aws ce create-anomaly-subscription \
  --anomaly-subscription Name=ArctiEQ-CostAlerts,Frequency=DAILY \
  --subscribers Type=EMAIL,Address=team@arctieq.com \
  --threshold-expression file://threshold.json
```

### Daily Cost Reports

**Lambda Function for Daily Cost Report:**
```python
# lambda/daily_cost_report.py
import boto3
from datetime import datetime, timedelta

ce_client = boto3.client('ce')

def lambda_handler(event, context):
    """Generate daily cost report and send to Slack"""

    # Get yesterday's costs
    end = datetime.now().date()
    start = end - timedelta(days=1)

    response = ce_client.get_cost_and_usage(
        TimePeriod={
            'Start': start.strftime('%Y-%m-%d'),
            'End': end.strftime('%Y-%m-%d')
        },
        Granularity='DAILY',
        Metrics=['UnblendedCost'],
        GroupBy=[
            {'Type': 'DIMENSION', 'Key': 'SERVICE'}
        ]
    )

    # Parse results
    total_cost = 0
    services = []

    for result in response['ResultsByTime']:
        for group in result['Groups']:
            service = group['Keys'][0]
            cost = float(group['Metrics']['UnblendedCost']['Amount'])
            total_cost += cost
            services.append((service, cost))

    # Sort by cost
    services.sort(key=lambda x: x[1], reverse=True)

    # Format Slack message
    message = f"💰 *Daily AWS Cost Report* ({start})\n\n"
    message += f"*Total: ${total_cost:.2f}*\n\n"
    message += "*Top Services:*\n"

    for service, cost in services[:10]:
        message += f"• {service}: ${cost:.2f}\n"

    # Send to Slack
    # ... (Slack webhook code)

    return {'statusCode': 200}
```

### Budget Alerts

```bash
# Create AWS Budget
aws budgets create-budget \
  --account-id ACCOUNT_ID \
  --budget file://monthly-budget.json \
  --notifications-with-subscribers file://budget-notifications.json
```

**monthly-budget.json:**
```json
{
  "BudgetName": "ArctiEQ-Monthly-Budget",
  "BudgetLimit": {
    "Amount": "700",
    "Unit": "USD"
  },
  "TimeUnit": "MONTHLY",
  "BudgetType": "COST"
}
```

**budget-notifications.json:**
```json
[
  {
    "Notification": {
      "NotificationType": "ACTUAL",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 80,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [
      {
        "SubscriptionType": "EMAIL",
        "Address": "team@arctieq.com"
      }
    ]
  },
  {
    "Notification": {
      "NotificationType": "FORECASTED",
      "ComparisonOperator": "GREATER_THAN",
      "Threshold": 100,
      "ThresholdType": "PERCENTAGE"
    },
    "Subscribers": [
      {
        "SubscriptionType": "EMAIL",
        "Address": "team@arctieq.com"
      }
    ]
  }
]
```

---

## Best Practices

### Monitoring Checklist

✅ **Application Monitoring:**
- [ ] All API endpoints have response time tracking
- [ ] Error rates tracked per endpoint
- [ ] Custom business metrics implemented
- [ ] Structured logging enabled
- [ ] Log aggregation configured

✅ **Infrastructure Monitoring:**
- [ ] CloudWatch alarms for all critical resources
- [ ] Auto-scaling policies configured
- [ ] Health checks enabled on all services
- [ ] Database performance metrics tracked

✅ **Alerting:**
- [ ] Critical alerts page on-call engineer
- [ ] Alert fatigue minimized (proper thresholds)
- [ ] Escalation policy defined
- [ ] Runbooks available for common incidents

✅ **Visibility:**
- [ ] Real-time dashboards accessible to team
- [ ] Log retention policies defined
- [ ] Cost monitoring enabled
- [ ] Security audit logs enabled

### Alert Fatigue Prevention

1. **Proper Thresholds**: Set realistic thresholds that indicate real issues
2. **Aggregation**: Alert on trends, not individual events
3. **Suppress Flapping**: Use consecutive period checks (e.g., 2 out of 3)
4. **Regular Review**: Monthly review of alerts to adjust thresholds
5. **Auto-Resolution**: Automatically close alerts when condition clears

### SLA Monitoring

**Service Level Objectives (SLOs):**
- **Availability**: 99.9% uptime (43 minutes downtime/month)
- **Latency**: p99 response time <1 second
- **Error Rate**: <0.1% of requests
- **Data Durability**: 99.999999999% (S3 guarantee)

**SLA Dashboard:**
```python
# Calculate monthly SLA compliance
total_requests = 1000000
failed_requests = 500  # 5xx errors
uptime_minutes = 43200  # 30 days * 24 hours * 60 minutes
downtime_minutes = 20

availability = ((uptime_minutes - downtime_minutes) / uptime_minutes) * 100
error_rate = (failed_requests / total_requests) * 100

print(f"Availability: {availability:.3f}%")  # 99.954%
print(f"Error Rate: {error_rate:.2f}%")     # 0.05%
```

---

## Conclusion

This monitoring and alerting strategy provides comprehensive observability for the ArctiEQ platform with:

- **Full-Stack Monitoring**: Application, infrastructure, and business metrics
- **Proactive Alerting**: Multi-tier alerts with proper escalation
- **Root Cause Analysis**: Structured logs and distributed tracing
- **Cost Visibility**: Daily cost reports and budget alerts
- **Incident Response**: Runbooks and automated remediation

**Monitoring Coverage:**
- ✅ Application Performance Monitoring (APM)
- ✅ Infrastructure Metrics (ECS, RDS, ALB)
- ✅ Error Tracking (Sentry)
- ✅ Log Aggregation (CloudWatch Logs)
- ✅ Custom Business Metrics
- ✅ Cost Monitoring & Budgets
- ✅ Security & Audit Logging
- ✅ Real-time Dashboards

**Status**: ✅ **Fully Documented & Production-Ready**
