import { ROLES, ROLE_NAMES } from "@rebond/shared";
import type { Database } from "@rebond/shared/database";
/**
 * useUserRole — Composable for querying the authenticated user's roles (E03-02).
 *
 * Reads from the Supabase `user_roles` table (a read-optimised replica of
 * on-chain AccessControl state, per ADR-003). The query uses the anonymous
 * Supabase key and filters by the user's wallet address.
 *
 * Exposed API:
 *   - State:    `roles`, `primaryRole`, `isLoadingRoles`
 *   - Booleans: `isAdmin`, `isIssuer`, `isOperator`, `isViewer`, `hasAnyRole`
 *   - Actions:  `fetchRoles()`, `clearRoles()`
 *
 * Usage:
 *   ```ts
 *   const { primaryRole, isIssuer, fetchRoles } = useUserRole();
 *   ```
 *
 * @see ADR-003 for role mirroring rationale
 * @see types/roles.ts for UserRole interface
 */
import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "~/types/roles";
import { ROLE_HIERARCHY } from "~/types/roles";

/** Row shape returned by a select on user_roles. */
type UserRoleRow = Database["public"]["Tables"]["user_roles"]["Row"];

/**
 * Resolve a bytes32 role hash to a human-readable name.
 * Falls back to "Unknown" for unrecognised hashes.
 */
function resolveRoleName(roleHash: string): string {
  return (ROLE_NAMES as Record<string, string>)[roleHash] ?? "Unknown";
}

export function useUserRole() {
  const nuxtApp = useNuxtApp();
  const { walletAddress } = useAuth();

  /**
   * Access the Supabase client from the plugin.
   * May be null if Supabase env vars are not configured.
   */
  const supabase = computed<SupabaseClient<Database> | null>(() => {
    return (nuxtApp.$supabase as SupabaseClient<Database> | null) ?? null;
  });

  // ── State ──────────────────────────────────────────────────────────

  /** All roles assigned to the current user. */
  const roles = useState<UserRole[]>("user-roles", () => []);

  /** Whether a role fetch is in progress. */
  const isLoadingRoles = useState<boolean>("user-roles-loading", () => false);

  /** Error from the last role fetch, if any. */
  const roleError = useState<string | null>("user-role-error", () => null);

  // ── Derived state ──────────────────────────────────────────────────

  /** The user's highest-privilege role (based on ROLE_HIERARCHY). */
  const primaryRole = computed<UserRole | null>(() => {
    if (roles.value.length === 0) return null;
    return roles.value.reduce((highest, current) => {
      const currentLevel = ROLE_HIERARCHY[current.roleName] ?? 0;
      const highestLevel = ROLE_HIERARCHY[highest.roleName] ?? 0;
      return currentLevel > highestLevel ? current : highest;
    });
  });

  /** Human-readable label for the primary role (e.g. "Issuer"). */
  const primaryRoleName = computed<string | null>(() => primaryRole.value?.roleName ?? null);

  const isAdmin = computed(() => roles.value.some((r) => r.role === ROLES.DEFAULT_ADMIN));

  const isIssuer = computed(() => roles.value.some((r) => r.role === ROLES.ISSUER));

  const isOperator = computed(() => roles.value.some((r) => r.role === ROLES.OPERATOR));

  const isViewer = computed(() => roles.value.some((r) => r.role === ROLES.VIEWER));

  const hasAnyRole = computed(() => roles.value.length > 0);

  // ── Actions ────────────────────────────────────────────────────────

  /**
   * Fetch the current user's roles from Supabase.
   *
   * Queries the `user_roles` table filtered by the user's wallet address.
   * This is a lightweight SELECT with RLS allowing public reads (role
   * assignments are public on-chain).
   */
  async function fetchRoles(): Promise<void> {
    const client = supabase.value;
    const address = walletAddress.value;

    if (!client || !address) {
      roles.value = [];
      return;
    }

    isLoadingRoles.value = true;
    roleError.value = null;

    try {
      const { data, error } = await client
        .from("user_roles")
        .select("*")
        .eq("address", address.toLowerCase());

      if (error) {
        console.error("[useUserRole] Supabase query failed:", error);
        roleError.value = error.message;
        roles.value = [];
        return;
      }

      roles.value = ((data ?? []) as UserRoleRow[]).map((row) => ({
        address: row.address,
        role: row.role,
        roleName: resolveRoleName(row.role),
        projectId: row.project_id,
        grantedAt: row.granted_at,
      }));
    } catch (error) {
      console.error("[useUserRole] Failed to fetch roles:", error);
      roleError.value = error instanceof Error ? error.message : "Failed to fetch roles.";
      roles.value = [];
    } finally {
      isLoadingRoles.value = false;
    }
  }

  /**
   * Clear all role state (called on logout).
   */
  function clearRoles(): void {
    roles.value = [];
    roleError.value = null;
    isLoadingRoles.value = false;
  }

  /**
   * Check if the user has a specific role for a given project.
   */
  function hasRoleForProject(roleHash: string, projectId: string): boolean {
    return roles.value.some(
      (r) => r.role === roleHash && (r.projectId === projectId || r.projectId === null),
    );
  }

  return {
    // State
    roles: readonly(roles),
    primaryRole,
    primaryRoleName,
    isLoadingRoles: readonly(isLoadingRoles),
    roleError: readonly(roleError),

    // Role booleans
    isAdmin,
    isIssuer,
    isOperator,
    isViewer,
    hasAnyRole,

    // Actions
    fetchRoles,
    clearRoles,
    hasRoleForProject,
  };
}
