/**
 * Auth middleware — redirects unauthenticated users to the landing page.
 *
 * Used on issuer-only pages (dashboard, bond creation, bond management).
 * The middleware waits for the auth state to resolve from "loading" before
 * making a redirect decision, to avoid flashing the landing page on page reload.
 *
 * This is a safety net for direct URL access. Normal in-app navigation
 * should be guarded via `useAuthGuard.guardedNavigateTo()` which opens
 * the login modal instead of silently redirecting.
 */
export default defineNuxtRouteMiddleware(async () => {
  const { isAuthenticated, authState, checkSession } = useAuth();
  const toast = useToast();

  // If still loading, try to restore the session first
  if (authState.value.status === "loading") {
    await checkSession();
  }

  if (!isAuthenticated.value) {
    toast.add({
      title: "Authentication required",
      description: "Please sign in to access this page.",
      icon: "i-lucide-lock",
      color: "warning",
    });
    return navigateTo("/");
  }
});
