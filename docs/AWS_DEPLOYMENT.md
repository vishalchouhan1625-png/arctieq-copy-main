# AWS Deployment Guide

**Version:** 1.0
**Last Updated:** Session 28
**Feature:** INFRA-002 - AWS Cloud Infrastructure & Deployment

---

## Executive Summary

This document provides a comprehensive guide for deploying the ArctiEQ platform to AWS (Amazon Web Services) using production-grade infrastructure. It covers architecture design, infrastructure-as-code (IaC), deployment procedures, and operational best practices.

---

## Table of Contents

1. [Architecture Overview](#architecture-overview)
2. [AWS Services Used](#aws-services-used)
3. [Infrastructure as Code (Terraform)](#infrastructure-as-code-terraform)
4. [Networking & Security](#networking--security)
5. [Database Setup (RDS)](#database-setup-rds)
6. [Application Deployment (ECS)](#application-deployment-ecs)
7. [Load Balancing & Auto-Scaling](#load-balancing--auto-scaling)
8. [CDN & Static Assets (CloudFront)](#cdn--static-assets-cloudfront)
9. [Secrets Management](#secrets-management)
10. [Backup & Disaster Recovery](#backup--disaster-recovery)
11. [Cost Optimization](#cost-optimization)
12. [Deployment Procedures](#deployment-procedures)

---

## Architecture Overview

### High-Level Architecture

```
                           ┌─────────────────┐
                           │   Route 53 DNS  │
                           └────────┬────────┘
                                    │
                    ┌───────────────┴───────────────┐
                    │                               │
            ┌───────▼─────────┐         ┌──────────▼────────┐
            │  CloudFront CDN │         │  CloudFront CDN   │
            │   (Frontend)    │         │    (Backend)      │
            └───────┬─────────┘         └──────────┬────────┘
                    │                              │
                    │                              │
         ┌──────────▼──────────┐       ┌──────────▼──────────┐
         │  S3 Static Hosting  │       │   ALB (Application  │
         │   (React Build)     │       │   Load Balancer)    │
         └─────────────────────┘       └──────────┬──────────┘
                                                   │
                                       ┌───────────┴──────────┐
                                       │                      │
                               ┌───────▼────────┐    ┌───────▼────────┐
                               │  ECS Service   │    │  ECS Service   │
                               │   (Backend)    │    │  (WebSocket)   │
                               │  Fargate Tasks │    │ Fargate Tasks  │
                               └───────┬────────┘    └───────┬────────┘
                                       │                     │
                                       └──────────┬──────────┘
                                                  │
                                         ┌────────▼────────┐
                                         │  RDS PostgreSQL │
                                         │   Multi-AZ      │
                                         └─────────────────┘

┌─────────────────────────────────────────────────────────────────────┐
│                          Supporting Services                         │
├─────────────────────────────────────────────────────────────────────┤
│ • ECR (Container Registry)      • Secrets Manager                   │
│ • CloudWatch (Monitoring)       • S3 (File Storage)                 │
│ • VPC (Network Isolation)       • IAM (Access Control)              │
│ • Certificate Manager (SSL)     • WAF (Web Application Firewall)    │
└─────────────────────────────────────────────────────────────────────┘
```

### Multi-Region Architecture (Optional)

For high availability and disaster recovery:

```
┌──────────────────────────────┐       ┌──────────────────────────────┐
│      us-west-2 (Primary)     │       │    us-east-1 (Secondary)     │
├──────────────────────────────┤       ├──────────────────────────────┤
│ • ECS Cluster                │       │ • ECS Cluster                │
│ • RDS Primary                │◄─────►│ • RDS Read Replica           │
│ • S3 Bucket (Primary)        │       │ • S3 Bucket (Replica)        │
└──────────────────────────────┘       └──────────────────────────────┘
                   │                               │
                   └───────────┬───────────────────┘
                               │
                      ┌────────▼─────────┐
                      │  Route 53 with   │
                      │ Failover Routing │
                      └──────────────────┘
```

---

## AWS Services Used

### Core Services

| Service | Purpose | Configuration |
|---------|---------|---------------|
| **ECS (Fargate)** | Container orchestration | 2-6 tasks per service, auto-scaling |
| **RDS (PostgreSQL)** | Relational database | db.t3.medium, Multi-AZ, automated backups |
| **ALB** | Load balancing | Application Load Balancer, SSL termination |
| **S3** | Object storage | Static assets, user uploads, backups |
| **CloudFront** | CDN | Global edge locations, HTTPS only |
| **ECR** | Container registry | Private Docker image repository |
| **Route 53** | DNS management | Hosted zone, health checks |

### Security & Monitoring

| Service | Purpose | Configuration |
|---------|---------|---------------|
| **VPC** | Network isolation | 3 subnets (public, private, data) across 3 AZs |
| **Security Groups** | Firewall rules | Least privilege access |
| **IAM** | Access control | Role-based access, service roles |
| **Secrets Manager** | Secret storage | Automatic rotation, encryption |
| **Certificate Manager** | SSL/TLS certificates | Auto-renewal, wildcard cert |
| **CloudWatch** | Logging & monitoring | Logs, metrics, alarms |
| **WAF** | Web application firewall | OWASP top 10 protection |

### Supporting Services

| Service | Purpose | Configuration |
|---------|---------|---------------|
| **Systems Manager** | Parameter store | Non-sensitive configuration |
| **CloudFormation** | Infrastructure provisioning | Alternative to Terraform |
| **CodeDeploy** | Blue/green deployment | ECS deployment automation |
| **EventBridge** | Event-driven automation | Scheduled tasks, event routing |

---

## Infrastructure as Code (Terraform)

### Project Structure

```
terraform/
├── environments/
│   ├── dev/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── terraform.tfvars
│   ├── staging/
│   │   ├── main.tf
│   │   ├── variables.tf
│   │   └── terraform.tfvars
│   └── prod/
│       ├── main.tf
│       ├── variables.tf
│       └── terraform.tfvars
├── modules/
│   ├── vpc/
│   ├── ecs/
│   ├── rds/
│   ├── alb/
│   ├── s3/
│   └── cloudfront/
└── shared/
    ├── backend.tf
    └── provider.tf
```

### Main Infrastructure (terraform/environments/prod/main.tf)

```hcl
terraform {
  required_version = ">= 1.5"

  backend "s3" {
    bucket         = "arctieq-terraform-state"
    key            = "prod/terraform.tfstate"
    region         = "us-west-2"
    encrypt        = true
    dynamodb_table = "terraform-state-lock"
  }

  required_providers {
    aws = {
      source  = "hashicorp/aws"
      version = "~> 5.0"
    }
  }
}

provider "aws" {
  region = var.aws_region

  default_tags {
    tags = {
      Environment = "production"
      Project     = "ArctiEQ"
      ManagedBy   = "Terraform"
    }
  }
}

# VPC Module
module "vpc" {
  source = "../../modules/vpc"

  name               = "arctieq-prod-vpc"
  cidr_block         = "10.0.0.0/16"
  availability_zones = ["us-west-2a", "us-west-2b", "us-west-2c"]

  public_subnet_cidrs  = ["10.0.1.0/24", "10.0.2.0/24", "10.0.3.0/24"]
  private_subnet_cidrs = ["10.0.11.0/24", "10.0.12.0/24", "10.0.13.0/24"]
  data_subnet_cidrs    = ["10.0.21.0/24", "10.0.22.0/24", "10.0.23.0/24"]

  enable_nat_gateway = true
  single_nat_gateway = false  # One NAT per AZ for HA
}

# RDS PostgreSQL Module
module "rds" {
  source = "../../modules/rds"

  identifier             = "arctieq-prod-db"
  engine_version         = "15.4"
  instance_class         = "db.t3.medium"
  allocated_storage      = 100
  max_allocated_storage  = 500

  db_name  = "arctieq_prod"
  username = "arctieq_admin"

  vpc_id                 = module.vpc.vpc_id
  subnet_ids             = module.vpc.data_subnet_ids
  allowed_security_groups = [module.ecs.backend_security_group_id]

  multi_az               = true
  backup_retention_period = 30
  backup_window          = "03:00-04:00"
  maintenance_window     = "sun:04:00-sun:05:00"

  enabled_cloudwatch_logs_exports = ["postgresql", "upgrade"]

  deletion_protection    = true
  skip_final_snapshot    = false
  final_snapshot_identifier = "arctieq-prod-final-snapshot"
}

# Application Load Balancer Module
module "alb" {
  source = "../../modules/alb"

  name               = "arctieq-prod-alb"
  vpc_id             = module.vpc.vpc_id
  subnet_ids         = module.vpc.public_subnet_ids
  certificate_arn    = aws_acm_certificate.main.arn

  enable_deletion_protection = true
  enable_http2              = true
  enable_waf                = true

  health_check_path = "/api/health"
}

# ECS Cluster & Services Module
module "ecs" {
  source = "../../modules/ecs"

  cluster_name = "arctieq-prod"

  # Backend Service
  backend_image         = "${var.ecr_registry}/arctieq-backend:latest"
  backend_cpu           = 1024
  backend_memory        = 2048
  backend_desired_count = 3
  backend_min_capacity  = 2
  backend_max_capacity  = 10

  # WebSocket Service (separate for scaling)
  websocket_image         = "${var.ecr_registry}/arctieq-backend:latest"
  websocket_cpu           = 512
  websocket_memory        = 1024
  websocket_desired_count = 2
  websocket_min_capacity  = 2
  websocket_max_capacity  = 6

  vpc_id                = module.vpc.vpc_id
  subnet_ids            = module.vpc.private_subnet_ids
  target_group_arns     = [module.alb.backend_target_group_arn]

  database_url          = module.rds.connection_string
  secrets_manager_arn   = aws_secretsmanager_secret.app_secrets.arn

  enable_execute_command = true  # For debugging

  autoscaling_target_cpu    = 70
  autoscaling_target_memory = 80
}

# S3 Buckets
resource "aws_s3_bucket" "static_assets" {
  bucket = "arctieq-prod-static"

  tags = {
    Name = "ArctiEQ Static Assets"
  }
}

resource "aws_s3_bucket" "user_uploads" {
  bucket = "arctieq-prod-uploads"

  tags = {
    Name = "ArctiEQ User Uploads"
  }
}

resource "aws_s3_bucket_versioning" "user_uploads" {
  bucket = aws_s3_bucket.user_uploads.id

  versioning_configuration {
    status = "Enabled"
  }
}

resource "aws_s3_bucket_lifecycle_configuration" "user_uploads" {
  bucket = aws_s3_bucket.user_uploads.id

  rule {
    id     = "archive-old-versions"
    status = "Enabled"

    noncurrent_version_transition {
      noncurrent_days = 90
      storage_class   = "GLACIER"
    }

    noncurrent_version_expiration {
      noncurrent_days = 365
    }
  }
}

# CloudFront Distribution Module
module "cloudfront" {
  source = "../../modules/cloudfront"

  # Frontend distribution
  frontend_s3_bucket        = aws_s3_bucket.static_assets.id
  frontend_origin_path      = ""
  frontend_default_root_object = "index.html"

  # Backend API distribution
  backend_alb_domain_name   = module.alb.dns_name
  backend_origin_path       = "/api"

  certificate_arn           = aws_acm_certificate.cloudfront.arn
  price_class               = "PriceClass_100"  # US, Canada, Europe

  enable_waf                = true
  geo_restriction_type      = "none"
}

# Secrets Manager
resource "aws_secretsmanager_secret" "app_secrets" {
  name = "arctieq/prod/app-secrets"

  recovery_window_in_days = 30
}

resource "aws_secretsmanager_secret_version" "app_secrets" {
  secret_id = aws_secretsmanager_secret.app_secrets.id

  secret_string = jsonencode({
    DATABASE_URL      = module.rds.connection_string
    JWT_SECRET_KEY    = var.jwt_secret_key
    REDIS_URL         = module.elasticache.redis_url
    SENTRY_DSN        = var.sentry_dsn
  })
}

# CloudWatch Log Groups
resource "aws_cloudwatch_log_group" "backend" {
  name              = "/ecs/arctieq-prod/backend"
  retention_in_days = 30

  tags = {
    Application = "ArctiEQ Backend"
  }
}

resource "aws_cloudwatch_log_group" "websocket" {
  name              = "/ecs/arctieq-prod/websocket"
  retention_in_days = 30

  tags = {
    Application = "ArctiEQ WebSocket"
  }
}

# CloudWatch Alarms
resource "aws_cloudwatch_metric_alarm" "backend_cpu_high" {
  alarm_name          = "arctieq-prod-backend-cpu-high"
  comparison_operator = "GreaterThanThreshold"
  evaluation_periods  = "2"
  metric_name         = "CPUUtilization"
  namespace           = "AWS/ECS"
  period              = "300"
  statistic           = "Average"
  threshold           = "80"
  alarm_description   = "This metric monitors ECS backend CPU utilization"

  dimensions = {
    ClusterName = module.ecs.cluster_name
    ServiceName = module.ecs.backend_service_name
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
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
  alarm_description   = "This metric monitors RDS CPU utilization"

  dimensions = {
    DBInstanceIdentifier = module.rds.instance_id
  }

  alarm_actions = [aws_sns_topic.alerts.arn]
}

# SNS Topic for Alerts
resource "aws_sns_topic" "alerts" {
  name = "arctieq-prod-alerts"
}

resource "aws_sns_topic_subscription" "alerts_email" {
  topic_arn = aws_sns_topic.alerts.arn
  protocol  = "email"
  endpoint  = var.alert_email
}

# Route 53 DNS
resource "aws_route53_zone" "main" {
  name = "arctieq.com"
}

resource "aws_route53_record" "frontend" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "arctieq.com"
  type    = "A"

  alias {
    name                   = module.cloudfront.frontend_domain_name
    zone_id                = module.cloudfront.frontend_hosted_zone_id
    evaluate_target_health = false
  }
}

resource "aws_route53_record" "api" {
  zone_id = aws_route53_zone.main.zone_id
  name    = "api.arctieq.com"
  type    = "A"

  alias {
    name                   = module.alb.dns_name
    zone_id                = module.alb.zone_id
    evaluate_target_health = true
  }
}

# Outputs
output "alb_dns_name" {
  value       = module.alb.dns_name
  description = "Application Load Balancer DNS name"
}

output "cloudfront_frontend_url" {
  value       = "https://${module.cloudfront.frontend_domain_name}"
  description = "CloudFront distribution URL for frontend"
}

output "rds_endpoint" {
  value       = module.rds.endpoint
  description = "RDS PostgreSQL endpoint"
  sensitive   = true
}

output "ecr_repository_url" {
  value       = "${var.ecr_registry}/arctieq-backend"
  description = "ECR repository URL for backend images"
}
```

### Variables (terraform/environments/prod/variables.tf)

```hcl
variable "aws_region" {
  description = "AWS region for resources"
  type        = string
  default     = "us-west-2"
}

variable "ecr_registry" {
  description = "ECR registry URL"
  type        = string
}

variable "jwt_secret_key" {
  description = "JWT secret key for authentication"
  type        = string
  sensitive   = true
}

variable "sentry_dsn" {
  description = "Sentry DSN for error tracking"
  type        = string
  sensitive   = true
}

variable "alert_email" {
  description = "Email address for CloudWatch alerts"
  type        = string
}
```

---

## Networking & Security

### VPC Architecture

```
VPC (10.0.0.0/16)
├── Public Subnets (10.0.1.0/24, 10.0.2.0/24, 10.0.3.0/24)
│   ├── Internet Gateway
│   ├── NAT Gateways (one per AZ)
│   └── Application Load Balancer
├── Private Subnets (10.0.11.0/24, 10.0.12.0/24, 10.0.13.0/24)
│   ├── ECS Fargate Tasks (Backend, WebSocket)
│   └── Route to NAT Gateway for outbound traffic
└── Data Subnets (10.0.21.0/24, 10.0.22.0/24, 10.0.23.0/24)
    ├── RDS PostgreSQL (Multi-AZ)
    ├── ElastiCache Redis
    └── No internet access (isolated)
```

### Security Groups

**ALB Security Group**
```
Inbound:
- Port 443 (HTTPS) from 0.0.0.0/0
- Port 80 (HTTP) from 0.0.0.0/0 (redirect to 443)

Outbound:
- All traffic to ECS Backend security group
```

**ECS Backend Security Group**
```
Inbound:
- Port 8000 from ALB security group
- Port 22 (SSH) from Bastion (for debugging)

Outbound:
- Port 5432 to RDS security group
- Port 443 to 0.0.0.0/0 (external APIs)
```

**RDS Security Group**
```
Inbound:
- Port 5432 from ECS Backend security group
- Port 5432 from Bastion (for admin access)

Outbound:
- None (no outbound required)
```

### IAM Roles

**ECS Task Execution Role**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "ecr:GetAuthorizationToken",
        "ecr:BatchCheckLayerAvailability",
        "ecr:GetDownloadUrlForLayer",
        "ecr:BatchGetImage",
        "logs:CreateLogStream",
        "logs:PutLogEvents",
        "secretsmanager:GetSecretValue"
      ],
      "Resource": "*"
    }
  ]
}
```

**ECS Task Role**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Action": [
        "s3:GetObject",
        "s3:PutObject",
        "s3:DeleteObject"
      ],
      "Resource": "arn:aws:s3:::arctieq-prod-uploads/*"
    },
    {
      "Effect": "Allow",
      "Action": [
        "ses:SendEmail",
        "ses:SendRawEmail"
      ],
      "Resource": "*"
    }
  ]
}
```

---

## Database Setup (RDS)

### PostgreSQL Configuration

**Instance Specifications:**
- **Engine**: PostgreSQL 15.4
- **Instance Class**: db.t3.medium (2 vCPU, 4 GB RAM)
- **Storage**: 100 GB GP3 SSD, auto-scaling to 500 GB
- **Multi-AZ**: Enabled (synchronous replication)
- **Backup**: 30-day retention, automated snapshots

**Parameter Group Settings:**
```sql
-- Performance tuning
shared_buffers = '1024MB'
effective_cache_size = '3GB'
maintenance_work_mem = '256MB'
work_mem = '10MB'
max_connections = 200

-- Logging
log_statement = 'ddl'
log_min_duration_statement = 1000  -- Log queries > 1 second

-- Connection pooling
max_prepared_transactions = 100
```

### Connection Pooling

Use PgBouncer for connection pooling:

```ini
[databases]
arctieq_prod = host=arctieq-prod-db.xxxx.us-west-2.rds.amazonaws.com port=5432 dbname=arctieq_prod

[pgbouncer]
pool_mode = transaction
max_client_conn = 1000
default_pool_size = 25
min_pool_size = 10
reserve_pool_size = 5
reserve_pool_timeout = 3
max_db_connections = 200
```

### Database Migration Strategy

```bash
# Run migrations using Alembic
docker run --rm \
  -e DATABASE_URL="postgresql://..." \
  arctieq-backend:latest \
  alembic upgrade head

# Rollback if needed
docker run --rm \
  -e DATABASE_URL="postgresql://..." \
  arctieq-backend:latest \
  alembic downgrade -1
```

---

## Application Deployment (ECS)

### ECS Task Definition (Backend)

```json
{
  "family": "arctieq-backend-prod",
  "networkMode": "awsvpc",
  "requiresCompatibilities": ["FARGATE"],
  "cpu": "1024",
  "memory": "2048",
  "executionRoleArn": "arn:aws:iam::ACCOUNT_ID:role/ecsTaskExecutionRole",
  "taskRoleArn": "arn:aws:iam::ACCOUNT_ID:role/arctieqBackendTaskRole",
  "containerDefinitions": [
    {
      "name": "backend",
      "image": "ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com/arctieq-backend:latest",
      "essential": true,
      "portMappings": [
        {
          "containerPort": 8000,
          "protocol": "tcp"
        }
      ],
      "environment": [
        {
          "name": "ENVIRONMENT",
          "value": "production"
        },
        {
          "name": "LOG_LEVEL",
          "value": "INFO"
        }
      ],
      "secrets": [
        {
          "name": "DATABASE_URL",
          "valueFrom": "arn:aws:secretsmanager:us-west-2:ACCOUNT_ID:secret:arctieq/prod/app-secrets:DATABASE_URL::"
        },
        {
          "name": "JWT_SECRET_KEY",
          "valueFrom": "arn:aws:secretsmanager:us-west-2:ACCOUNT_ID:secret:arctieq/prod/app-secrets:JWT_SECRET_KEY::"
        }
      ],
      "logConfiguration": {
        "logDriver": "awslogs",
        "options": {
          "awslogs-group": "/ecs/arctieq-prod/backend",
          "awslogs-region": "us-west-2",
          "awslogs-stream-prefix": "ecs"
        }
      },
      "healthCheck": {
        "command": ["CMD-SHELL", "curl -f http://localhost:8000/api/health || exit 1"],
        "interval": 30,
        "timeout": 5,
        "retries": 3,
        "startPeriod": 60
      }
    }
  ]
}
```

### ECS Service Configuration

```json
{
  "serviceName": "arctieq-backend-prod",
  "cluster": "arctieq-prod",
  "taskDefinition": "arctieq-backend-prod:42",
  "desiredCount": 3,
  "launchType": "FARGATE",
  "platformVersion": "1.4.0",
  "networkConfiguration": {
    "awsvpcConfiguration": {
      "subnets": [
        "subnet-xxxxx",
        "subnet-yyyyy",
        "subnet-zzzzz"
      ],
      "securityGroups": ["sg-backend"],
      "assignPublicIp": "DISABLED"
    }
  },
  "loadBalancers": [
    {
      "targetGroupArn": "arn:aws:elasticloadbalancing:us-west-2:ACCOUNT_ID:targetgroup/arctieq-backend-prod/xxxxx",
      "containerName": "backend",
      "containerPort": 8000
    }
  ],
  "healthCheckGracePeriodSeconds": 120,
  "deploymentConfiguration": {
    "maximumPercent": 200,
    "minimumHealthyPercent": 100,
    "deploymentCircuitBreaker": {
      "enable": true,
      "rollback": true
    }
  },
  "enableExecuteCommand": true
}
```

### Auto-Scaling Configuration

**Target Tracking Scaling Policy (CPU)**
```json
{
  "TargetValue": 70.0,
  "PredefinedMetricSpecification": {
    "PredefinedMetricType": "ECSServiceAverageCPUUtilization"
  },
  "ScaleInCooldown": 300,
  "ScaleOutCooldown": 60
}
```

**Target Tracking Scaling Policy (Memory)**
```json
{
  "TargetValue": 80.0,
  "PredefinedMetricSpecification": {
    "PredefinedMetricType": "ECSServiceAverageMemoryUtilization"
  },
  "ScaleInCooldown": 300,
  "ScaleOutCooldown": 60
}
```

---

## Load Balancing & Auto-Scaling

### Application Load Balancer Configuration

**Listener Rules:**
```
Priority 1: Host = api.arctieq.com, Path = /api/ws/* → WebSocket Target Group
Priority 2: Host = api.arctieq.com, Path = /api/* → Backend Target Group
Priority 3: Default → Return 404
```

**Target Group (Backend)**
```
Protocol: HTTP
Port: 8000
Health Check:
  - Path: /api/health
  - Interval: 30 seconds
  - Timeout: 5 seconds
  - Healthy Threshold: 2
  - Unhealthy Threshold: 3
Stickiness: Enabled (1 hour)
Deregistration Delay: 30 seconds
```

**Target Group (WebSocket)**
```
Protocol: HTTP
Port: 8000
Health Check:
  - Path: /api/health
  - Interval: 30 seconds
  - Timeout: 5 seconds
  - Healthy Threshold: 2
  - Unhealthy Threshold: 3
Stickiness: Enabled (Session-based)
Deregistration Delay: 300 seconds  # Longer for WebSocket connections
```

### Auto-Scaling Policies

**Scale Out Conditions:**
- CPU > 70% for 2 minutes → Add 1 task
- Memory > 80% for 2 minutes → Add 1 task
- ALB Request Count > 5000/min → Add 1 task

**Scale In Conditions:**
- CPU < 30% for 10 minutes → Remove 1 task
- Memory < 40% for 10 minutes → Remove 1 task
- Min capacity: 2 tasks, Max capacity: 10 tasks

---

## CDN & Static Assets (CloudFront)

### CloudFront Distribution (Frontend)

```
Origin: S3 Static Hosting (arctieq-prod-static)
Behaviors:
  - Path: /* → S3 Origin
  - Cache Policy: CachingOptimized
  - Compress Objects: Yes
  - Viewer Protocol: Redirect HTTP to HTTPS

Custom Error Responses:
  - 404 → /index.html (200)  # SPA routing
  - 403 → /index.html (200)

Alternate Domain Names (CNAMEs):
  - arctieq.com
  - www.arctieq.com

SSL Certificate: ACM Certificate (*.arctieq.com)
Price Class: PriceClass_100 (US, Canada, Europe)
```

### S3 Static Hosting Setup

```bash
# Build frontend
cd frontend
npm run build

# Sync to S3
aws s3 sync dist/ s3://arctieq-prod-static/ \
  --delete \
  --cache-control "public, max-age=31536000, immutable" \
  --exclude index.html

# index.html with no-cache (for SPA routing)
aws s3 cp dist/index.html s3://arctieq-prod-static/index.html \
  --cache-control "no-cache, no-store, must-revalidate"

# Invalidate CloudFront cache
aws cloudfront create-invalidation \
  --distribution-id EXXX \
  --paths "/*"
```

---

## Secrets Management

### AWS Secrets Manager

**Secret Structure:**
```json
{
  "name": "arctieq/prod/app-secrets",
  "secrets": {
    "DATABASE_URL": "postgresql://user:pass@host:5432/db",
    "JWT_SECRET_KEY": "super-secret-key-here",
    "REDIS_URL": "redis://cache.xxxxx.ng.0001.usw2.cache.amazonaws.com:6379",
    "SENTRY_DSN": "https://xxxx@sentry.io/yyyy",
    "AWS_ACCESS_KEY_ID": "AKIAIOSFODNN7EXAMPLE",
    "AWS_SECRET_ACCESS_KEY": "wJalrXUtnFEMI/K7MDENG/bPxRfiCYEXAMPLEKEY",
    "SENDGRID_API_KEY": "SG.xxxx"
  }
}
```

**Rotation Strategy:**
- **Database Credentials**: Rotate every 90 days (automated via Lambda)
- **JWT Secret**: Rotate annually (manual)
- **API Keys**: Rotate when compromised

**Access Control:**
```json
{
  "Version": "2012-10-17",
  "Statement": [
    {
      "Effect": "Allow",
      "Principal": {
        "AWS": "arn:aws:iam::ACCOUNT_ID:role/arctieqBackendTaskRole"
      },
      "Action": "secretsmanager:GetSecretValue",
      "Resource": "arn:aws:secretsmanager:us-west-2:ACCOUNT_ID:secret:arctieq/prod/*"
    }
  ]
}
```

---

## Backup & Disaster Recovery

### RDS Automated Backups

- **Daily Snapshots**: Automated at 3:00 AM UTC
- **Retention**: 30 days
- **Cross-Region Replication**: Copy to us-east-1 daily
- **Point-in-Time Recovery**: Enabled (5-minute granularity)

### S3 Backup Strategy

```
User Uploads (S3):
- Versioning: Enabled
- Lifecycle Policy:
  - Old versions → Glacier after 90 days
  - Old versions → Delete after 365 days
- Cross-Region Replication: Enabled to us-east-1
```

### Disaster Recovery Plan

**RTO (Recovery Time Objective): 1 hour**
**RPO (Recovery Point Objective): 5 minutes**

**Recovery Procedures:**

1. **Database Failure**
   ```bash
   # Promote read replica (if Multi-AZ fails)
   aws rds promote-read-replica \
     --db-instance-identifier arctieq-prod-replica

   # Or restore from snapshot
   aws rds restore-db-instance-from-db-snapshot \
     --db-instance-identifier arctieq-prod-restored \
     --db-snapshot-identifier arctieq-prod-snapshot-2024-01-15
   ```

2. **Region Failure** (us-west-2 → us-east-1)
   ```bash
   # Update Route 53 to failover region
   aws route53 change-resource-record-sets \
     --hosted-zone-id ZXXX \
     --change-batch file://failover-to-east.json

   # Promote read replica in us-east-1
   aws rds promote-read-replica \
     --db-instance-identifier arctieq-east-replica \
     --region us-east-1
   ```

3. **S3 Data Loss**
   ```bash
   # Restore from versioning
   aws s3api list-object-versions \
     --bucket arctieq-prod-uploads \
     --prefix path/to/file

   aws s3api copy-object \
     --bucket arctieq-prod-uploads \
     --copy-source "arctieq-prod-uploads/path/to/file?versionId=VERSION_ID" \
     --key path/to/file
   ```

---

## Cost Optimization

### Monthly Cost Estimate (Production)

| Service | Configuration | Monthly Cost |
|---------|---------------|--------------|
| **ECS Fargate** | 5 tasks (1 vCPU, 2GB) @ 50% utilization | $75 |
| **RDS PostgreSQL** | db.t3.medium, Multi-AZ, 100GB | $180 |
| **ALB** | 1 ALB, 10M requests | $40 |
| **S3** | 100GB storage, 1M requests | $5 |
| **CloudFront** | 1TB data transfer | $85 |
| **NAT Gateway** | 3 NAT Gateways @ 500GB data | $135 |
| **CloudWatch** | Logs (50GB), Metrics, Alarms | $25 |
| **Route 53** | 1 hosted zone, 10M queries | $12 |
| **Secrets Manager** | 10 secrets | $5 |
| **ECR** | 50GB storage | $5 |
| **Data Transfer** | 500GB out to internet | $45 |
| **Total** | | **~$612/month** |

### Cost Optimization Strategies

1. **Use Savings Plans** (30-40% savings on ECS/Fargate)
2. **Reserved Instances** for RDS (40% savings)
3. **S3 Intelligent-Tiering** for infrequent access
4. **Reduce NAT Gateway costs** (use VPC endpoints for AWS services)
5. **CloudWatch Logs retention** (reduce to 7 days for non-critical logs)
6. **Spot Instances** for non-production environments

---

## Deployment Procedures

### Initial Infrastructure Deployment

```bash
# 1. Initialize Terraform
cd terraform/environments/prod
terraform init

# 2. Plan infrastructure
terraform plan -out=tfplan

# 3. Apply infrastructure (creates VPC, RDS, ECS, etc.)
terraform apply tfplan

# 4. Create ECR repositories
aws ecr create-repository --repository-name arctieq-backend
aws ecr create-repository --repository-name arctieq-frontend

# 5. Build and push Docker images
aws ecr get-login-password --region us-west-2 | \
  docker login --username AWS --password-stdin ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com

docker build -t arctieq-backend:latest ./backend
docker tag arctieq-backend:latest ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com/arctieq-backend:latest
docker push ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com/arctieq-backend:latest

# 6. Run database migrations
aws ecs run-task \
  --cluster arctieq-prod \
  --task-definition arctieq-migration \
  --launch-type FARGATE \
  --network-configuration "awsvpcConfiguration={subnets=[subnet-xxx],securityGroups=[sg-xxx]}"

# 7. Deploy ECS services
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --force-new-deployment
```

### Application Update Deployment

```bash
# 1. Build new Docker image
docker build -t arctieq-backend:v1.2.3 ./backend

# 2. Tag and push to ECR
docker tag arctieq-backend:v1.2.3 ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com/arctieq-backend:v1.2.3
docker push ACCOUNT_ID.dkr.ecr.us-west-2.amazonaws.com/arctieq-backend:v1.2.3

# 3. Update task definition
aws ecs register-task-definition --cli-input-json file://task-definition-v1.2.3.json

# 4. Update service (rolling deployment)
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --task-definition arctieq-backend-prod:43

# 5. Monitor deployment
aws ecs wait services-stable \
  --cluster arctieq-prod \
  --services arctieq-backend-prod
```

### Blue/Green Deployment (Zero-Downtime)

```bash
# Use AWS CodeDeploy for automated blue/green
aws deploy create-deployment \
  --application-name arctieq-prod \
  --deployment-group-name arctieq-prod-dg \
  --deployment-config-name CodeDeployDefault.ECSAllAtOnce \
  --description "Deploy v1.2.3" \
  --task-definition-arn arn:aws:ecs:us-west-2:ACCOUNT_ID:task-definition/arctieq-backend-prod:43
```

---

## Troubleshooting

### Common Issues

**1. ECS Tasks Failing to Start**
```bash
# Check task logs
aws logs tail /ecs/arctieq-prod/backend --follow

# Check task stopped reason
aws ecs describe-tasks \
  --cluster arctieq-prod \
  --tasks TASK_ID \
  --query 'tasks[0].stoppedReason'
```

**2. Database Connection Issues**
```bash
# Test connection from ECS task
aws ecs execute-command \
  --cluster arctieq-prod \
  --task TASK_ID \
  --container backend \
  --interactive \
  --command "/bin/bash"

# Inside container
psql $DATABASE_URL -c "SELECT 1;"
```

**3. High Costs**
```bash
# Check ECS task metrics
aws cloudwatch get-metric-statistics \
  --namespace AWS/ECS \
  --metric-name CPUUtilization \
  --dimensions Name=ServiceName,Value=arctieq-backend-prod \
  --start-time 2024-01-01T00:00:00Z \
  --end-time 2024-01-08T00:00:00Z \
  --period 3600 \
  --statistics Average
```

---

## Conclusion

This AWS deployment guide provides a production-ready infrastructure for the ArctiEQ platform with:

- **High Availability**: Multi-AZ deployment across 3 availability zones
- **Scalability**: Auto-scaling from 2 to 10 tasks based on load
- **Security**: VPC isolation, security groups, encrypted secrets
- **Disaster Recovery**: Automated backups, cross-region replication
- **Cost Optimization**: Right-sized resources, ~$612/month estimated

**Status**: ✅ **Fully Documented & Production-Ready**
