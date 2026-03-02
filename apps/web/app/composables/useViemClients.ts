/**
 * useViemClients — Viem public & wallet client composable (E03-05).
 *
 * Provides lazy-initialised viem clients for interacting with Avalanche:
 *   - `getPublicClient()` — HTTP transport, read-only (contract reads, tx receipts)
 *   - `getWalletClient()` — User's wallet provider (embedded or injected)
 *
 * The public client is a module-level singleton (one per chain).
 * The wallet client is created on demand from the authenticated user's provider.
 *
 * @see ADR-001 for Avalanche C-Chain rationale
 * @see useAuth for provider access
 */
import { CHAIN_ID } from "@rebond/shared";
import { http, createPublicClient, createWalletClient, custom } from "viem";
import type { EIP1193Provider, PublicClient, WalletClient } from "viem";
import { avalanche, avalancheFuji } from "viem/chains";

/** Cached public client — one per app lifetime. */
let _publicClient: PublicClient | null = null;

export function useViemClients() {
  const config = useRuntimeConfig();
  const { getEmbeddedProvider, user } = useAuth();

  const chainId = Number(config.public.chainId);
  const chain = chainId === CHAIN_ID.MAINNET ? avalanche : avalancheFuji;

  /**
   * Get a viem PublicClient for read-only operations.
   * Uses the chain's default public RPC endpoint.
   */
  function getPublicClient(): PublicClient {
    if (!_publicClient) {
      _publicClient = createPublicClient({
        chain,
        transport: http(),
      });
    }
    return _publicClient;
  }

  /**
   * Get a viem WalletClient for the authenticated user.
   *
   * Resolution order:
   *   1. Privy embedded wallet (email users) — iframe provider
   *   2. Injected provider (MetaMask, Rabby, etc.) — window.ethereum
   *
   * Returns `null` if no wallet is available.
   */
  async function getWalletClient(): Promise<WalletClient | null> {
    const address = user.value?.walletAddress;
    if (!address) return null;

    // Try embedded wallet first (email users get an auto-created wallet)
    let provider: unknown = await getEmbeddedProvider();

    // Fallback to injected provider (external wallet users)
    if (!provider && typeof window !== "undefined") {
      provider = (window as { ethereum?: unknown }).ethereum;
    }

    if (!provider) return null;

    return createWalletClient({
      account: address as `0x${string}`,
      chain,
      transport: custom(provider as EIP1193Provider),
    });
  }

  return {
    /** The active chain definition (avalanche or avalancheFuji). */
    chain,
    /** Get a read-only public client (cached singleton). */
    getPublicClient,
    /** Get a wallet client for the current user (on demand). */
    getWalletClient,
  };
}
