/**
 * useLifecycleEvents.spec.ts — Unit tests for the LifecycleEvents composable (E07).
 *
 * Mocks viem clients to test event recording and fetching
 * without requiring an actual blockchain connection.
 */
import { beforeEach, describe, expect, it, vi } from "vitest";
import { readonly, ref } from "vue";

// ── Stub Nuxt auto-imports from Vue ───────────────────────────────────

vi.stubGlobal("ref", ref);
vi.stubGlobal("readonly", readonly);
vi.stubGlobal("computed", (fn: () => unknown) => ({ value: fn() }));

// ── Mock viem ────────────────────────────────────────────────────────────

const mockWriteContract = vi.fn();
const mockWaitForTransactionReceipt = vi.fn();
const mockReadContract = vi.fn();
const mockMulticall = vi.fn();

const mockWalletClient = {
  account: { address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}` },
  writeContract: mockWriteContract,
};

const mockPublicClient = {
  waitForTransactionReceipt: mockWaitForTransactionReceipt,
  readContract: mockReadContract,
  multicall: mockMulticall,
};

vi.stubGlobal("useViemClients", () => ({
  getPublicClient: () => mockPublicClient,
  getWalletClient: () => Promise.resolve(mockWalletClient),
  chain: { id: 43113, name: "Avalanche Fuji" },
}));

vi.stubGlobal("useSharedAddresses", () => ({
  network: "fuji",
  getContractAddress: (name: string) => {
    const addresses: Record<string, string> = {
      LifecycleEventLog: "0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032",
    };
    return addresses[name] ?? null;
  },
}));

// ── Mock useState (Nuxt auto-import) ──────────────────────────────────

vi.stubGlobal("useState", (_key: string, init: () => unknown) => ref(init()));

// ── Import composable under test ──────────────────────────────────────

const { useLifecycleEvents } = await import("./useLifecycleEvents");

const TOKEN_ADDRESS = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`;
const TX_HASH =
  "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef" as `0x${string}`;
const DOC_HASH =
  "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd" as `0x${string}`;
const ZERO_BYTES32 =
  "0x0000000000000000000000000000000000000000000000000000000000000000" as `0x${string}`;

describe("useLifecycleEvents", () => {
  let composable: ReturnType<typeof useLifecycleEvents>;

  beforeEach(() => {
    vi.clearAllMocks();
    composable = useLifecycleEvents();
  });

  // ── recordEvent ─────────────────────────────────────────────────────

  describe("recordEvent", () => {
    it("sends recordEvent transaction and returns true on success", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "success" });

      const result = await composable.recordEvent(
        TOKEN_ADDRESS,
        2, // COUPON_SCHEDULED
        DOC_HASH,
        "Q1 2026 coupon scheduled",
      );

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");
      expect(composable.transactionHash.value).toBe(TX_HASH);
      expect(mockWriteContract).toHaveBeenCalledOnce();
      expect(mockWriteContract).toHaveBeenCalledWith(
        expect.objectContaining({
          functionName: "recordEvent",
          args: [TOKEN_ADDRESS, 2, DOC_HASH, "Q1 2026 coupon scheduled"],
        }),
      );
    });

    it("passes zero bytes32 when no document hash is provided", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "success" });

      await composable.recordEvent(TOKEN_ADDRESS, 3, "", "Payment confirmed");

      expect(mockWriteContract).toHaveBeenCalledWith(
        expect.objectContaining({
          functionName: "recordEvent",
          args: [TOKEN_ADDRESS, 3, ZERO_BYTES32, "Payment confirmed"],
        }),
      );
    });

    it("returns false when transaction reverts", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted" });

      const result = await composable.recordEvent(TOKEN_ADDRESS, 2, "", "Should fail");

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("Transaction reverted on-chain.");
    });

    it("handles wallet errors gracefully", async () => {
      mockWriteContract.mockRejectedValue(new Error("User rejected"));

      const result = await composable.recordEvent(TOKEN_ADDRESS, 4, "", "Maturity reached");

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("User rejected");
    });

    it("returns false when no wallet is connected", async () => {
      vi.stubGlobal("useViemClients", () => ({
        getPublicClient: () => mockPublicClient,
        getWalletClient: () => Promise.resolve(null),
        chain: { id: 43113, name: "Avalanche Fuji" },
      }));

      // Re-import to get fresh instance with null wallet
      const { useLifecycleEvents: freshComposable } = await import("./useLifecycleEvents");
      const instance = freshComposable();

      const result = await instance.recordEvent(TOKEN_ADDRESS, 2, "", "test");

      expect(result).toBe(false);
      expect(instance.transactionStatus.value).toBe("error");
      expect(instance.transactionError.value).toBe("No wallet connected. Please sign in first.");

      // Restore original mock
      vi.stubGlobal("useViemClients", () => ({
        getPublicClient: () => mockPublicClient,
        getWalletClient: () => Promise.resolve(mockWalletClient),
        chain: { id: 43113, name: "Avalanche Fuji" },
      }));
    });

    it("returns false when contract is not deployed", async () => {
      vi.stubGlobal("useSharedAddresses", () => ({
        network: "fuji",
        getContractAddress: () => null,
      }));

      const { useLifecycleEvents: freshComposable } = await import("./useLifecycleEvents");
      const instance = freshComposable();

      const result = await instance.recordEvent(TOKEN_ADDRESS, 2, "", "test");

      expect(result).toBe(false);
      expect(instance.transactionStatus.value).toBe("error");
      expect(instance.transactionError.value).toBe(
        "LifecycleEventLog contract not deployed on this network.",
      );

      // Restore original mock
      vi.stubGlobal("useSharedAddresses", () => ({
        network: "fuji",
        getContractAddress: (name: string) => {
          const addresses: Record<string, string> = {
            LifecycleEventLog: "0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032",
          };
          return addresses[name] ?? null;
        },
      }));
    });
  });

  // ── fetchEvents ─────────────────────────────────────────────────────

  describe("fetchEvents", () => {
    it("returns empty array when no events exist", async () => {
      mockReadContract.mockResolvedValue(0n);

      const events = await composable.fetchEvents(TOKEN_ADDRESS);

      expect(events).toEqual([]);
      expect(mockReadContract).toHaveBeenCalledWith(
        expect.objectContaining({
          functionName: "getEventCount",
          args: [TOKEN_ADDRESS],
        }),
      );
      expect(mockMulticall).not.toHaveBeenCalled();
    });

    it("fetches a single event via multicall", async () => {
      mockReadContract.mockResolvedValue(1n);
      mockMulticall.mockResolvedValue([
        {
          status: "success",
          result: [
            0, // ISSUANCE_COMPLETED
            ZERO_BYTES32,
            "Bond issued",
            "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`,
            1700000000n,
          ],
        },
      ]);

      const events = await composable.fetchEvents(TOKEN_ADDRESS);

      expect(events).toHaveLength(1);
      expect(events[0]).toEqual({
        index: 0,
        eventType: 0,
        eventLabel: "Issuance Completed",
        docHash: ZERO_BYTES32,
        details: "Bond issued",
        actor: "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa",
        timestamp: 1700000000n,
      });
    });

    it("fetches multiple events and sorts newest first", async () => {
      mockReadContract.mockResolvedValue(3n);
      mockMulticall.mockResolvedValue([
        {
          status: "success",
          result: [
            0, // ISSUANCE_COMPLETED
            ZERO_BYTES32,
            "Bond issued",
            "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`,
            1700000000n, // oldest
          ],
        },
        {
          status: "success",
          result: [
            1, // REPORT_PUBLISHED
            DOC_HASH,
            "Q1 report published",
            "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`,
            1700100000n, // middle
          ],
        },
        {
          status: "success",
          result: [
            2, // COUPON_SCHEDULED
            ZERO_BYTES32,
            "Q2 coupon scheduled",
            "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`,
            1700200000n, // newest
          ],
        },
      ]);

      const events = await composable.fetchEvents(TOKEN_ADDRESS);

      expect(events).toHaveLength(3);
      // Newest first
      expect(events[0]?.eventType).toBe(2);
      expect(events[0]?.timestamp).toBe(1700200000n);
      expect(events[1]?.eventType).toBe(1);
      expect(events[2]?.eventType).toBe(0);
    });

    it("uses multicall to batch getEvent calls", async () => {
      mockReadContract.mockResolvedValue(2n);
      mockMulticall.mockResolvedValue([
        {
          status: "success",
          result: [0, ZERO_BYTES32, "Event 1", TOKEN_ADDRESS, 1700000000n],
        },
        {
          status: "success",
          result: [1, DOC_HASH, "Event 2", TOKEN_ADDRESS, 1700100000n],
        },
      ]);

      await composable.fetchEvents(TOKEN_ADDRESS);

      expect(mockMulticall).toHaveBeenCalledOnce();
      expect(mockMulticall).toHaveBeenCalledWith(
        expect.objectContaining({
          contracts: expect.arrayContaining([
            expect.objectContaining({
              functionName: "getEvent",
              args: [TOKEN_ADDRESS, 0n],
            }),
            expect.objectContaining({
              functionName: "getEvent",
              args: [TOKEN_ADDRESS, 1n],
            }),
          ]),
        }),
      );
    });

    it("skips failed multicall results", async () => {
      mockReadContract.mockResolvedValue(2n);
      mockMulticall.mockResolvedValue([
        {
          status: "success",
          result: [0, ZERO_BYTES32, "Good event", TOKEN_ADDRESS, 1700000000n],
        },
        {
          status: "failure",
          error: new Error("Reverted"),
        },
      ]);

      const events = await composable.fetchEvents(TOKEN_ADDRESS);

      expect(events).toHaveLength(1);
      expect(events[0]?.details).toBe("Good event");
    });

    it("returns empty array when contract is not deployed", async () => {
      vi.stubGlobal("useSharedAddresses", () => ({
        network: "fuji",
        getContractAddress: () => null,
      }));

      const { useLifecycleEvents: freshComposable } = await import("./useLifecycleEvents");
      const instance = freshComposable();

      const events = await instance.fetchEvents(TOKEN_ADDRESS);

      expect(events).toEqual([]);

      // Restore original mock
      vi.stubGlobal("useSharedAddresses", () => ({
        network: "fuji",
        getContractAddress: (name: string) => {
          const addresses: Record<string, string> = {
            LifecycleEventLog: "0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032",
          };
          return addresses[name] ?? null;
        },
      }));
    });

    it("maps human-readable labels for known event types", async () => {
      mockReadContract.mockResolvedValue(5n);
      mockMulticall.mockResolvedValue([
        { status: "success", result: [0, ZERO_BYTES32, "", TOKEN_ADDRESS, 1n] },
        { status: "success", result: [1, ZERO_BYTES32, "", TOKEN_ADDRESS, 2n] },
        { status: "success", result: [2, ZERO_BYTES32, "", TOKEN_ADDRESS, 3n] },
        { status: "success", result: [3, ZERO_BYTES32, "", TOKEN_ADDRESS, 4n] },
        { status: "success", result: [4, ZERO_BYTES32, "", TOKEN_ADDRESS, 5n] },
      ]);

      const events = await composable.fetchEvents(TOKEN_ADDRESS);

      const labels = events.map((e) => e.eventLabel).sort();
      expect(labels).toEqual([
        "Coupon Scheduled",
        "Issuance Completed",
        "Maturity Reached",
        "Payment Confirmed",
        "Report Published",
      ]);
    });
  });

  // ── resetTransactionState ───────────────────────────────────────────

  describe("resetTransactionState", () => {
    it("resets all transaction state to defaults", async () => {
      // Trigger an error to set state
      mockWriteContract.mockRejectedValue(new Error("Test error"));
      await composable.recordEvent(TOKEN_ADDRESS, 2, "", "test");

      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("Test error");

      composable.resetTransactionState();

      expect(composable.transactionStatus.value).toBe("idle");
      expect(composable.transactionError.value).toBeNull();
      expect(composable.transactionHash.value).toBeNull();
    });
  });
});
