/**
 * useAuthGuard.spec.ts — Unit tests for the auth guard composable.
 *
 * Tests that guardedNavigateTo either navigates directly (when authenticated)
 * or opens the login modal with a pending redirect (when unauthenticated).
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { computed, ref } from "vue";

// ── Stub Nuxt auto-imports ────────────────────────────────────────────

vi.stubGlobal("ref", ref);
vi.stubGlobal("readonly", (value: unknown) => value);
vi.stubGlobal("computed", computed);
// ── Mock useState (Nuxt auto-import) — keyed singleton like real Nuxt ──

const stateStore = new Map<string, ReturnType<typeof ref>>();
vi.stubGlobal("useState", (key: string, init: () => unknown) => {
  if (!stateStore.has(key)) {
    stateStore.set(key, ref(init()));
  }
  return stateStore.get(key)!;
});

const mockNavigateTo = vi.fn();
vi.stubGlobal("navigateTo", mockNavigateTo);

// ── Mock useAuth ──────────────────────────────────────────────────────

const isAuthenticatedRef = ref(false);

vi.stubGlobal("useAuth", () => ({
  isAuthenticated: isAuthenticatedRef,
}));

// ── Import composables under test ─────────────────────────────────────

const { useLoginModal } = await import("./useLoginModal");
vi.stubGlobal("useLoginModal", useLoginModal);

const { useAuthGuard } = await import("./useAuthGuard");

describe("useAuthGuard", () => {
  let guard: ReturnType<typeof useAuthGuard>;
  let modal: ReturnType<typeof useLoginModal>;

  beforeEach(() => {
    vi.clearAllMocks();
    stateStore.clear();
    isAuthenticatedRef.value = false;
    guard = useAuthGuard();
    modal = useLoginModal();
  });

  describe("guardedNavigateTo", () => {
    it("navigates directly when authenticated", () => {
      isAuthenticatedRef.value = true;
      guard = useAuthGuard();

      guard.guardedNavigateTo("/bonds/create");

      expect(mockNavigateTo).toHaveBeenCalledWith("/bonds/create");
      expect(modal.isLoginModalOpen.value).toBe(false);
    });

    it("opens login modal when unauthenticated", () => {
      isAuthenticatedRef.value = false;
      guard = useAuthGuard();

      guard.guardedNavigateTo("/bonds/create");

      expect(mockNavigateTo).not.toHaveBeenCalled();
      expect(modal.isLoginModalOpen.value).toBe(true);
    });

    it("sets pending redirect when unauthenticated", () => {
      isAuthenticatedRef.value = false;
      guard = useAuthGuard();

      guard.guardedNavigateTo("/bonds/create");

      expect(modal.pendingRedirect.value).toBe("/bonds/create");
    });

    it("does not set pending redirect when authenticated", () => {
      isAuthenticatedRef.value = true;
      guard = useAuthGuard();

      guard.guardedNavigateTo("/bonds/create");

      expect(modal.pendingRedirect.value).toBeNull();
    });
  });
});

describe("useLoginModal", () => {
  let modal: ReturnType<typeof useLoginModal>;

  beforeEach(() => {
    stateStore.clear();
    modal = useLoginModal();
  });

  describe("openLoginModal", () => {
    it("opens the modal", () => {
      modal.openLoginModal();
      expect(modal.isLoginModalOpen.value).toBe(true);
    });

    it("sets pending redirect when provided", () => {
      modal.openLoginModal("/bonds/create");
      expect(modal.pendingRedirect.value).toBe("/bonds/create");
    });

    it("does not set pending redirect when not provided", () => {
      modal.openLoginModal();
      expect(modal.pendingRedirect.value).toBeNull();
    });
  });

  describe("closeLoginModal", () => {
    it("closes the modal and clears pending redirect", () => {
      modal.openLoginModal("/bonds/create");
      modal.closeLoginModal();
      expect(modal.isLoginModalOpen.value).toBe(false);
      expect(modal.pendingRedirect.value).toBeNull();
    });
  });

  describe("consumePendingRedirect", () => {
    it("returns the pending route and clears it", () => {
      modal.openLoginModal("/bonds/create");
      const route = modal.consumePendingRedirect();
      expect(route).toBe("/bonds/create");
      expect(modal.pendingRedirect.value).toBeNull();
    });

    it("returns null when no redirect is pending", () => {
      const route = modal.consumePendingRedirect();
      expect(route).toBeNull();
    });
  });
});
