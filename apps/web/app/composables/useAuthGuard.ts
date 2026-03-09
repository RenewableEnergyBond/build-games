/**
 * useAuthGuard — Guarded navigation for authenticated-only routes.
 *
 * Instead of silently redirecting to `/` when unauthenticated (current
 * behaviour), this composable intercepts the navigation, opens the login
 * modal, and redirects to the target page after successful authentication.
 *
 * Usage in templates:
 *   ```vue
 *   <button @click="guardedNavigateTo('/bonds/create')">Tokenize now</button>
 *   ```
 *
 * Usage in navigation items (e.g. UNavigationMenu):
 *   ```ts
 *   { label: 'Tokenize', click: () => guardedNavigateTo('/bonds/create') }
 *   ```
 *
 * @see useLoginModal for the underlying modal state
 * @see LoginButton for post-login redirect handling
 */
export function useAuthGuard() {
  const { isAuthenticated } = useAuth();
  const { openLoginModal } = useLoginModal();

  /**
   * Navigate to a route if authenticated, or open the login modal
   * with a pending redirect if not.
   */
  function guardedNavigateTo(route: string): void {
    if (isAuthenticated.value) {
      navigateTo(route);
    } else {
      openLoginModal(route);
    }
  }

  return {
    guardedNavigateTo,
  };
}
