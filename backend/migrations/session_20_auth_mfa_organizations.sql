-- Session 20: Authentication Completion - MFA & Multi-Tenant Organizations
-- Features: AUTH-004 (MFA) and AUTH-006 (Organizations)
-- Date: November 11, 2025

-- ============================================================================
-- Feature AUTH-004: Multi-Factor Authentication (MFA)
-- ============================================================================

-- Add MFA columns to users table
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_enabled BOOLEAN DEFAULT FALSE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_secret VARCHAR(32);
ALTER TABLE users ADD COLUMN IF NOT EXISTS mfa_backup_codes TEXT;

-- Index for faster MFA lookups
CREATE INDEX IF NOT EXISTS idx_users_mfa_enabled ON users(mfa_enabled);

-- ============================================================================
-- Feature AUTH-006: Organization/Tenant Management
-- ============================================================================

-- Create organizations table
CREATE TABLE IF NOT EXISTS organizations (
    id SERIAL PRIMARY KEY,
    name VARCHAR(200) NOT NULL,
    slug VARCHAR(100) UNIQUE NOT NULL,
    description TEXT,
    settings TEXT,  -- JSON object with custom settings
    plan VARCHAR(50) DEFAULT 'free',  -- free, basic, pro, enterprise
    max_users INTEGER DEFAULT 5,
    max_projects INTEGER DEFAULT 100,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- Index for slug lookups
CREATE INDEX IF NOT EXISTS idx_organizations_slug ON organizations(slug);
CREATE INDEX IF NOT EXISTS idx_organizations_is_active ON organizations(is_active);

-- Create organization_members junction table
CREATE TABLE IF NOT EXISTS organization_members (
    id SERIAL PRIMARY KEY,
    organization_id INTEGER NOT NULL REFERENCES organizations(id) ON DELETE CASCADE,
    user_id INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    role VARCHAR(50) DEFAULT 'member',  -- owner, admin, member, viewer
    permissions TEXT,  -- JSON array of permission strings
    joined_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(organization_id, user_id)
);

-- Indexes for faster queries
CREATE INDEX IF NOT EXISTS idx_org_members_org_id ON organization_members(organization_id);
CREATE INDEX IF NOT EXISTS idx_org_members_user_id ON organization_members(user_id);
CREATE INDEX IF NOT EXISTS idx_org_members_role ON organization_members(role);

-- ============================================================================
-- Data Verification Queries
-- ============================================================================

-- Verify MFA columns were added
SELECT column_name, data_type, column_default
FROM information_schema.columns
WHERE table_name = 'users'
AND column_name IN ('mfa_enabled', 'mfa_secret', 'mfa_backup_codes');

-- Verify organizations table was created
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'organizations'
ORDER BY ordinal_position;

-- Verify organization_members table was created
SELECT column_name, data_type
FROM information_schema.columns
WHERE table_name = 'organization_members'
ORDER BY ordinal_position;

-- Count current users (for reference)
SELECT COUNT(*) as total_users FROM users;

-- ============================================================================
-- Sample Data (Optional - for testing)
-- ============================================================================

-- Create a sample organization (commented out - uncomment for testing)
-- INSERT INTO organizations (name, slug, description, plan, max_users, max_projects)
-- VALUES ('Arciteq Demo Organization', 'arciteq-demo', 'Sample organization for testing', 'pro', 50, 1000);

-- ============================================================================
-- Migration Notes
-- ============================================================================

/*
This migration adds:
1. MFA support with TOTP and backup codes (AUTH-004)
2. Multi-tenant organization management (AUTH-006)

Authentication Category Progress:
- Before: 9/11 features (82% complete)
- After: 11/11 features (100% complete) ✅

Platform Progress:
- Before: 72/87 features (82.8% complete)
- After: 74/87 features (85.1% complete)

To apply this migration:
1. Backup your database first
2. Run: psql -U your_user -d arciteq_db -f session_20_auth_mfa_organizations.sql
3. Or use Flask-Migrate: flask db upgrade

Testing Checklist:
□ MFA setup generates QR code and secret
□ TOTP verification works with Google Authenticator
□ Backup codes can be used once and are consumed
□ Organizations can be created with unique slugs
□ Members can be added/removed with proper roles
□ Organization owners cannot be removed if they're the last owner
□ Data isolation works correctly (members only see their org's data)
*/
