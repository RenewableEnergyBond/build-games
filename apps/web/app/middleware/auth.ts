/**
 * Auth middleware — redirects unauthenticated users to the landing page.
 *
 * Used on issuer-only pages (dashboard, bond creation, bond management).
 * The middleware waits for the auth state to resolve from "loading" before
 * making a redirect decision, to avoid flashing the landing page on page reload.
 */
export default defineNuxtRouteMiddleware(async () => {
  const { isAuthenticated, authState, checkSession } = useAuth();

  // If still loading, try to restore the session first
  if (authState.value.status === "loading") {
    await checkSession();
  }

  if (!isAuthenticated.value) {
    return navigateTo("/");
  }
});
