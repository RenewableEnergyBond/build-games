/**
 * useRoleManager — On-chain role management composable (E03-05).
 *
 * Wraps viem contract calls to the RoleManager.sol AccessControl contract.
 * Provides reactive transaction state for the UI (pending → confirming → confirmed).
 *
 * Exposed API:
 *   - Read:    `checkHasRole(role, account)`, `checkRoleAdmin(role)`
 *   - Write:   `grantRole(role, account)`, `revokeRole(role, account)`
 *   - State:   `isPending`, `isConfirming`, `isConfirmed`, `txHash`, `txError`
 *   - Config:  `contractAddress`, `isContractConfigured`
 *
 * Usage:
 *   ```ts
 *   const { grantRole, isPending, txHash, txError } = useRoleManager();
 *   await grantRole(ROLES.ISSUER, "0x...");
 *   ```
 *
 * @see packages/contracts/src/RoleManager.sol
 * @see ADR-003 for role mirroring (on-chain → Supabase)
 */
import { CHAIN_ID, ROLE_MANAGER_ABI, getContractAddress } from "@rebond/shared";
import type { NetworkName } from "@rebond/shared";
import { parseAbi } from "viem";
import type { Address, Chain, Hash, Hex } from "viem";

/** Parsed ABI — done once at module level, reused by all instances. */
const abi = parseAbi(ROLE_MANAGER_ABI);

export function useRoleManager() {
  const config = useRuntimeConfig();
  const { getPublicClient, getWalletClient, chain } = useViemClients();

  const chainId = Number(config.public.chainId);
  const network: NetworkName = chainId === CHAIN_ID.MAINNET ? "mainnet" : "fuji";

  // ── Contract address ──────────────────────────────────────────────────

  const contractAddress = computed<Address | null>(() => {
    const addr = getContractAddress(network, "RoleManager");
    return addr ? (addr as Address) : null;
  });

  /** Whether the contract address is configured for the active network. */
  const isContractConfigured = computed(() => contractAddress.value !== null);

  // ── Transaction state ─────────────────────────────────────────────────

  /** Wallet is signing the transaction. */
  const isPending = useState<boolean>("role-tx-pending", () => false);

  /** Transaction submitted, waiting for block confirmation. */
  const isConfirming = useState<boolean>("role-tx-confirming", () => false);

  /** Transaction confirmed on-chain. */
  const isConfirmed = useState<boolean>("role-tx-confirmed", () => false);

  /** Hash of the last submitted transaction. */
  const txHash = useState<Hash | null>("role-tx-hash", () => null);

  /** Error message from the last transaction attempt. */
  const txError = useState<string | null>("role-tx-error", () => null);

  /** Reset all transaction state (call before a new operation). */
  function resetTxState(): void {
    isPending.value = false;
    isConfirming.value = false;
    isConfirmed.value = false;
    txHash.value = null;
    txError.value = null;
  }

  // ── Write operations ──────────────────────────────────────────────────

  /**
   * Grant a role to an address via on-chain transaction.
   *
   * Requires the caller to be the admin of the target role
   * (DEFAULT_ADMIN_ROLE for all standard roles).
   */
  async function grantRole(role: Hex, account: Address): Promise<Hash | null> {
    return executeRoleTx("grantRole", [role, account]);
  }

  /**
   * Revoke a role from an address via on-chain transaction.
   *
   * Requires the caller to be the admin of the target role.
   */
  async function revokeRole(role: Hex, account: Address): Promise<Hash | null> {
    return executeRoleTx("revokeRole", [role, account]);
  }

  /**
   * Internal helper — executes a grantRole or revokeRole transaction
   * and manages the reactive state lifecycle.
   */
  async function executeRoleTx(
    functionName: "grantRole" | "revokeRole",
    args: readonly [Hex, Address],
  ): Promise<Hash | null> {
    const address = contractAddress.value;
    if (!address) {
      txError.value =
        "RoleManager contract is not deployed on this network. " +
        "Check DEPLOYED_ADDRESSES in @rebond/shared.";
      return null;
    }

    resetTxState();
    isPending.value = true;

    try {
      const walletClient = await getWalletClient();
      if (!walletClient) {
        throw new Error("No wallet available. Please connect a wallet first.");
      }

      const account = walletClient.account;
      if (!account) {
        throw new Error("Wallet has no account. Please reconnect.");
      }

      // Submit the transaction
      const hash = await walletClient.writeContract({
        chain: chain as Chain,
        account,
        address,
        abi,
        functionName,
        args,
      });

      txHash.value = hash;
      isPending.value = false;
      isConfirming.value = true;

      // Wait for on-chain confirmation (1 block)
      const publicClient = getPublicClient();
      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      isConfirming.value = false;
      isConfirmed.value = receipt.status === "success";

      if (receipt.status !== "success") {
        txError.value = "Transaction reverted on-chain.";
        return null;
      }

      return hash;
    } catch (error) {
      isPending.value = false;
      isConfirming.value = false;
      txError.value = extractErrorMessage(error);
      return null;
    }
  }

  // ── Read operations ───────────────────────────────────────────────────

  /**
   * Check if an address has a specific role on-chain.
   *
   * This reads directly from the contract — no Supabase involved.
   * Useful for verifying state before/after a transaction.
   */
  async function checkHasRole(role: Hex, account: Address): Promise<boolean> {
    const address = contractAddress.value;
    if (!address) return false;

    try {
      const publicClient = getPublicClient();
      return await publicClient.readContract({
        address,
        abi,
        functionName: "hasRole",
        args: [role, account],
      });
    } catch {
      return false;
    }
  }

  /**
   * Get the admin role for a given role.
   *
   * The admin of a role can grant and revoke that role.
   * For standard roles, the admin is DEFAULT_ADMIN_ROLE.
   */
  async function checkRoleAdmin(role: Hex): Promise<Hex | null> {
    const address = contractAddress.value;
    if (!address) return null;

    try {
      const publicClient = getPublicClient();
      return await publicClient.readContract({
        address,
        abi,
        functionName: "getRoleAdmin",
        args: [role],
      });
    } catch {
      return null;
    }
  }

  return {
    // Contract info
    contractAddress,
    isContractConfigured,

    // Transaction state
    isPending: readonly(isPending),
    isConfirming: readonly(isConfirming),
    isConfirmed: readonly(isConfirmed),
    txHash: readonly(txHash),
    txError: readonly(txError),
    resetTxState,

    // Write operations
    grantRole,
    revokeRole,

    // Read operations
    checkHasRole,
    checkRoleAdmin,
  };
}

/**
 * Extract a user-friendly error message from a viem/wallet error.
 *
 * Common cases:
 *   - User rejected the transaction in their wallet
 *   - Contract reverted (missing role, etc.)
 *   - Network/RPC error
 */
function extractErrorMessage(error: unknown): string {
  if (error instanceof Error) {
    // User rejected in wallet
    if (error.message.includes("User rejected") || error.message.includes("user rejected")) {
      return "Transaction was rejected in your wallet.";
    }

    // AccessControl revert
    if (error.message.includes("AccessControlUnauthorizedAccount")) {
      return "You do not have permission to manage this role. Only the role admin can grant or revoke.";
    }

    return error.message;
  }
  return "Transaction failed unexpectedly.";
}
