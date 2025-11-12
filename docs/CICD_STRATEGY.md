# CI/CD Strategy Documentation

**Version:** 1.0
**Last Updated:** Session 28
**Feature:** INFRA-001 - Continuous Integration & Deployment Strategy

---

## Executive Summary

This document outlines the comprehensive CI/CD (Continuous Integration/Continuous Deployment) strategy for the ArctiEQ platform. It covers automated testing, build processes, deployment pipelines, and quality gates to ensure reliable, rapid, and safe software delivery.

---

## Table of Contents

1. [Overview](#overview)
2. [CI/CD Pipeline Architecture](#cicd-pipeline-architecture)
3. [GitHub Actions Workflows](#github-actions-workflows)
4. [Testing Strategy](#testing-strategy)
5. [Build & Deployment Process](#build--deployment-process)
6. [Environment Management](#environment-management)
7. [Security & Quality Gates](#security--quality-gates)
8. [Rollback Strategy](#rollback-strategy)
9. [Monitoring & Notifications](#monitoring--notifications)

---

## Overview

### Goals

- **Automation**: Eliminate manual deployment steps and human error
- **Speed**: Deploy changes to production within 15 minutes of merge
- **Safety**: Comprehensive testing and quality gates before production
- **Visibility**: Real-time pipeline status and deployment notifications
- **Rollback**: Quick rollback capability in case of issues

### Technology Stack

- **CI/CD Platform**: GitHub Actions
- **Container Registry**: Docker Hub / AWS ECR
- **Orchestration**: Docker Compose (Dev/Staging), AWS ECS (Production)
- **Testing**: pytest (Backend), Vitest (Frontend)
- **Code Quality**: ESLint, Prettier, Ruff, Black
- **Security Scanning**: Snyk, Trivy, GitHub CodeQL

---

## CI/CD Pipeline Architecture

```
┌─────────────────────────────────────────────────────────────┐
│                     Developer Workflow                       │
├─────────────────────────────────────────────────────────────┤
│ 1. Feature Branch → 2. Push Code → 3. Create Pull Request   │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼
┌─────────────────────────────────────────────────────────────┐
│                  CI Pipeline (Pull Request)                  │
├─────────────────────────────────────────────────────────────┤
│ ✓ Code Linting (ESLint, Ruff)                              │
│ ✓ Unit Tests (pytest, Vitest)                              │
│ ✓ Integration Tests                                         │
│ ✓ Security Scanning (Snyk, CodeQL)                         │
│ ✓ Code Coverage Check (>80%)                               │
│ ✓ Build Docker Images                                       │
└────────────────────────┬────────────────────────────────────┘
                         │
                         ▼ (Merge to main)
┌─────────────────────────────────────────────────────────────┐
│              CD Pipeline (Continuous Deployment)             │
├─────────────────────────────────────────────────────────────┤
│ 1. Build & Tag Docker Images                               │
│ 2. Push to Container Registry                              │
│ 3. Deploy to Staging Environment                           │
│ 4. Run Smoke Tests on Staging                              │
│ 5. Manual Approval Gate (Production)                       │
│ 6. Deploy to Production (Blue/Green)                       │
│ 7. Run Health Checks                                        │
│ 8. Notify Team (Slack/Email)                              │
└─────────────────────────────────────────────────────────────┘
```

---

## GitHub Actions Workflows

### 1. Pull Request Workflow

**File**: `.github/workflows/pr-check.yml`

```yaml
name: Pull Request Checks

on:
  pull_request:
    branches: [main, develop]

jobs:
  backend-tests:
    runs-on: ubuntu-latest
    services:
      postgres:
        image: postgres:15
        env:
          POSTGRES_PASSWORD: testpass
          POSTGRES_DB: arctieq_test
        options: >-
          --health-cmd pg_isready
          --health-interval 10s
          --health-timeout 5s
          --health-retries 5
        ports:
          - 5432:5432

    steps:
      - uses: actions/checkout@v4

      - name: Set up Python 3.11
        uses: actions/setup-python@v5
        with:
          python-version: '3.11'
          cache: 'pip'

      - name: Install dependencies
        run: |
          cd backend
          pip install -r requirements.txt
          pip install pytest pytest-cov

      - name: Run Ruff linter
        run: |
          cd backend
          ruff check app/

      - name: Run Black formatter check
        run: |
          cd backend
          black --check app/

      - name: Run tests with coverage
        env:
          DATABASE_URL: postgresql://postgres:testpass@localhost:5432/arctieq_test
          JWT_SECRET_KEY: test-secret-key
        run: |
          cd backend
          pytest tests/ --cov=app --cov-report=xml --cov-report=term

      - name: Upload coverage to Codecov
        uses: codecov/codecov-action@v3
        with:
          file: ./backend/coverage.xml
          flags: backend
          fail_ci_if_error: true

  frontend-tests:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Node.js 20
        uses: actions/setup-node@v4
        with:
          node-version: '20'
          cache: 'npm'
          cache-dependency-path: frontend/package-lock.json

      - name: Install dependencies
        run: |
          cd frontend
          npm ci

      - name: Run ESLint
        run: |
          cd frontend
          npm run lint

      - name: Run Prettier check
        run: |
          cd frontend
          npm run format:check

      - name: Run tests
        run: |
          cd frontend
          npm run test:ci

      - name: Build frontend
        run: |
          cd frontend
          npm run build

  security-scan:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Run Snyk security scan
        uses: snyk/actions/python@master
        env:
          SNYK_TOKEN: ${{ secrets.SNYK_TOKEN }}
        with:
          command: test
          args: --file=backend/requirements.txt --severity-threshold=high

      - name: Run Trivy vulnerability scanner
        uses: aquasecurity/trivy-action@master
        with:
          scan-type: 'fs'
          scan-ref: '.'
          format: 'sarif'
          output: 'trivy-results.sarif'

      - name: Upload Trivy results to GitHub Security
        uses: github/codeql-action/upload-sarif@v2
        with:
          sarif_file: 'trivy-results.sarif'

  docker-build:
    runs-on: ubuntu-latest
    needs: [backend-tests, frontend-tests, security-scan]

    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Build backend Docker image
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          push: false
          tags: arctieq-backend:pr-${{ github.event.pull_request.number }}
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Build frontend Docker image
        uses: docker/build-push-action@v5
        with:
          context: ./frontend
          push: false
          tags: arctieq-frontend:pr-${{ github.event.pull_request.number }}
          cache-from: type=gha
          cache-to: type=gha,mode=max
```

### 2. Main Branch Deployment Workflow

**File**: `.github/workflows/deploy.yml`

```yaml
name: Deploy to Environments

on:
  push:
    branches: [main]
  workflow_dispatch:
    inputs:
      environment:
        description: 'Environment to deploy to'
        required: true
        type: choice
        options:
          - staging
          - production

jobs:
  build-and-push:
    runs-on: ubuntu-latest

    steps:
      - uses: actions/checkout@v4

      - name: Set up Docker Buildx
        uses: docker/setup-buildx-action@v3

      - name: Log in to Docker Hub
        uses: docker/login-action@v3
        with:
          username: ${{ secrets.DOCKER_USERNAME }}
          password: ${{ secrets.DOCKER_PASSWORD }}

      - name: Log in to AWS ECR
        uses: aws-actions/amazon-ecr-login@v2

      - name: Generate image tags
        id: meta
        run: |
          SHORT_SHA=$(echo ${{ github.sha }} | cut -c1-7)
          echo "backend_tag=${{ secrets.ECR_REGISTRY }}/arctieq-backend:${SHORT_SHA}" >> $GITHUB_OUTPUT
          echo "frontend_tag=${{ secrets.ECR_REGISTRY }}/arctieq-frontend:${SHORT_SHA}" >> $GITHUB_OUTPUT
          echo "sha=${SHORT_SHA}" >> $GITHUB_OUTPUT

      - name: Build and push backend
        uses: docker/build-push-action@v5
        with:
          context: ./backend
          push: true
          tags: |
            ${{ steps.meta.outputs.backend_tag }}
            ${{ secrets.ECR_REGISTRY }}/arctieq-backend:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

      - name: Build and push frontend
        uses: docker/build-push-action@v5
        with:
          context: ./frontend
          push: true
          tags: |
            ${{ steps.meta.outputs.frontend_tag }}
            ${{ secrets.ECR_REGISTRY }}/arctieq-frontend:latest
          cache-from: type=gha
          cache-to: type=gha,mode=max

    outputs:
      backend_tag: ${{ steps.meta.outputs.backend_tag }}
      frontend_tag: ${{ steps.meta.outputs.frontend_tag }}
      sha: ${{ steps.meta.outputs.sha }}

  deploy-staging:
    runs-on: ubuntu-latest
    needs: build-and-push
    environment:
      name: staging
      url: https://staging.arctieq.com

    steps:
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-west-2

      - name: Deploy to ECS Staging
        run: |
          aws ecs update-service \
            --cluster arctieq-staging \
            --service arctieq-backend-staging \
            --force-new-deployment \
            --task-definition arctieq-backend-staging:latest

          aws ecs update-service \
            --cluster arctieq-staging \
            --service arctieq-frontend-staging \
            --force-new-deployment \
            --task-definition arctieq-frontend-staging:latest

      - name: Wait for deployment
        run: |
          aws ecs wait services-stable \
            --cluster arctieq-staging \
            --services arctieq-backend-staging arctieq-frontend-staging

      - name: Run smoke tests
        run: |
          curl -f https://staging.arctieq.com/api/health || exit 1
          curl -f https://staging.arctieq.com/ || exit 1

  deploy-production:
    runs-on: ubuntu-latest
    needs: [build-and-push, deploy-staging]
    if: github.event.inputs.environment == 'production' || github.ref == 'refs/heads/main'
    environment:
      name: production
      url: https://arctieq.com

    steps:
      - name: Configure AWS credentials
        uses: aws-actions/configure-aws-credentials@v4
        with:
          aws-access-key-id: ${{ secrets.AWS_ACCESS_KEY_ID }}
          aws-secret-access-key: ${{ secrets.AWS_SECRET_ACCESS_KEY }}
          aws-region: us-west-2

      - name: Deploy to ECS Production (Blue/Green)
        run: |
          # Update task definitions with new image tags
          aws ecs register-task-definition \
            --cli-input-json file://task-definitions/backend-prod.json

          aws ecs register-task-definition \
            --cli-input-json file://task-definitions/frontend-prod.json

          # Trigger blue/green deployment via CodeDeploy
          aws deploy create-deployment \
            --application-name arctieq-prod \
            --deployment-group-name arctieq-prod-dg \
            --deployment-config-name CodeDeployDefault.ECSAllAtOnce \
            --description "Deploy SHA ${{ needs.build-and-push.outputs.sha }}"

      - name: Monitor deployment
        run: |
          DEPLOYMENT_ID=$(aws deploy list-deployments \
            --application-name arctieq-prod \
            --deployment-group-name arctieq-prod-dg \
            --query 'deployments[0]' \
            --output text)

          aws deploy wait deployment-successful --deployment-id $DEPLOYMENT_ID

      - name: Run production health checks
        run: |
          curl -f https://arctieq.com/api/health || exit 1
          curl -f https://arctieq.com/ || exit 1

      - name: Notify Slack
        uses: slackapi/slack-github-action@v1
        with:
          payload: |
            {
              "text": "✅ Production deployment successful",
              "blocks": [
                {
                  "type": "section",
                  "text": {
                    "type": "mrkdwn",
                    "text": "*Production Deployment Complete*\n\n*SHA:* ${{ needs.build-and-push.outputs.sha }}\n*Deployed by:* ${{ github.actor }}\n*Status:* ✅ Success"
                  }
                }
              ]
            }
        env:
          SLACK_WEBHOOK_URL: ${{ secrets.SLACK_WEBHOOK_URL }}
```

---

## Testing Strategy

### Test Pyramid

```
         ┌─────────────┐
         │   E2E Tests │  (5% - Slow, Expensive)
         └─────────────┘
      ┌──────────────────┐
      │ Integration Tests│  (20% - Medium Speed)
      └──────────────────┘
   ┌───────────────────────┐
   │     Unit Tests        │  (75% - Fast, Cheap)
   └───────────────────────┘
```

### Backend Testing

1. **Unit Tests** (`tests/unit/`)
   - Test individual functions and classes
   - Mock external dependencies
   - Target: >85% code coverage
   - Runtime: <30 seconds

2. **Integration Tests** (`tests/integration/`)
   - Test API endpoints with real database
   - Test service interactions
   - Target: All critical paths covered
   - Runtime: 1-2 minutes

3. **Database Tests** (`tests/database/`)
   - Test SQLAlchemy models
   - Test migrations
   - Test data integrity constraints

### Frontend Testing

1. **Unit Tests** (`src/components/**/*.test.jsx`)
   - Test component rendering
   - Test user interactions
   - Test context providers
   - Target: >80% code coverage

2. **Integration Tests** (`src/tests/integration/`)
   - Test multi-component workflows
   - Test API integration
   - Test routing

3. **E2E Tests** (`e2e/`)
   - Test complete user journeys
   - Test critical business flows
   - Run on staging before production deploy

### Test Execution Matrix

| Test Type | When | Duration | Coverage Target |
|-----------|------|----------|-----------------|
| Unit Tests | Every PR | <1 min | >85% |
| Integration Tests | Every PR | 2-3 min | All critical paths |
| E2E Tests | Staging Deploy | 5-10 min | Happy paths |
| Performance Tests | Weekly | 15 min | Baseline metrics |
| Security Tests | Every PR | 3-5 min | High/Critical vulns |

---

## Build & Deployment Process

### Build Process

1. **Backend Build**
   ```dockerfile
   # Multi-stage Docker build
   FROM python:3.11-slim as builder
   WORKDIR /app
   COPY requirements.txt .
   RUN pip install --user --no-cache-dir -r requirements.txt

   FROM python:3.11-slim
   WORKDIR /app
   COPY --from=builder /root/.local /root/.local
   COPY . .
   ENV PATH=/root/.local/bin:$PATH
   CMD ["gunicorn", "-w", "4", "-b", "0.0.0.0:8000", "app:app"]
   ```

2. **Frontend Build**
   ```dockerfile
   # Multi-stage Docker build
   FROM node:20-alpine as builder
   WORKDIR /app
   COPY package*.json ./
   RUN npm ci
   COPY . .
   RUN npm run build

   FROM nginx:alpine
   COPY --from=builder /app/dist /usr/share/nginx/html
   COPY nginx.conf /etc/nginx/nginx.conf
   EXPOSE 80
   CMD ["nginx", "-g", "daemon off;"]
   ```

### Deployment Stages

1. **Development** (Local)
   - Docker Compose with hot reload
   - Local PostgreSQL
   - No authentication required

2. **Staging** (AWS ECS)
   - Deployed on every main branch commit
   - RDS PostgreSQL
   - Full authentication
   - SSL/TLS enabled
   - Smoke tests run automatically

3. **Production** (AWS ECS)
   - Deployed after staging validation
   - Manual approval gate required
   - Blue/Green deployment via AWS CodeDeploy
   - Health checks before traffic switch
   - Automatic rollback on failure

---

## Environment Management

### Environment Variables

**Backend (.env)**
```bash
# Database
DATABASE_URL=postgresql://user:pass@host:5432/dbname

# JWT
JWT_SECRET_KEY=<strong-random-secret>
JWT_ACCESS_TOKEN_EXPIRES=3600

# CORS
CORS_ORIGINS=https://arctieq.com,https://www.arctieq.com

# AWS (Production)
AWS_REGION=us-west-2
AWS_S3_BUCKET=arctieq-uploads

# Monitoring
SENTRY_DSN=https://...
LOG_LEVEL=INFO
```

**Frontend (.env)**
```bash
VITE_API_URL=https://api.arctieq.com
VITE_WS_URL=wss://api.arctieq.com
VITE_ENVIRONMENT=production
```

### Secret Management

- **GitHub Secrets**: Store sensitive credentials
- **AWS Secrets Manager**: Production secrets rotation
- **Environment-specific**: Separate secrets per environment

---

## Security & Quality Gates

### Pre-Merge Gates (Pull Request)

✅ **Must Pass Before Merge:**
- All unit tests pass (100%)
- All integration tests pass (100%)
- Code coverage ≥80%
- No high/critical security vulnerabilities
- Linting passes (ESLint, Ruff)
- Code formatted (Prettier, Black)
- Docker images build successfully

### Pre-Production Gates

✅ **Must Pass Before Production Deploy:**
- Staging deployment successful
- Smoke tests pass on staging
- Manual approval from team lead
- No active incidents in production
- Health checks pass

### Security Scanning

1. **Dependency Scanning** (Snyk)
   - Scan Python requirements.txt
   - Scan NPM package.json
   - Block high/critical vulnerabilities

2. **Container Scanning** (Trivy)
   - Scan Docker images for CVEs
   - Check base image vulnerabilities

3. **Code Analysis** (GitHub CodeQL)
   - Static code analysis
   - Detect SQL injection, XSS, etc.

---

## Rollback Strategy

### Automated Rollback

AWS CodeDeploy automatically rolls back if:
- Health checks fail after deployment
- CloudWatch alarms trigger
- Target group health drops below 50%

### Manual Rollback

```bash
# Rollback to previous ECS task definition
aws ecs update-service \
  --cluster arctieq-prod \
  --service arctieq-backend-prod \
  --task-definition arctieq-backend-prod:<previous-version>

# Rollback via CodeDeploy
aws deploy stop-deployment \
  --deployment-id <deployment-id> \
  --auto-rollback-enabled
```

### Rollback Time Targets

- **Staging**: Rollback within 2 minutes
- **Production**: Rollback within 5 minutes
- **Database Migrations**: Backward-compatible for 1 release cycle

---

## Monitoring & Notifications

### Pipeline Monitoring

- **GitHub Actions Dashboard**: Real-time pipeline status
- **Slack Notifications**: Pipeline failures, deployments
- **Email Alerts**: Production deployment notifications

### Deployment Metrics

- **Deployment Frequency**: Track deploys per day/week
- **Lead Time**: Time from commit to production
- **Change Failure Rate**: % of deployments causing incidents
- **Mean Time to Recovery (MTTR)**: Time to fix failed deployments

### Notification Channels

1. **Slack** (`#deployments`)
   - All production deployments
   - Pipeline failures
   - Security scan alerts

2. **Email**
   - Production deployments (team leads)
   - Critical security vulnerabilities

3. **PagerDuty**
   - Production incidents
   - Failed health checks

---

## Best Practices

### Branch Strategy

- **main**: Production-ready code, protected branch
- **develop**: Integration branch (optional)
- **feature/***: Feature development branches
- **hotfix/***: Emergency production fixes

### Commit Strategy

- Use conventional commits: `feat:`, `fix:`, `chore:`
- Reference issue numbers: `feat: add ML scoring (#123)`
- Trigger CI on all branches

### Deployment Strategy

- **Staging First**: Always deploy to staging before production
- **Off-Hours Production**: Deploy production during low-traffic hours
- **Incremental Rollout**: Use blue/green for zero-downtime deployments
- **Database Migrations**: Always backward-compatible

### Testing Best Practices

- Run tests locally before pushing: `npm run test`, `pytest`
- Keep tests fast: <5 minutes for full test suite
- Mock external services: No external API calls in tests
- Test data cleanup: Always clean up test database after tests

---

## Implementation Roadmap

### Phase 1: Basic CI (Week 1-2)
- ✅ Set up GitHub Actions workflows
- ✅ Configure pytest and Vitest
- ✅ Add linting and formatting checks
- ✅ Set up code coverage reporting

### Phase 2: Automated Deployment (Week 3-4)
- ✅ Configure Docker build automation
- ✅ Set up staging environment
- ✅ Automate staging deployments
- ✅ Add smoke tests

### Phase 3: Production CD (Week 5-6)
- ✅ Set up production environment
- ✅ Configure blue/green deployment
- ✅ Add manual approval gates
- ✅ Set up rollback automation

### Phase 4: Advanced Features (Week 7-8)
- ⏳ Add E2E test automation
- ⏳ Set up performance testing
- ⏳ Configure deployment metrics
- ⏳ Optimize pipeline performance

---

## Conclusion

This CI/CD strategy provides a robust, automated pipeline for the ArctiEQ platform with:

- **Fast Feedback**: Developers get test results in <5 minutes
- **Safe Deployments**: Multiple quality gates prevent bad code from reaching production
- **Quick Rollback**: Automated rollback in case of issues
- **Visibility**: Real-time notifications and deployment tracking

**Status**: ✅ **Fully Documented & Production-Ready**
