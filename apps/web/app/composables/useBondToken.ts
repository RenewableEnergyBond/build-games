/**
 * useBondToken — Composable for BondToken whitelist, minting, and supply reads.
 *
 * Provides:
 *   - `whitelistAddress()` — add address to whitelist (owner only)
 *   - `removeFromWhitelist()` — remove address from whitelist (owner only)
 *   - `mintTokens()` — mint tokens to whitelisted address (owner only)
 *   - `fetchInvestors()` — build investor list from on-chain events
 *   - `fetchSupplyInfo()` — read totalSupply, maxSupply
 *   - Reactive state: `transactionStatus`, `transactionError`
 *
 * @see E05 for whitelist & distribution acceptance criteria
 */
import {
  BOND_TOKEN_ABI,
  CHAIN_ID,
  DEPLOYMENT_BLOCK,
  type InvestorInfo,
  type TransactionStatus,
} from "@rebond/shared";
import { getAddress, parseAbi } from "viem";

/** Supply info read from on-chain. */
export interface SupplyInfo {
  readonly totalSupply: bigint;
  readonly maxSupply: bigint;
  readonly remainingSupply: bigint;
  readonly holderCount: number;
}

export function useBondToken() {
  const { getPublicClient, getWalletClient, chain } = useViemClients();

  const bondTokenAbi = parseAbi(BOND_TOKEN_ABI);

  /** Reactive transaction status for whitelist/mint UI. */
  const transactionStatus = ref<TransactionStatus>("idle");

  /** Error message from the last write operation. */
  const transactionError = ref<string | null>(null);

  /** Transaction hash of the current/last operation. */
  const transactionHash = ref<`0x${string}` | null>(null);

  /**
   * Reset transaction state before a new write operation.
   */
  function resetTransactionState(): void {
    transactionStatus.value = "idle";
    transactionError.value = null;
    transactionHash.value = null;
  }

  // ── Write operations ──────────────────────────────────────────────────

  /**
   * Add an address to the bond token's whitelist.
   *
   * @param tokenAddress — the BondToken contract address
   * @param investorAddress — the address to whitelist
   * @returns true if transaction confirmed successfully
   */
  async function whitelistAddress(
    tokenAddress: `0x${string}`,
    investorAddress: `0x${string}`,
  ): Promise<boolean> {
    const walletClient = await getWalletClient();
    if (!walletClient) {
      transactionError.value = "No wallet connected. Please sign in first.";
      transactionStatus.value = "error";
      return false;
    }

    const publicClient = getPublicClient();
    resetTransactionState();
    transactionStatus.value = "pending";

    try {
      const account = walletClient.account;
      if (!account) {
        transactionError.value = "Wallet account not available.";
        transactionStatus.value = "error";
        return false;
      }

      const hash = await walletClient.writeContract({
        chain,
        account,
        address: tokenAddress,
        abi: bondTokenAbi,
        functionName: "whitelistAddress",
        args: [investorAddress],
      });

      transactionHash.value = hash;
      transactionStatus.value = "confirming";

      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === "reverted") {
        transactionError.value = "Transaction reverted on-chain.";
        transactionStatus.value = "error";
        return false;
      }

      transactionStatus.value = "confirmed";
      return true;
    } catch (error: unknown) {
      transactionStatus.value = "error";
      transactionError.value =
        error instanceof Error ? error.message : "Failed to whitelist address.";
      return false;
    }
  }

  /**
   * Remove an address from the bond token's whitelist.
   *
   * @param tokenAddress — the BondToken contract address
   * @param investorAddress — the address to remove
   * @returns true if transaction confirmed successfully
   */
  async function removeFromWhitelist(
    tokenAddress: `0x${string}`,
    investorAddress: `0x${string}`,
  ): Promise<boolean> {
    const walletClient = await getWalletClient();
    if (!walletClient) {
      transactionError.value = "No wallet connected. Please sign in first.";
      transactionStatus.value = "error";
      return false;
    }

    const publicClient = getPublicClient();
    resetTransactionState();
    transactionStatus.value = "pending";

    try {
      const account = walletClient.account;
      if (!account) {
        transactionError.value = "Wallet account not available.";
        transactionStatus.value = "error";
        return false;
      }

      const hash = await walletClient.writeContract({
        chain,
        account,
        address: tokenAddress,
        abi: bondTokenAbi,
        functionName: "removeFromWhitelist",
        args: [investorAddress],
      });

      transactionHash.value = hash;
      transactionStatus.value = "confirming";

      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === "reverted") {
        transactionError.value = "Transaction reverted on-chain.";
        transactionStatus.value = "error";
        return false;
      }

      transactionStatus.value = "confirmed";
      return true;
    } catch (error: unknown) {
      transactionStatus.value = "error";
      transactionError.value =
        error instanceof Error ? error.message : "Failed to remove from whitelist.";
      return false;
    }
  }

  /**
   * Mint tokens to a whitelisted investor address.
   *
   * @param tokenAddress — the BondToken contract address
   * @param to — the recipient address (must be whitelisted)
   * @param amount — raw token amount (18 decimals)
   * @returns true if transaction confirmed successfully
   */
  async function mintTokens(
    tokenAddress: `0x${string}`,
    to: `0x${string}`,
    amount: bigint,
  ): Promise<boolean> {
    const walletClient = await getWalletClient();
    if (!walletClient) {
      transactionError.value = "No wallet connected. Please sign in first.";
      transactionStatus.value = "error";
      return false;
    }

    const publicClient = getPublicClient();
    resetTransactionState();
    transactionStatus.value = "pending";

    try {
      const account = walletClient.account;
      if (!account) {
        transactionError.value = "Wallet account not available.";
        transactionStatus.value = "error";
        return false;
      }

      const hash = await walletClient.writeContract({
        chain,
        account,
        address: tokenAddress,
        abi: bondTokenAbi,
        functionName: "mint",
        args: [to, amount],
      });

      transactionHash.value = hash;
      transactionStatus.value = "confirming";

      const receipt = await publicClient.waitForTransactionReceipt({ hash });

      if (receipt.status === "reverted") {
        transactionError.value = "Transaction reverted on-chain.";
        transactionStatus.value = "error";
        return false;
      }

      transactionStatus.value = "confirmed";
      return true;
    } catch (error: unknown) {
      transactionStatus.value = "error";
      transactionError.value = error instanceof Error ? error.message : "Failed to mint tokens.";
      return false;
    }
  }

  // ── Read operations ───────────────────────────────────────────────────

  /** Maximum block range per `eth_getLogs` request on Avalanche public RPCs. */
  const LOG_BLOCK_RANGE = 2048n;

  /**
   * Block from which to start scanning for events.
   *
   * Uses the platform deployment block so we never query blocks that
   * predate the BondFactory. Falls back to 0 if not set.
   */
  const startBlock = DEPLOYMENT_BLOCK[chain.id === CHAIN_ID.MAINNET ? "mainnet" : "fuji"];

  /**
   * Fetch logs in paginated chunks to stay within the RPC block-range limit.
   *
   * Avalanche public RPCs reject `eth_getLogs` requests spanning more than
   * 2 048 blocks. This helper walks forward from `startBlock` in
   * `LOG_BLOCK_RANGE`-sized windows and concatenates the results.
   */
  async function getPaginatedLogs<T>(
    publicClient: ReturnType<typeof getPublicClient>,
    params: {
      address: `0x${string}`;
      event: {
        type: "event";
        name: string;
        inputs: ReadonlyArray<{ type: string; name: string; indexed: boolean }>;
      };
    },
  ): Promise<T[]> {
    const latestBlock = await publicClient.getBlockNumber();
    const from = startBlock;

    // If the range fits in a single request, skip pagination entirely
    if (latestBlock - from <= LOG_BLOCK_RANGE) {
      return publicClient.getLogs({
        ...params,
        fromBlock: from,
        toBlock: "latest",
      }) as Promise<T[]>;
    }

    // Otherwise walk forward in chunks
    const allLogs: T[] = [];
    let currentFrom = from;

    while (currentFrom <= latestBlock) {
      const currentTo =
        currentFrom + LOG_BLOCK_RANGE - 1n > latestBlock
          ? latestBlock
          : currentFrom + LOG_BLOCK_RANGE - 1n;

      const logs = await publicClient.getLogs({
        ...params,
        fromBlock: currentFrom,
        toBlock: currentTo,
      });

      allLogs.push(...(logs as T[]));
      currentFrom = currentTo + 1n;
    }

    return allLogs;
  }

  /**
   * Fetch the current investor list by replaying on-chain whitelist events.
   *
   * Strategy:
   *   1. Fetch all AddressWhitelisted and AddressRemovedFromWhitelist events
   *   2. Cross-reference to determine currently whitelisted addresses
   *   3. Batch-read balanceOf for each known address via multicall
   *
   * @param tokenAddress — the BondToken contract address
   * @param labelGetter — optional function to resolve local labels
   * @returns array of InvestorInfo
   */
  async function fetchInvestors(
    tokenAddress: `0x${string}`,
    labelGetter?: (address: `0x${string}`) => string | undefined,
  ): Promise<InvestorInfo[]> {
    const publicClient = getPublicClient();

    const whitelistEvent = {
      type: "event" as const,
      name: "AddressWhitelisted",
      inputs: [{ type: "address", name: "account", indexed: true }] as const,
    };

    const removeEvent = {
      type: "event" as const,
      name: "AddressRemovedFromWhitelist",
      inputs: [{ type: "address", name: "account", indexed: true }] as const,
    };

    // Fetch whitelist events with pagination to stay within RPC block-range limit
    type WhitelistLog = { args: { account: `0x${string}` } };
    const [whitelistLogs, removeLogs] = await Promise.all([
      getPaginatedLogs<WhitelistLog>(publicClient, {
        address: tokenAddress,
        event: whitelistEvent,
      }),
      getPaginatedLogs<WhitelistLog>(publicClient, { address: tokenAddress, event: removeEvent }),
    ]);

    // Build a set of all addresses that have ever been whitelisted
    const allAddresses = new Set<`0x${string}`>();
    // Track which are currently whitelisted
    const whitelistedSet = new Set<string>();

    for (const log of whitelistLogs) {
      const account = log.args.account as `0x${string}`;
      const checksummed = getAddress(account) as `0x${string}`;
      allAddresses.add(checksummed);
      whitelistedSet.add(checksummed.toLowerCase());
    }

    for (const log of removeLogs) {
      const account = log.args.account as `0x${string}`;
      const checksummed = getAddress(account) as `0x${string}`;
      allAddresses.add(checksummed);
      whitelistedSet.delete(checksummed.toLowerCase());
    }

    const addressList = Array.from(allAddresses);

    if (addressList.length === 0) {
      return [];
    }

    // Batch-read balances and whitelist status via multicall
    const multicallContracts = addressList.flatMap((address) => [
      {
        address: tokenAddress,
        abi: bondTokenAbi,
        functionName: "balanceOf" as const,
        args: [address] as const,
      },
      {
        address: tokenAddress,
        abi: bondTokenAbi,
        functionName: "isWhitelisted" as const,
        args: [address] as const,
      },
    ]);

    const results = await publicClient.multicall({
      contracts: multicallContracts,
    });

    const investors: InvestorInfo[] = addressList.map((address, index) => {
      const balanceResult = results[index * 2];
      const whitelistResult = results[index * 2 + 1];

      return {
        address,
        label: labelGetter?.(address),
        isWhitelisted: (whitelistResult?.result as boolean) ?? false,
        balance: (balanceResult?.result as bigint) ?? 0n,
      };
    });

    // Sort: whitelisted first, then by address
    return investors.sort((a, b) => {
      if (a.isWhitelisted !== b.isWhitelisted) return a.isWhitelisted ? -1 : 1;
      return a.address.localeCompare(b.address);
    });
  }

  /**
   * Fetch supply info for a bond token.
   *
   * @param tokenAddress — the BondToken contract address
   * @param investors — optional pre-fetched investor list to count holders
   * @returns SupplyInfo with totalSupply, maxSupply, remaining, and holder count
   */
  async function fetchSupplyInfo(
    tokenAddress: `0x${string}`,
    investors?: InvestorInfo[],
  ): Promise<SupplyInfo> {
    const publicClient = getPublicClient();

    const [totalSupplyResult, maxSupplyResult] = await publicClient.multicall({
      contracts: [
        { address: tokenAddress, abi: bondTokenAbi, functionName: "totalSupply" },
        { address: tokenAddress, abi: bondTokenAbi, functionName: "maxSupply" },
      ],
    });

    const totalSupply = (totalSupplyResult.result as bigint) ?? 0n;
    const maxSupply = (maxSupplyResult.result as bigint) ?? 0n;
    const remainingSupply = maxSupply > totalSupply ? maxSupply - totalSupply : 0n;

    // Count unique holders (addresses with balance > 0)
    const holderCount = investors
      ? investors.filter((investor) => investor.balance > 0n).length
      : 0;

    return {
      totalSupply,
      maxSupply,
      remainingSupply,
      holderCount,
    };
  }

  /**
   * Validate an Ethereum address string (EIP-55 checksum).
   * Returns the checksummed address or null if invalid.
   */
  function validateAddress(input: string): `0x${string}` | null {
    try {
      return getAddress(input.trim()) as `0x${string}`;
    } catch {
      return null;
    }
  }

  return {
    // Write operations
    whitelistAddress,
    removeFromWhitelist,
    mintTokens,

    // Read operations
    fetchInvestors,
    fetchSupplyInfo,
    validateAddress,

    // Reactive state
    transactionStatus: readonly(transactionStatus),
    transactionError: readonly(transactionError),
    transactionHash: readonly(transactionHash),
    resetTransactionState,
  };
}
