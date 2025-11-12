-- Session 24: Organization-Project Integration
-- Date: November 11, 2025
-- Purpose: Connect projects to organizations for multi-tenant data isolation

-- ============================================================================
-- Add organization_id to projects table
-- ============================================================================

-- Add the organization_id column (nullable initially for migration)
ALTER TABLE projects ADD COLUMN IF NOT EXISTS organization_id INTEGER;

-- Add foreign key constraint
ALTER TABLE projects ADD CONSTRAINT fk_projects_organization
    FOREIGN KEY (organization_id) REFERENCES organizations(id) ON DELETE CASCADE;

-- Add index for faster organization-based project queries
CREATE INDEX IF NOT EXISTS idx_projects_organization_id ON projects(organization_id);

-- Add composite index for organization + created_at (common query pattern)
CREATE INDEX IF NOT EXISTS idx_projects_org_created ON projects(organization_id, created_at DESC);

-- ============================================================================
-- Data Migration: Assign existing projects to default organizations
-- ============================================================================

-- Strategy: Create a default organization for each user who has projects
-- but is not yet a member of any organization

-- Step 1: Create default organizations for users with projects but no org membership
INSERT INTO organizations (name, slug, description, plan, max_users, max_projects, is_active)
SELECT DISTINCT
    CONCAT(u.email, '''s Projects'),
    CONCAT('user-', u.id, '-default'),
    'Default organization for existing projects',
    'free',
    5,
    100,
    TRUE
FROM users u
INNER JOIN projects p ON p.id IS NOT NULL  -- Users who have any projects
WHERE NOT EXISTS (
    SELECT 1 FROM organization_members om WHERE om.user_id = u.id
)
ON CONFLICT (slug) DO NOTHING;

-- Step 2: Add users as owners of their default organizations (if created above)
INSERT INTO organization_members (organization_id, user_id, role)
SELECT o.id, u.id, 'owner'
FROM users u
INNER JOIN organizations o ON o.slug = CONCAT('user-', u.id, '-default')
WHERE NOT EXISTS (
    SELECT 1 FROM organization_members om
    WHERE om.user_id = u.id AND om.organization_id = o.id
)
ON CONFLICT (organization_id, user_id) DO NOTHING;

-- Step 3: Assign all existing projects to users' first organization
-- (This assumes each user is a member of at least one organization now)
UPDATE projects
SET organization_id = (
    SELECT om.organization_id
    FROM organization_members om
    WHERE om.user_id = (
        -- Get the user who likely created this project (first user in the system for now)
        -- In a real migration, you'd have a user_id column on projects
        SELECT id FROM users ORDER BY id LIMIT 1
    )
    ORDER BY
        CASE
            WHEN om.role = 'owner' THEN 1
            WHEN om.role = 'admin' THEN 2
            ELSE 3
        END
    LIMIT 1
)
WHERE organization_id IS NULL;

-- Step 4: For any remaining projects without an organization, assign to first available org
UPDATE projects
SET organization_id = (
    SELECT id FROM organizations WHERE is_active = TRUE ORDER BY id LIMIT 1
)
WHERE organization_id IS NULL;

-- ============================================================================
-- Make organization_id NOT NULL after migration
-- ============================================================================

-- Now that all projects have an organization, make the column required
ALTER TABLE projects ALTER COLUMN organization_id SET NOT NULL;

-- ============================================================================
-- Add user_id to projects for proper ownership tracking
-- ============================================================================

-- Add user_id column to track who created each project
ALTER TABLE projects ADD COLUMN IF NOT EXISTS user_id INTEGER;

-- Add foreign key constraint
ALTER TABLE projects ADD CONSTRAINT fk_projects_user
    FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE SET NULL;

-- Add index for faster user-based project queries
CREATE INDEX IF NOT EXISTS idx_projects_user_id ON projects(user_id);

-- Assign existing projects to first user (temporary - should be updated with actual logic)
UPDATE projects
SET user_id = (SELECT id FROM users ORDER BY id LIMIT 1)
WHERE user_id IS NULL;

-- ============================================================================
-- Verification Queries
-- ============================================================================

-- Verify organization_id column was added
SELECT column_name, data_type, is_nullable
FROM information_schema.columns
WHERE table_name = 'projects'
AND column_name IN ('organization_id', 'user_id');

-- Verify all projects have an organization
SELECT
    COUNT(*) as total_projects,
    COUNT(organization_id) as projects_with_org,
    COUNT(*) - COUNT(organization_id) as projects_without_org
FROM projects;

-- Show project distribution by organization
SELECT
    o.name as organization_name,
    o.slug,
    COUNT(p.id) as project_count
FROM organizations o
LEFT JOIN projects p ON p.organization_id = o.id
GROUP BY o.id, o.name, o.slug
ORDER BY project_count DESC;

-- ============================================================================
-- Migration Notes
-- ============================================================================

/*
This migration adds:
1. organization_id to projects table (required, with foreign key)
2. user_id to projects table (tracks project creator)
3. Indexes for performance optimization
4. Data migration for existing projects

Platform Progress:
- Before: 85.1% complete (74/87 features)
- After: This is part of organization feature enhancement

To apply this migration:
1. Backup your database first: pg_dump arciteq_db > backup_session_24.sql
2. Run: psql -U your_user -d arciteq_db -f session_24_organization_project_integration.sql
3. Or use Flask-Migrate: flask db upgrade

Post-Migration Tasks:
□ Update project creation endpoints to require organization_id
□ Update project list endpoints to filter by organization
□ Add organization switcher UI component
□ Update Dashboard to show organization-scoped metrics
□ Test data isolation between organizations

Security Considerations:
- All project queries MUST filter by organization_id
- Verify user membership before allowing project access
- Implement row-level security for production deployments
*/
