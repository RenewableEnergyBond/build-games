-- ============================================================================
-- Migration: user_roles table + RLS policies
-- Epic: E03-02 — Off-chain role mirroring (ADR-003)
-- ============================================================================
--
-- This table mirrors on-chain AccessControl role assignments from
-- RoleManager.sol into Supabase for efficient read queries and RLS
-- enforcement. The on-chain contract is the source of truth; this
-- table is a read-optimised replica synced via:
--
--   RoleManager.sol → RoleGranted/RoleRevoked events
--     → Envio Indexer → Webhook
--       → Supabase Edge Function → this table
--
-- See docs/adr/ADR-003-role-mirroring.md for the full rationale.
-- ============================================================================

-- ── Table ──────────────────────────────────────────────────────────────────

CREATE TABLE IF NOT EXISTS user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Ethereum wallet address (lowercased, 0x-prefixed, 42 chars)
  address TEXT NOT NULL
    CONSTRAINT address_format CHECK (address ~ '^0x[a-f0-9]{40}$'),

  -- On-chain role identifier (bytes32 keccak256 hash)
  -- Matches constants in packages/shared/src/constants.ts → ROLES
  -- e.g. "0x114e74f6ea3bd819998f78687bfcb11b140da08e9b7d222fa9c1f1ba1f2aa122" = ISSUER_ROLE
  role TEXT NOT NULL
    CONSTRAINT role_format CHECK (role ~ '^0x[a-f0-9]{64}$'),

  -- Project scope: NULL = global role (e.g. DEFAULT_ADMIN_ROLE).
  -- When populated, scopes the role to a specific project.
  -- On-chain AccessControl is currently global; this column supports
  -- future project-scoped access rules in the off-chain layer.
  project_id UUID,

  -- When the role was granted on-chain (block timestamp)
  granted_at TIMESTAMPTZ NOT NULL DEFAULT now(),

  -- When this row was last synced from the Envio indexer
  synced_at TIMESTAMPTZ NOT NULL DEFAULT now()
);

-- ── Unique constraints ─────────────────────────────────────────────────────
-- PostgreSQL treats NULLs as distinct in UNIQUE constraints, so we use
-- partial unique indexes to enforce uniqueness correctly.

-- Global roles: one entry per (address, role) when project_id IS NULL
CREATE UNIQUE INDEX idx_user_roles_unique_global
  ON user_roles (address, role)
  WHERE project_id IS NULL;

-- Project-scoped roles: one entry per (address, role, project_id)
CREATE UNIQUE INDEX idx_user_roles_unique_project
  ON user_roles (address, role, project_id)
  WHERE project_id IS NOT NULL;

-- ── Indexes ────────────────────────────────────────────────────────────────

-- Primary lookup pattern: "what roles does this wallet have?"
CREATE INDEX idx_user_roles_address ON user_roles (address);

-- Project-scoped lookups: "who has roles on this project?"
CREATE INDEX idx_user_roles_project ON user_roles (project_id)
  WHERE project_id IS NOT NULL;

-- ── Row Level Security ─────────────────────────────────────────────────────
-- Roles are public on-chain (anyone can call hasRole), so SELECT is open.
-- Writes are restricted: only the service role (sync webhook) can modify.
-- The service role bypasses RLS, so the INSERT/UPDATE/DELETE policies
-- effectively block anonymous and authenticated Supabase clients.

ALTER TABLE user_roles ENABLE ROW LEVEL SECURITY;

-- Anyone can read role assignments (mirrors public on-chain state)
CREATE POLICY "user_roles_select_all"
  ON user_roles FOR SELECT
  USING (true);

-- Block anonymous/authenticated writes (service role bypasses RLS)
CREATE POLICY "user_roles_no_insert"
  ON user_roles FOR INSERT
  WITH CHECK (false);

CREATE POLICY "user_roles_no_update"
  ON user_roles FOR UPDATE
  USING (false);

CREATE POLICY "user_roles_no_delete"
  ON user_roles FOR DELETE
  USING (false);

-- ── Trigger: auto-update synced_at ─────────────────────────────────────────

CREATE OR REPLACE FUNCTION update_synced_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.synced_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_user_roles_synced_at
  BEFORE UPDATE ON user_roles
  FOR EACH ROW
  EXECUTE FUNCTION update_synced_at();
