/**
 * useAuth — Main authentication composable for Rebond (E03-01).
 *
 * Wraps the Privy headless JS SDK into a reactive Vue composable.
 * All application code should interact with auth exclusively through this
 * composable — never through `$privy` directly.
 *
 * Exposed API:
 *   - State:     `authState`, `user`, `isAuthenticated`, `walletAddress`
 *   - Email OTP: `sendEmailCode()`, `loginWithEmailCode()`
 *   - Wallet:    `loginWithWallet()` (SIWE flow with external wallet)
 *   - Session:   `logout()`
 *   - Provider:  `getProvider()` (EIP-1193 for viem/wagmi)
 *
 * @see ADR-003 for Privy vs Dynamic.xyz rationale
 * @see plugins/privy.client.ts for SDK initialization
 */
import type Privy from "@privy-io/js-sdk-core";
import { getUserEmbeddedEthereumWallet } from "@privy-io/js-sdk-core";
import { CHAIN_CONFIG } from "@rebond/shared";
import { getAddress } from "viem";
import type { AuthState, AuthUser, EmailLoginStep } from "~/types/auth";

/**
 * Inferred Privy User type from the SDK's UserApi.get() return.
 * We avoid importing @privy-io/api-types directly to prevent version
 * mismatches between the SDK's transitive dep and a direct install.
 */
type PrivyUser = Awaited<ReturnType<Privy["user"]["get"]>>["user"];

/**
 * Extract a usable wallet address from a Privy User object.
 * Priority: embedded Ethereum wallet > first linked wallet account.
 */
function extractWalletAddress(privyUser: PrivyUser): string | undefined {
  const embedded = getUserEmbeddedEthereumWallet(privyUser);
  if (embedded?.address) return embedded.address;

  const walletAccount = privyUser.linked_accounts?.find(
    (account: { type: string }) => account.type === "wallet" && "address" in account,
  );
  if (walletAccount && "address" in walletAccount) {
    return (walletAccount as { address: string }).address;
  }
  return undefined;
}

/**
 * Determine the auth method from a Privy User object.
 */
function extractAuthMethod(privyUser: PrivyUser): "email" | "wallet" {
  const hasEmail = privyUser.linked_accounts?.some(
    (account: { type: string }) => account.type === "email",
  );
  return hasEmail ? "email" : "wallet";
}

/**
 * Map a Privy User to our application-level AuthUser.
 */
function toAuthUser(privyUser: PrivyUser): AuthUser {
  const emailAccount = privyUser.linked_accounts?.find(
    (account: { type: string }) => account.type === "email",
  );
  return {
    id: privyUser.id,
    email:
      emailAccount && "address" in emailAccount
        ? (emailAccount as { address: string }).address
        : undefined,
    walletAddress: extractWalletAddress(privyUser),
    authMethod: extractAuthMethod(privyUser),
  };
}

export function useAuth() {
  const nuxtApp = useNuxtApp();

  /**
   * Access the Privy SDK instance from the plugin.
   * May be null if NUXT_PUBLIC_PRIVY_APP_ID is not configured.
   */
  const privy = computed<Privy | null>(() => {
    return (nuxtApp.$privy as Privy | null) ?? null;
  });

  /** Callbacks triggered after successful authentication. */
  const onAuthSuccessCallbacks: Array<() => void | Promise<void>> = [];
  const onLogoutCallbacks: Array<() => void | Promise<void>> = [];

  /** Reactive authentication state — drives all UI rendering. */
  const authState = useState<AuthState>("auth-state", () => ({
    status: "loading",
  }));

  /** Email OTP flow step — used by the login form to show appropriate UI. */
  const emailLoginStep = useState<EmailLoginStep>("email-login-step", () => "idle");

  /** Error message from the last auth operation. */
  const authError = useState<string | null>("auth-error", () => null);

  /** The email address currently going through OTP verification. */
  const pendingEmail = useState<string | null>("pending-email", () => null);

  // ── Derived state ────────────────────────────────────────────────────

  const isAuthenticated = computed(() => authState.value.status === "authenticated");

  const user = computed<AuthUser | null>(() =>
    authState.value.status === "authenticated" ? authState.value.user : null,
  );

  const walletAddress = computed(() => user.value?.walletAddress ?? null);

  const isLoading = computed(() => authState.value.status === "loading");

  // ── Session restoration ──────────────────────────────────────────────

  /**
   * Check if a session already exists (page reload, returning user).
   * Called once on app mount — see app.vue or a top-level component.
   */
  async function checkSession(): Promise<void> {
    const sdk = privy.value;
    if (!sdk) {
      authState.value = { status: "unauthenticated" };
      return;
    }

    try {
      const accessToken = await sdk.getAccessToken();
      if (accessToken) {
        const { user: privyUser } = await sdk.user.get();
        authState.value = {
          status: "authenticated",
          user: toAuthUser(privyUser),
        };
        // Trigger role fetch and other post-auth hooks
        for (const callback of onAuthSuccessCallbacks) {
          await callback();
        }
      } else {
        authState.value = { status: "unauthenticated" };
      }
    } catch {
      authState.value = { status: "unauthenticated" };
    }
  }

  // ── Email OTP login ──────────────────────────────────────────────────

  /**
   * Step 1: Send a one-time code to the given email address.
   */
  async function sendEmailCode(email: string): Promise<boolean> {
    const sdk = privy.value;
    if (!sdk) {
      authError.value = "Authentication service is not configured.";
      return false;
    }

    authError.value = null;
    emailLoginStep.value = "sending-code";
    pendingEmail.value = email;

    try {
      const { success } = await sdk.auth.email.sendCode(email);
      if (success) {
        emailLoginStep.value = "awaiting-code";
      } else {
        emailLoginStep.value = "error";
        authError.value = "Failed to send verification code.";
      }
      return success;
    } catch (error) {
      emailLoginStep.value = "error";
      authError.value =
        error instanceof Error ? error.message : "Failed to send verification code.";
      return false;
    }
  }

  /**
   * Step 2: Verify the OTP code and complete login.
   * Automatically creates an embedded wallet for email-only users.
   */
  async function loginWithEmailCode(code: string): Promise<boolean> {
    const sdk = privy.value;
    const email = pendingEmail.value;

    if (!sdk || !email) {
      authError.value = "No pending email verification.";
      return false;
    }

    authError.value = null;
    emailLoginStep.value = "verifying";

    try {
      const result = await sdk.auth.email.loginWithCode(email, code, "login-or-sign-up", {
        embedded: {
          ethereum: { createOnLogin: "users-without-wallets" },
        },
      });

      authState.value = {
        status: "authenticated",
        user: toAuthUser(result.user),
      };
      emailLoginStep.value = "done";
      pendingEmail.value = null;
      // Trigger role fetch and other post-auth hooks
      for (const callback of onAuthSuccessCallbacks) {
        await callback();
      }
      return true;
    } catch (error) {
      emailLoginStep.value = "error";
      authError.value = error instanceof Error ? error.message : "Invalid verification code.";
      return false;
    }
  }

  // ── External wallet login (SIWE) ────────────────────────────────────

  /**
   * Sign in with an external wallet (MetaMask, Rabby, etc.) using SIWE.
   *
   * Requires an EIP-1193 provider (e.g. from `window.ethereum` or wagmi).
   * The flow:
   *   1. Get the wallet address from the provider
   *   2. Generate a SIWE message via Privy
   *   3. Sign the message with the wallet
   *   4. Authenticate with Privy using the signature
   */
  async function loginWithWallet(externalProvider: {
    request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
  }): Promise<boolean> {
    const sdk = privy.value;
    if (!sdk) {
      authError.value = "Authentication service is not configured.";
      return false;
    }

    authError.value = null;
    authState.value = { status: "loading" };

    try {
      // Step 1: Request accounts from the external wallet
      const accounts = (await externalProvider.request({
        method: "eth_requestAccounts",
      })) as string[];
      const rawAddress = accounts[0];
      if (!rawAddress) {
        throw new Error("No account found in wallet.");
      }
      // EIP-55 checksum — SIWE spec requires mixed-case checksummed address
      const address = getAddress(rawAddress);

      // Step 2: Switch to the correct chain (Avalanche Fuji / Mainnet)
      const config = useRuntimeConfig();
      const expectedChainId = Number(config.public.chainId);
      const expectedChainIdHex = `0x${expectedChainId.toString(16)}`;

      const currentChainIdHex = (await externalProvider.request({
        method: "eth_chainId",
      })) as string;

      if (Number.parseInt(currentChainIdHex, 16) !== expectedChainId) {
        const networkName = expectedChainId === 43_114 ? "mainnet" : "fuji";
        const chainInfo = CHAIN_CONFIG[networkName];

        try {
          // Try switching to the chain
          await externalProvider.request({
            method: "wallet_switchEthereumChain",
            params: [{ chainId: expectedChainIdHex }],
          });
        } catch (switchError: unknown) {
          // Chain not added yet — add it
          const errorCode = (switchError as { code?: number })?.code;
          if (errorCode === 4902) {
            await externalProvider.request({
              method: "wallet_addEthereumChain",
              params: [
                {
                  chainId: expectedChainIdHex,
                  chainName: chainInfo.name,
                  nativeCurrency: { name: "AVAX", symbol: "AVAX", decimals: 18 },
                  rpcUrls: [chainInfo.rpcUrl],
                  blockExplorerUrls: [chainInfo.blockExplorerUrl],
                },
              ],
            });
          } else {
            throw switchError;
          }
        }
      }

      // Step 3: Generate SIWE message with the correct chain
      const { message } = await sdk.auth.siwe.init(
        {
          address,
          chainId: `eip155:${expectedChainId}`,
        },
        window.location.hostname,
        window.location.origin,
      );

      // Step 4: Sign the message
      const signature = (await externalProvider.request({
        method: "personal_sign",
        params: [message, address],
      })) as string;

      // Step 5: Authenticate
      const result = await sdk.auth.siwe.loginWithSiwe(signature);

      authState.value = {
        status: "authenticated",
        user: toAuthUser(result.user),
      };
      // Trigger role fetch and other post-auth hooks
      for (const callback of onAuthSuccessCallbacks) {
        await callback();
      }
      return true;
    } catch (error) {
      authState.value = { status: "unauthenticated" };
      authError.value = error instanceof Error ? error.message : "Wallet login failed.";
      return false;
    }
  }

  // ── Logout ───────────────────────────────────────────────────────────

  /**
   * Clear the session and wallet connection.
   * Acceptance criteria: "Logout clears session and wallet connection."
   */
  async function logout(): Promise<void> {
    const sdk = privy.value;
    if (!sdk) return;

    try {
      await sdk.auth.logout();
    } catch {
      // Silently handle logout errors — session may already be expired
    } finally {
      authState.value = { status: "unauthenticated" };
      emailLoginStep.value = "idle";
      pendingEmail.value = null;
      authError.value = null;
      // Trigger role cleanup and other post-logout hooks
      for (const callback of onLogoutCallbacks) {
        await callback();
      }
    }
  }

  // ── EIP-1193 Provider ────────────────────────────────────────────────

  /**
   * Get an EIP-1193 provider for the authenticated user's wallet.
   *
   * For embedded wallets (email users), returns the Privy iframe provider.
   * For external wallets, the caller should use the wallet's own provider.
   *
   * Used by E03-03 (Role admin UI) to sign on-chain transactions via viem:
   *   `createWalletClient({ transport: custom(await getProvider()) })`
   */
  async function getEmbeddedProvider(): Promise<unknown | null> {
    const sdk = privy.value;
    if (!sdk || authState.value.status !== "authenticated") return null;

    try {
      const { user: privyUser } = await sdk.user.get();
      const embeddedWallet = getUserEmbeddedEthereumWallet(privyUser);

      if (!embeddedWallet) return null;

      const provider = await sdk.embeddedWallet.getProvider(embeddedWallet);
      return provider;
    } catch {
      return null;
    }
  }

  return {
    // State
    authState: readonly(authState),
    isAuthenticated,
    isLoading,
    user,
    walletAddress,
    authError: readonly(authError),

    // Email OTP flow
    emailLoginStep: readonly(emailLoginStep),
    sendEmailCode,
    loginWithEmailCode,

    // Wallet login
    loginWithWallet,

    // Session
    checkSession,
    logout,

    // Provider
    getEmbeddedProvider,

    // Lifecycle hooks
    onAuthSuccess: (callback: () => void | Promise<void>) => {
      onAuthSuccessCallbacks.push(callback);
    },
    onLogout: (callback: () => void | Promise<void>) => {
      onLogoutCallbacks.push(callback);
    },
  };
}
