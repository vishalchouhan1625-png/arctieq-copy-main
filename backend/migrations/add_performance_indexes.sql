-- Performance Indexes for Arciteq Database
-- Add indexes to improve query performance
-- Run this migration to add indexes to frequently queried columns

-- ============================================================================
-- AUDIT_LOGS TABLE - Frequently filtered by timestamp and status
-- ============================================================================

-- Index for timestamp-based queries (most recent logs)
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at
ON audit_logs(created_at DESC);

-- Index for status code filtering
CREATE INDEX IF NOT EXISTS idx_audit_logs_response_status
ON audit_logs(response_status);

-- Composite index for error log queries
CREATE INDEX IF NOT EXISTS idx_audit_logs_errors
ON audit_logs(response_status, created_at DESC)
WHERE response_status >= 400;

-- ============================================================================
-- USER_ACTION_LOGS TABLE - Audit trail queries
-- ============================================================================

-- Index for user-specific action queries
CREATE INDEX IF NOT EXISTS idx_user_action_logs_user_timestamp
ON user_action_logs(user_id, created_at DESC);

-- Index for action type filtering
CREATE INDEX IF NOT EXISTS idx_user_action_logs_action_type
ON user_action_logs(action_type, created_at DESC);

-- ============================================================================
-- PROJECTS TABLE - Main business entity
-- ============================================================================

-- Index for organization-based project queries
CREATE INDEX IF NOT EXISTS idx_projects_organization
ON projects(organization_id, created_at DESC);

-- Index for user's projects
CREATE INDEX IF NOT EXISTS idx_projects_user
ON projects(user_id, created_at DESC);

-- Index for state-based filtering
CREATE INDEX IF NOT EXISTS idx_projects_state
ON projects(state);

-- Index for timestamp-based sorting
CREATE INDEX IF NOT EXISTS idx_projects_updated_at
ON projects(updated_at DESC);

-- ============================================================================
-- NOTIFICATIONS TABLE - Frequently accessed by users
-- ============================================================================

-- Composite index for unread notifications
CREATE INDEX IF NOT EXISTS idx_notifications_user_unread
ON notifications(user_id, is_read, created_at DESC);

-- Index for notification type filtering
CREATE INDEX IF NOT EXISTS idx_notifications_type
ON notifications(type, created_at DESC);

-- ============================================================================
-- API_KEYS TABLE - Authentication lookups
-- ============================================================================

-- Index for active key lookups (already has key_hash index)
CREATE INDEX IF NOT EXISTS idx_api_keys_user_active
ON api_keys(user_id, is_active);

-- Index for expiration checks
CREATE INDEX IF NOT EXISTS idx_api_keys_expires_at
ON api_keys(expires_at)
WHERE expires_at IS NOT NULL;

-- ============================================================================
-- SCHEDULED_REPORTS TABLE - Job processing
-- ============================================================================

-- Index for next run time (job scheduler)
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_next_run
ON scheduled_reports(next_run, active)
WHERE active = TRUE;

-- Index for user's reports
CREATE INDEX IF NOT EXISTS idx_scheduled_reports_created_by
ON scheduled_reports(created_by, active);

-- ============================================================================
-- PERFORMANCE_METRICS TABLE - Performance monitoring
-- ============================================================================

-- Index for endpoint performance analysis
CREATE INDEX IF NOT EXISTS idx_performance_metrics_endpoint
ON performance_metrics(endpoint, created_at DESC);

-- Index for slow request identification
CREATE INDEX IF NOT EXISTS idx_performance_metrics_slow_requests
ON performance_metrics(response_time, created_at DESC)
WHERE response_time > 1.0;

-- Composite index for user performance analysis
CREATE INDEX IF NOT EXISTS idx_performance_metrics_user_time
ON performance_metrics(user_id, created_at DESC)
WHERE user_id IS NOT NULL;

-- ============================================================================
-- WEBHOOK_LOGS TABLE - Webhook delivery tracking
-- ============================================================================

-- Index for webhook-specific logs
CREATE INDEX IF NOT EXISTS idx_webhook_logs_webhook_time
ON webhook_logs(webhook_id, created_at DESC);

-- Index for failed deliveries
CREATE INDEX IF NOT EXISTS idx_webhook_logs_failures
ON webhook_logs(webhook_id, status, created_at DESC)
WHERE status = 'failed';

-- ============================================================================
-- ORGANIZATIONS TABLE - Multi-tenant queries
-- ============================================================================

-- Index for slug-based lookups (already unique, but explicit index helps)
CREATE INDEX IF NOT EXISTS idx_organizations_slug
ON organizations(slug) WHERE is_active = TRUE;

-- Index for active organizations
CREATE INDEX IF NOT EXISTS idx_organizations_active
ON organizations(is_active, created_at DESC);

-- ============================================================================
-- ORGANIZATION_MEMBERS TABLE - Membership lookups
-- ============================================================================

-- Index for user's organizations
CREATE INDEX IF NOT EXISTS idx_org_members_user
ON organization_members(user_id, joined_at DESC);

-- Composite index for role-based queries
CREATE INDEX IF NOT EXISTS idx_org_members_org_role
ON organization_members(organization_id, role);

-- ============================================================================
-- STATISTICS & ANALYSIS
-- ============================================================================

-- Analyze tables to update statistics for query planner
ANALYZE audit_logs;
ANALYZE user_action_logs;
ANALYZE projects;
ANALYZE notifications;
ANALYZE api_keys;
ANALYZE scheduled_reports;
ANALYZE performance_metrics;
ANALYZE webhook_logs;
ANALYZE organizations;
ANALYZE organization_members;

-- ============================================================================
-- VERIFICATION QUERIES
-- ============================================================================

-- Verify indexes were created
-- Run these queries to confirm indexes exist:

-- SELECT schemaname, tablename, indexname, indexdef
-- FROM pg_indexes
-- WHERE schemaname = 'public'
-- AND indexname LIKE 'idx_%'
-- ORDER BY tablename, indexname;

-- ============================================================================
-- PERFORMANCE NOTES
-- ============================================================================

-- 1. Indexes improve SELECT performance but slightly slow down INSERT/UPDATE
-- 2. Partial indexes (WHERE clauses) are more efficient for filtered queries
-- 3. Composite indexes support queries on leading columns
-- 4. Monitor index usage with: pg_stat_user_indexes
-- 5. Remove unused indexes periodically to reduce maintenance overhead

-- To check index usage:
-- SELECT schemaname, tablename, indexname, idx_scan, idx_tup_read, idx_tup_fetch
-- FROM pg_stat_user_indexes
-- WHERE schemaname = 'public'
-- ORDER BY idx_scan DESC;
