/**
 * useBondToken.spec.ts — Unit tests for the BondToken composable (E05).
 *
 * Mocks viem clients to test whitelist, mint, and read operations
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
const mockMulticall = vi.fn();
const mockGetLogs = vi.fn();
const mockGetBlockNumber = vi.fn();

const mockWalletClient = {
  account: { address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}` },
  writeContract: mockWriteContract,
};

const mockPublicClient = {
  waitForTransactionReceipt: mockWaitForTransactionReceipt,
  multicall: mockMulticall,
  getLogs: mockGetLogs,
  getBlockNumber: mockGetBlockNumber,
};

vi.stubGlobal("useViemClients", () => ({
  getPublicClient: () => mockPublicClient,
  getWalletClient: () => Promise.resolve(mockWalletClient),
  chain: { id: 43113, name: "Avalanche Fuji" },
}));

// ── Mock useState (Nuxt auto-import) ──────────────────────────────────

vi.stubGlobal("useState", (_key: string, init: () => unknown) => ref(init()));

// ── Import composable under test ──────────────────────────────────────

// We need to dynamically import after mocks are in place
const { useBondToken } = await import("./useBondToken");

const TOKEN_ADDRESS = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`;
const INVESTOR_ADDRESS = "0xBBbbBBBbbBBBbBbbBbBBBBbbBbbBbbbbBbbBBB42" as `0x${string}`;
const TX_HASH =
  "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef" as `0x${string}`;

describe("useBondToken", () => {
  let composable: ReturnType<typeof useBondToken>;

  beforeEach(() => {
    vi.clearAllMocks();
    mockGetBlockNumber.mockResolvedValue(52_390_000n);
    composable = useBondToken();
  });

  // ── validateAddress ─────────────────────────────────────────────────

  describe("validateAddress", () => {
    it("returns checksummed address for valid input", () => {
      const result = composable.validateAddress("0xbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbbb42");
      expect(result).toBeTruthy();
      expect(result).toMatch(/^0x[0-9a-fA-F]{40}$/);
    });

    it("returns null for invalid address", () => {
      expect(composable.validateAddress("not-an-address")).toBeNull();
    });

    it("returns null for empty string", () => {
      expect(composable.validateAddress("")).toBeNull();
    });

    it("returns null for partial address", () => {
      expect(composable.validateAddress("0x1234")).toBeNull();
    });
  });

  // ── whitelistAddress ────────────────────────────────────────────────

  describe("whitelistAddress", () => {
    it("sends whitelist transaction and returns true on success", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "success" });

      const result = await composable.whitelistAddress(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");
      expect(mockWriteContract).toHaveBeenCalledOnce();
      expect(mockWriteContract).toHaveBeenCalledWith(
        expect.objectContaining({
          address: TOKEN_ADDRESS,
          functionName: "whitelistAddress",
          args: [INVESTOR_ADDRESS],
        }),
      );
    });

    it("returns false when transaction reverts", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted" });

      const result = await composable.whitelistAddress(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("Transaction reverted on-chain.");
    });

    it("handles wallet errors gracefully", async () => {
      mockWriteContract.mockRejectedValue(new Error("User rejected"));

      const result = await composable.whitelistAddress(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("User rejected");
    });
  });

  // ── removeFromWhitelist ─────────────────────────────────────────────

  describe("removeFromWhitelist", () => {
    it("sends remove transaction and returns true on success", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "success" });

      const result = await composable.removeFromWhitelist(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");
      expect(mockWriteContract).toHaveBeenCalledWith(
        expect.objectContaining({
          functionName: "removeFromWhitelist",
          args: [INVESTOR_ADDRESS],
        }),
      );
    });

    it("returns false when transaction reverts", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted" });

      const result = await composable.removeFromWhitelist(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
    });
  });

  // ── mintTokens ──────────────────────────────────────────────────────

  describe("mintTokens", () => {
    it("sends mint transaction and returns true on success", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "success" });

      const amount = 1000n * 10n ** 18n; // 1000 tokens
      const result = await composable.mintTokens(TOKEN_ADDRESS, INVESTOR_ADDRESS, amount);

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");
      expect(mockWriteContract).toHaveBeenCalledWith(
        expect.objectContaining({
          functionName: "mint",
          args: [INVESTOR_ADDRESS, amount],
        }),
      );
    });

    it("returns false on revert", async () => {
      mockWriteContract.mockResolvedValue(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValue({ status: "reverted" });

      const result = await composable.mintTokens(TOKEN_ADDRESS, INVESTOR_ADDRESS, 100n);

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
    });
  });

  // ── fetchInvestors ──────────────────────────────────────────────────

  describe("fetchInvestors", () => {
    it("returns empty array when no whitelist events exist", async () => {
      mockGetLogs.mockResolvedValue([]);

      const investors = await composable.fetchInvestors(TOKEN_ADDRESS);

      expect(investors).toEqual([]);
    });

    it("builds investor list from whitelist events and reads balances", async () => {
      const whitelistedAddress = "0xBBbbBBBbbBBBbBbbBbBBBBbbBbbBbbbbBbbBBB42" as `0x${string}`;

      // First call = AddressWhitelisted, second call = AddressRemovedFromWhitelist
      mockGetLogs
        .mockResolvedValueOnce([{ args: { account: whitelistedAddress } }])
        .mockResolvedValueOnce([]);

      // multicall for balanceOf + isWhitelisted
      mockMulticall.mockResolvedValue([
        { result: 500n * 10n ** 18n }, // balanceOf
        { result: true }, // isWhitelisted
      ]);

      const investors = await composable.fetchInvestors(TOKEN_ADDRESS);

      expect(investors).toHaveLength(1);
      expect(investors[0]).toBeDefined();
      expect(investors[0]?.isWhitelisted).toBe(true);
      expect(investors[0]?.balance).toBe(500n * 10n ** 18n);
    });

    it("marks removed investors as not whitelisted", async () => {
      const addr = "0xBBbbBBBbbBBBbBbbBbBBBBbbBbbBbbbbBbbBBB42" as `0x${string}`;

      // Whitelisted then removed
      mockGetLogs
        .mockResolvedValueOnce([{ args: { account: addr } }])
        .mockResolvedValueOnce([{ args: { account: addr } }]);

      mockMulticall.mockResolvedValue([
        { result: 0n }, // balanceOf
        { result: false }, // isWhitelisted
      ]);

      const investors = await composable.fetchInvestors(TOKEN_ADDRESS);

      expect(investors).toHaveLength(1);
      expect(investors[0]).toBeDefined();
      expect(investors[0]?.isWhitelisted).toBe(false);
    });
  });

  // ── fetchSupplyInfo ─────────────────────────────────────────────────

  describe("fetchSupplyInfo", () => {
    it("reads supply data from on-chain", async () => {
      const totalSupply = 500n * 10n ** 18n;
      const maxSupply = 10000n * 10n ** 18n;

      mockMulticall.mockResolvedValue([{ result: totalSupply }, { result: maxSupply }]);

      const supply = await composable.fetchSupplyInfo(TOKEN_ADDRESS, []);

      expect(supply.totalSupply).toBe(totalSupply);
      expect(supply.maxSupply).toBe(maxSupply);
      expect(supply.remainingSupply).toBe(maxSupply - totalSupply);
      expect(supply.holderCount).toBe(0);
    });

    it("counts holders from provided investor list", async () => {
      mockMulticall.mockResolvedValue([
        { result: 1000n * 10n ** 18n },
        { result: 10000n * 10n ** 18n },
      ]);

      const investors: Array<{ address: `0x${string}`; isWhitelisted: boolean; balance: bigint }> =
        [
          {
            address: "0x0000000000000000000000000000000000000001",
            isWhitelisted: true,
            balance: 500n * 10n ** 18n,
          },
          {
            address: "0x0000000000000000000000000000000000000002",
            isWhitelisted: true,
            balance: 0n,
          },
          {
            address: "0x0000000000000000000000000000000000000003",
            isWhitelisted: true,
            balance: 500n * 10n ** 18n,
          },
        ];

      const supply = await composable.fetchSupplyInfo(TOKEN_ADDRESS, investors);

      expect(supply.holderCount).toBe(2); // 2 addresses with balance > 0
    });
  });

  // ── resetTransactionState ───────────────────────────────────────────

  describe("resetTransactionState", () => {
    it("resets all transaction state to initial values", async () => {
      // First, trigger an error state
      mockWriteContract.mockRejectedValue(new Error("fail"));
      await composable.whitelistAddress(TOKEN_ADDRESS, INVESTOR_ADDRESS);

      expect(composable.transactionStatus.value).toBe("error");

      composable.resetTransactionState();

      expect(composable.transactionStatus.value).toBe("idle");
      expect(composable.transactionError.value).toBeNull();
      expect(composable.transactionHash.value).toBeNull();
    });
  });
});
