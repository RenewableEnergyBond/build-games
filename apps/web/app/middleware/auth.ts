/**
 * Auth middleware — Page-level route guard (E03-07).
 *
 * Named middleware that protects pages requiring authentication
 * and/or specific roles. Applied via `definePageMeta()`:
 *
 *   ```ts
 *   definePageMeta({
 *     middleware: "auth",
 *     auth: { requiredRole: "canAccessAdmin" }, // optional role check
 *   });
 *   ```
 *
 * Behaviour:
 *   1. Not authenticated → redirect to `/` with a `?reason=auth` query param
 *   2. Authenticated but missing role → redirect to `/` with `?reason=forbidden`
 *   3. Roles still loading → allow navigation (guard runs again reactively)
 *
 * This is a client-side guard only. Server-side protection relies on
 * Supabase RLS policies and contract-level access control.
 *
 * @see useAuth for authentication state
 * @see usePermissions for permission checks
 * @see E03-04 acceptance criteria
 */
export default defineNuxtRouteMiddleware((to) => {
  const { isAuthenticated } = useAuth();

  // ── Step 1: require authentication ─────────────────────────────────
  if (!isAuthenticated.value) {
    return navigateTo({ path: "/", query: { reason: "auth" } });
  }

  // ── Step 2: optional role check ────────────────────────────────────
  const meta = to.meta as { auth?: { requiredRole?: string } };
  const requiredRole = meta.auth?.requiredRole;

  if (requiredRole) {
    const permissions = usePermissions();
    const { isLoadingRoles } = permissions;

    // Roles not yet loaded — let the page render; it will re-check reactively
    if (isLoadingRoles.value) return;

    const permissionRef = permissions[requiredRole as keyof typeof permissions];
    if (permissionRef && "value" in permissionRef && !permissionRef.value) {
      return navigateTo({ path: "/", query: { reason: "forbidden" } });
    }
  }
});
