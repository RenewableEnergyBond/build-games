/**
 * Role types for the Rebond frontend.
 *
 * Provides a Supabase-agnostic interface for role data so that
 * components and composables don't depend on database types directly.
 *
 * @see packages/shared/src/constants.ts — ROLES, ROLE_NAMES
 * @see supabase/migrations/20260302000000_user_roles.sql — table schema
 */

/** A role assignment as returned by the useUserRole composable. */
export interface UserRole {
  /** Ethereum wallet address (lowercased, 0x-prefixed) */
  readonly address: string;
  /** On-chain role identifier (bytes32 keccak256 hash) */
  readonly role: string;
  /** Human-readable role name (e.g. "Issuer", "Operator") */
  readonly roleName: string;
  /** Project UUID if the role is project-scoped, null for global roles */
  readonly projectId: string | null;
  /** ISO timestamp of when the role was granted on-chain */
  readonly grantedAt: string;
}

/**
 * Role hierarchy for determining the "highest" role.
 * Higher number = more privileges.
 */
export const ROLE_HIERARCHY: Record<string, number> = {
  Viewer: 1,
  Operator: 2,
  Issuer: 3,
  Admin: 4,
} as const;
