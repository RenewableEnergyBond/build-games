/**
 * useAllRoles — Fetch all role assignments from Supabase (E03-06).
 *
 * Used by the admin/roles page to display all assigned roles.
 * This queries the `user_roles` table without address filter
 * (RLS allows SELECT for all, since role assignments are public on-chain).
 *
 * @see useUserRole for the per-user variant
 * @see ADR-003 for role mirroring rationale
 */
import { ROLE_NAMES } from "@rebond/shared";
import type { Database } from "@rebond/shared/database";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { UserRole } from "~/types/roles";

/** Row shape returned by a select on user_roles. */
type UserRoleRow = Database["public"]["Tables"]["user_roles"]["Row"];

/**
 * Resolve a bytes32 role hash to a human-readable name.
 */
function resolveRoleName(roleHash: string): string {
  return (ROLE_NAMES as Record<string, string>)[roleHash] ?? "Unknown";
}

export function useAllRoles() {
  const nuxtApp = useNuxtApp();

  const supabase = computed<SupabaseClient<Database> | null>(() => {
    return (nuxtApp.$supabase as SupabaseClient<Database> | null) ?? null;
  });

  /** All role assignments in the system. */
  const allRoles = useState<UserRole[]>("admin-all-roles", () => []);

  /** Whether a fetch is in progress. */
  const isLoading = useState<boolean>("admin-all-roles-loading", () => false);

  /** Error from the last fetch. */
  const fetchError = useState<string | null>("admin-all-roles-error", () => null);

  /**
   * Fetch all role assignments from Supabase.
   * Ordered by granted_at descending (most recent first).
   */
  async function fetchAllRoles(): Promise<void> {
    const client = supabase.value;
    if (!client) {
      fetchError.value = "Supabase client is not configured.";
      return;
    }

    isLoading.value = true;
    fetchError.value = null;

    try {
      const { data, error } = await client
        .from("user_roles")
        .select("*")
        .order("granted_at", { ascending: false });

      if (error) {
        console.error("[useAllRoles] Supabase query failed:", error);
        fetchError.value = error.message;
        allRoles.value = [];
        return;
      }

      allRoles.value = ((data ?? []) as UserRoleRow[]).map((row) => ({
        address: row.address,
        role: row.role,
        roleName: resolveRoleName(row.role),
        projectId: row.project_id,
        grantedAt: row.granted_at,
      }));
    } catch (error) {
      console.error("[useAllRoles] Failed to fetch roles:", error);
      fetchError.value = error instanceof Error ? error.message : "Failed to fetch roles.";
      allRoles.value = [];
    } finally {
      isLoading.value = false;
    }
  }

  return {
    allRoles: readonly(allRoles),
    isLoading: readonly(isLoading),
    fetchError: readonly(fetchError),
    fetchAllRoles,
  };
}
