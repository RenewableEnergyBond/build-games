/**
 * useLoginModal — Global login modal state management.
 *
 * Provides a shared reactive state to open/close the login modal from
 * anywhere in the app and optionally set a redirect route after
 * successful authentication.
 *
 * Used by:
 *   - `useAuthGuard` to request login before navigating to protected pages
 *   - `LoginButton` to react to open requests and handle post-login redirect
 *   - Auth middleware as a fallback safety net
 *
 * @see useAuthGuard for the guarded navigation composable
 * @see LoginButton for the modal UI
 */
export function useLoginModal() {
  /** Whether the login modal should be open. */
  const isLoginModalOpen = useState<boolean>("login-modal-open", () => false);

  /** Route to navigate to after successful login (null = no redirect). */
  const pendingRedirect = useState<string | null>("login-pending-redirect", () => null);

  /**
   * Open the login modal, optionally setting a post-login redirect.
   */
  function openLoginModal(redirectTo?: string): void {
    if (redirectTo) {
      pendingRedirect.value = redirectTo;
    }
    isLoginModalOpen.value = true;
  }

  /**
   * Close the login modal and clear any pending redirect.
   */
  function closeLoginModal(): void {
    isLoginModalOpen.value = false;
    pendingRedirect.value = null;
  }

  /**
   * Consume the pending redirect — returns the route and clears it.
   * Called by LoginButton after successful authentication.
   */
  function consumePendingRedirect(): string | null {
    const route = pendingRedirect.value;
    pendingRedirect.value = null;
    return route;
  }

  return {
    isLoginModalOpen,
    pendingRedirect: readonly(pendingRedirect),
    openLoginModal,
    closeLoginModal,
    consumePendingRedirect,
  };
}
