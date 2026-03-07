/**
 * useLifecycleEvents — Composable for recording and reading lifecycle events.
 *
 * Provides:
 *   - `recordEvent()` — write a lifecycle event to LifecycleEventLog (owner only)
 *   - `fetchEvents()` — read all events for a bond token via multicall
 *   - Reactive state: `transactionStatus`, `transactionError`, `transactionHash`
 *
 * @see E07 for lifecycle events acceptance criteria
 */
import {
  LIFECYCLE_EVENT_LABELS,
  LIFECYCLE_EVENT_LOG_ABI,
  type LifecycleEvent,
  type TransactionStatus,
} from "@rebond/shared";
import { parseAbi } from "viem";

/** Zero bytes32 value used when no document hash is provided. */
const ZERO_BYTES32 =
  "0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`;

export function useLifecycleEvents() {
  const { getPublicClient, getWalletClient, chain } = useViemClients();
  const { getContractAddress } = useSharedAddresses();

  const lifecycleEventLogAbi = parseAbi(LIFECYCLE_EVENT_LOG_ABI);

  /** Reactive transaction status for event recording UI. */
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
   * Record a lifecycle event on-chain.
   *
   * @param tokenAddress — the BondToken contract address
   * @param eventType — event type enum value (uint8)
   * @param docHash — optional document hash (bytes32, pass empty string for none)
   * @param details — free-text event description
   * @returns true if transaction confirmed successfully
   */
  async function recordEvent(
    tokenAddress: `0x${string}`,
    eventType: number,
    docHash: string,
    details: string,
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

      const lifecycleAddress = getContractAddress("LifecycleEventLog");
      if (!lifecycleAddress) {
        transactionError.value = "LifecycleEventLog contract not deployed on this network.";
        transactionStatus.value = "error";
        return false;
      }

      const resolvedDocHash: `0x${string}` =
        docHash.length > 0 && docHash !== "0x" ? (docHash as `0x${string}`) : ZERO_BYTES32;

      const hash = await walletClient.writeContract({
        chain,
        account,
        address: lifecycleAddress as `0x${string}`,
        abi: lifecycleEventLogAbi,
        functionName: "recordEvent",
        args: [tokenAddress, eventType, resolvedDocHash, details],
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
        error instanceof Error ? error.message : "Failed to record lifecycle event.";
      return false;
    }
  }

  // ── Read operations ───────────────────────────────────────────────────

  /**
   * Fetch all lifecycle events for a bond token via multicall.
   *
   * Strategy:
   * 1. Read `getEventCount(tokenAddress)` to get total count
   * 2. Batch `getEvent(tokenAddress, 0..count-1)` via `publicClient.multicall()`
   * 3. Map results into `LifecycleEvent[]` with human-readable labels
   *
   * @param tokenAddress — the bond token contract address
   * @returns array of LifecycleEvent entries sorted by timestamp (newest first)
   */
  async function fetchEvents(tokenAddress: `0x${string}`): Promise<LifecycleEvent[]> {
    const publicClient = getPublicClient();
    const lifecycleAddress = getContractAddress("LifecycleEventLog");

    if (!lifecycleAddress) {
      return [];
    }

    const contractAddress = lifecycleAddress as `0x${string}`;

    // Step 1: Get event count
    const count = (await publicClient.readContract({
      address: contractAddress,
      abi: lifecycleEventLogAbi,
      functionName: "getEventCount",
      args: [tokenAddress],
    })) as bigint;

    if (count === 0n) {
      return [];
    }

    // Step 2: Build multicall contracts array for all events
    const eventCount = Number(count);
    const calls = Array.from({ length: eventCount }, (_, index) => ({
      address: contractAddress,
      abi: lifecycleEventLogAbi,
      functionName: "getEvent" as const,
      args: [tokenAddress, BigInt(index)],
    }));

    // Step 3: Execute multicall
    const results = await publicClient.multicall({
      contracts: calls,
    });

    // Step 4: Map results to LifecycleEvent[]
    const events: LifecycleEvent[] = [];

    for (let index = 0; index < results.length; index++) {
      const result = results[index] as {
        status: "success" | "failure";
        result?: readonly [number, `0x${string}`, string, `0x${string}`, bigint];
      };

      if (result.status === "success" && result.result) {
        const [eventType, docHash, details, actor, timestamp] = result.result;
        events.push({
          index,
          eventType: Number(eventType),
          eventLabel: LIFECYCLE_EVENT_LABELS[Number(eventType)] ?? `Event #${eventType}`,
          docHash,
          details,
          actor,
          timestamp,
        });
      }
    }

    // Sort by timestamp descending (newest first)
    events.sort((a, b) => {
      if (b.timestamp > a.timestamp) return 1;
      if (b.timestamp < a.timestamp) return -1;
      return 0;
    });

    return events;
  }

  return {
    /** Record a lifecycle event on-chain (owner only). */
    recordEvent,
    /** Fetch all lifecycle events for a bond token. */
    fetchEvents,
    /** Current transaction status. */
    transactionStatus: readonly(transactionStatus),
    /** Error message from the last operation. */
    transactionError: readonly(transactionError),
    /** Transaction hash of the current/last operation. */
    transactionHash: readonly(transactionHash),
    /** Reset transaction state to idle. */
    resetTransactionState,
  };
}
