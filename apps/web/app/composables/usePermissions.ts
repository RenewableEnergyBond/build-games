/**
 * usePermissions — Semantic permission checks derived from user roles (E03-07).
 *
 * Translates raw role booleans (isAdmin, isIssuer, etc.) into
 * domain-specific action permissions. Components should use these
 * rather than checking roles directly — this decouples the UI from
 * the role model and makes future permission changes a single-file edit.
 *
 * Example:
 *   ```ts
 *   const { canGrantRoles, canAnchorDocuments } = usePermissions();
 *   ```
 *
 * Permission matrix:
 *   ┌─────────────────────────┬───────┬────────┬──────────┬────────┐
 *   │ Permission              │ Admin │ Issuer │ Operator │ Viewer │
 *   ├─────────────────────────┼───────┼────────┼──────────┼────────┤
 *   │ canGrantRoles           │  ✓    │        │          │        │
 *   │ canRevokeRoles          │  ✓    │        │          │        │
 *   │ canCreateProject        │  ✓    │  ✓     │          │        │
 *   │ canAnchorDocuments      │  ✓    │  ✓     │          │        │
 *   │ canPublishReports       │  ✓    │  ✓     │  ✓       │        │
 *   │ canLogLifecycleEvents   │  ✓    │  ✓     │  ✓       │        │
 *   │ canViewProjects         │  ✓    │  ✓     │  ✓       │  ✓     │
 *   │ canViewDocuments        │  ✓    │  ✓     │  ✓       │  ✓     │
 *   │ canAccessAdmin          │  ✓    │        │          │        │
 *   └─────────────────────────┴───────┴────────┴──────────┴────────┘
 *
 * @see useUserRole for the underlying role state
 * @see E03-04 acceptance criteria
 */
export function usePermissions() {
  const { isAdmin, isIssuer, isOperator, hasAnyRole, isLoadingRoles } = useUserRole();

  // ── Admin-only ─────────────────────────────────────────────────────

  /** Can grant roles to other addresses (DEFAULT_ADMIN_ROLE only). */
  const canGrantRoles = computed(() => isAdmin.value);

  /** Can revoke roles from other addresses (DEFAULT_ADMIN_ROLE only). */
  const canRevokeRoles = computed(() => isAdmin.value);

  /** Can access the admin section (/admin/*). */
  const canAccessAdmin = computed(() => isAdmin.value);

  // ── Issuer+ ────────────────────────────────────────────────────────

  /** Can create new bond projects. */
  const canCreateProject = computed(() => isAdmin.value || isIssuer.value);

  /** Can anchor documents on-chain (DocumentAnchor.sol). */
  const canAnchorDocuments = computed(() => isAdmin.value || isIssuer.value);

  // ── Operator+ ──────────────────────────────────────────────────────

  /** Can publish reports (performance, compliance, etc.). */
  const canPublishReports = computed(() => isAdmin.value || isIssuer.value || isOperator.value);

  /** Can log lifecycle events on-chain (LifecycleEventLog.sol). */
  const canLogLifecycleEvents = computed(() => isAdmin.value || isIssuer.value || isOperator.value);

  // ── Viewer+ (any role) ─────────────────────────────────────────────

  /** Can view project listings and details. */
  const canViewProjects = computed(() => hasAnyRole.value);

  /** Can view anchored documents. */
  const canViewDocuments = computed(() => hasAnyRole.value);

  return {
    // Admin-only
    canGrantRoles,
    canRevokeRoles,
    canAccessAdmin,

    // Issuer+
    canCreateProject,
    canAnchorDocuments,

    // Operator+
    canPublishReports,
    canLogLifecycleEvents,

    // Viewer+ (any role)
    canViewProjects,
    canViewDocuments,

    // Pass-through for convenience
    isLoadingRoles,
  };
}
