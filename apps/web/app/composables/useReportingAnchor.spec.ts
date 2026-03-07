/**
 * useReportingAnchor.spec.ts — Unit tests for the ReportingAnchor composable (E06).
 *
 * Mocks viem clients, fetch, and server API routes to test report upload,
 * anchoring, fetching, and verification without actual blockchain or network calls.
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
const mockGetBlockNumber = vi.fn();
const mockGetLogs = vi.fn();
const mockMulticall = vi.fn();

const mockWalletClient = {
  account: { address: "0x1234567890abcdef1234567890abcdef12345678" as `0x${string}` },
  writeContract: mockWriteContract,
};

const mockPublicClient = {
  waitForTransactionReceipt: mockWaitForTransactionReceipt,
  readContract: mockReadContract,
  getBlockNumber: mockGetBlockNumber,
  getLogs: mockGetLogs,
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
      ReportingAnchor: "0x8b0f9e53f8C5934494d37Db886E944456bD1288C",
      LifecycleEventLog: "0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032",
    };
    return addresses[name] ?? null;
  },
}));

// ── Mock useState (Nuxt auto-import) ──────────────────────────────────

vi.stubGlobal("useState", (_key: string, init: () => unknown) => ref(init()));

// ── Mock $fetch (Nuxt server route calls) ─────────────────────────────

const mockFetch = vi.fn();
vi.stubGlobal("$fetch", mockFetch);

// ── Mock global fetch (for R2 uploads and IPFS resolution) ────────────

const mockGlobalFetch = vi.fn();
vi.stubGlobal("fetch", mockGlobalFetch);

// ── Import composable under test ──────────────────────────────────────

const { useReportingAnchor } = await import("./useReportingAnchor");

const TOKEN_ADDRESS = "0xaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaaa" as `0x${string}`;
const DOC_HASH =
  "0xdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeefdeadbeef" as `0x${string}`;
const TX_HASH =
  "0xabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcdefabcd" as `0x${string}`;
const METADATA_URI = "ipfs://QmTestCID123456789abcdefghijklmnop";

describe("useReportingAnchor", () => {
  let composable: ReturnType<typeof useReportingAnchor>;

  beforeEach(() => {
    vi.clearAllMocks();
    composable = useReportingAnchor();
  });

  // ── computeFileHash ─────────────────────────────────────────────────

  describe("computeFileHash", () => {
    it("computes keccak256 hash of a file", async () => {
      const content = new Uint8Array([72, 101, 108, 108, 111]); // "Hello"
      const file = new File([content], "test.pdf", { type: "application/pdf" });

      const hash = await composable.computeFileHash(file);

      expect(hash).toMatch(/^0x[0-9a-f]{64}$/);
      expect(hash).toHaveLength(66); // 0x + 64 hex chars
    });

    it("produces different hashes for different files", async () => {
      const file1 = new File([new Uint8Array([1, 2, 3])], "a.pdf");
      const file2 = new File([new Uint8Array([4, 5, 6])], "b.pdf");

      const hash1 = await composable.computeFileHash(file1);
      const hash2 = await composable.computeFileHash(file2);

      expect(hash1).not.toBe(hash2);
    });

    it("produces consistent hash for same content", async () => {
      const content = new Uint8Array([10, 20, 30]);
      const file1 = new File([content], "a.pdf");
      const file2 = new File([content], "b.pdf");

      const hash1 = await composable.computeFileHash(file1);
      const hash2 = await composable.computeFileHash(file2);

      expect(hash1).toBe(hash2);
    });
  });

  // ── anchorReport ────────────────────────────────────────────────────

  describe("anchorReport", () => {
    it("sends anchor transaction and records lifecycle event", async () => {
      mockWriteContract.mockResolvedValueOnce(TX_HASH); // anchorReport
      mockWaitForTransactionReceipt.mockResolvedValueOnce({ status: "success" }); // anchor receipt
      mockWriteContract.mockResolvedValueOnce(TX_HASH); // recordEvent
      mockWaitForTransactionReceipt.mockResolvedValueOnce({ status: "success" }); // lifecycle receipt

      const result = await composable.anchorReport(
        TOKEN_ADDRESS,
        DOC_HASH,
        METADATA_URI,
        "Test Report",
      );

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");

      // Verify anchorReport was called
      expect(mockWriteContract).toHaveBeenCalledTimes(2);
      expect(mockWriteContract).toHaveBeenNthCalledWith(
        1,
        expect.objectContaining({
          functionName: "anchorReport",
          args: [TOKEN_ADDRESS, DOC_HASH, METADATA_URI],
        }),
      );

      // Verify lifecycle recordEvent was called
      expect(mockWriteContract).toHaveBeenNthCalledWith(
        2,
        expect.objectContaining({
          functionName: "recordEvent",
          args: expect.arrayContaining([TOKEN_ADDRESS]),
        }),
      );
    });

    it("returns false when anchor transaction reverts", async () => {
      mockWriteContract.mockResolvedValueOnce(TX_HASH);
      mockWaitForTransactionReceipt.mockResolvedValueOnce({ status: "reverted" });

      const result = await composable.anchorReport(
        TOKEN_ADDRESS,
        DOC_HASH,
        METADATA_URI,
        "Test Report",
      );

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("Anchor transaction reverted on-chain.");
    });

    it("handles wallet errors gracefully", async () => {
      mockWriteContract.mockRejectedValue(new Error("User rejected"));

      const result = await composable.anchorReport(
        TOKEN_ADDRESS,
        DOC_HASH,
        METADATA_URI,
        "Test Report",
      );

      expect(result).toBe(false);
      expect(composable.transactionStatus.value).toBe("error");
      expect(composable.transactionError.value).toBe("User rejected");
    });

    it("still succeeds when lifecycle event fails", async () => {
      mockWriteContract.mockResolvedValueOnce(TX_HASH); // anchorReport succeeds
      mockWaitForTransactionReceipt.mockResolvedValueOnce({ status: "success" });
      mockWriteContract.mockRejectedValueOnce(new Error("Lifecycle failed")); // recordEvent fails

      const result = await composable.anchorReport(
        TOKEN_ADDRESS,
        DOC_HASH,
        METADATA_URI,
        "Test Report",
      );

      expect(result).toBe(true);
      expect(composable.transactionStatus.value).toBe("confirmed");
    });
  });

  // ── fetchReports ────────────────────────────────────────────────────

  describe("fetchReports", () => {
    it("returns empty array when no reports anchored", async () => {
      mockGetBlockNumber.mockResolvedValue(52_390_000n);
      mockGetLogs.mockResolvedValue([]);

      const reports = await composable.fetchReports(TOKEN_ADDRESS);

      expect(reports).toEqual([]);
    });

    it("fetches and parses anchored report events", async () => {
      mockGetBlockNumber.mockResolvedValue(52_390_000n);
      mockGetLogs.mockResolvedValue([
        {
          args: {
            tokenAddress: TOKEN_ADDRESS,
            docHash: DOC_HASH,
            metadataURI: METADATA_URI,
            actor: mockWalletClient.account.address,
            timestamp: 1700000000n,
          },
        },
      ]);

      // Mock IPFS metadata resolution
      mockGlobalFetch.mockResolvedValue({
        ok: true,
        json: () =>
          Promise.resolve({
            name: "Annual Report 2025",
            reportType: "Annual Report",
            tokenAddress: TOKEN_ADDRESS,
            reportingPeriod: "FY 2025",
            anchorDate: "2025-01-15T00:00:00.000Z",
            docHash: DOC_HASH,
            fileKey: `${TOKEN_ADDRESS.toLowerCase()}/1700000000-report.pdf`,
          }),
      });

      const reports = await composable.fetchReports(TOKEN_ADDRESS);

      expect(reports).toHaveLength(1);
      expect(reports[0]?.docHash).toBe(DOC_HASH);
      expect(reports[0]?.name).toBe("Annual Report 2025");
      expect(reports[0]?.reportType).toBe("Annual Report");
      expect(reports[0]?.reportingPeriod).toBe("FY 2025");
    });
  });

  // ── verifyReport ────────────────────────────────────────────────────

  describe("verifyReport", () => {
    it("returns verified when hashes match", async () => {
      const content = new Uint8Array([1, 2, 3, 4, 5]);
      const file = new File([content], "test.pdf");

      // Pre-compute the expected hash
      const { keccak256: viemKeccak256 } = await import("viem");
      const expectedHash = viemKeccak256(content);

      mockReadContract.mockResolvedValue([
        METADATA_URI,
        mockWalletClient.account.address,
        1700000000n,
      ]);

      const result = await composable.verifyReport(TOKEN_ADDRESS, expectedHash, file);

      expect(result.verified).toBe(true);
      expect(result.computedHash).toBe(expectedHash);
      expect(result.anchorTimestamp).toBe(1700000000n);
    });

    it("returns not verified when hashes mismatch", async () => {
      const content = new Uint8Array([1, 2, 3]);
      const file = new File([content], "test.pdf");

      // Use a hash that won't match the file content
      const wrongHash =
        "0x0000000000000000000000000000000000000000000000000000000000000001" as `0x${string}`;

      mockReadContract.mockResolvedValue([
        METADATA_URI,
        mockWalletClient.account.address,
        1700000000n,
      ]);

      const result = await composable.verifyReport(TOKEN_ADDRESS, wrongHash, file);

      expect(result.verified).toBe(false);
      expect(result.onChainHash).toBe(wrongHash);
    });

    it("returns not verified when anchor not found", async () => {
      const file = new File([new Uint8Array([1])], "test.pdf");

      mockReadContract.mockRejectedValue(new Error("Anchor not found"));

      const result = await composable.verifyReport(TOKEN_ADDRESS, DOC_HASH, file);

      expect(result.verified).toBe(false);
      expect(result.onChainHash).toBeNull();
    });
  });

  // ── uploadFile ──────────────────────────────────────────────────────

  describe("uploadFile", () => {
    it("calls server API for signed URL then PUTs file to R2", async () => {
      const file = new File([new Uint8Array([1, 2, 3])], "report.pdf", {
        type: "application/pdf",
      });

      mockFetch.mockResolvedValue({
        uploadUrl: "https://r2.example.com/signed-put-url",
        fileKey: `${TOKEN_ADDRESS.toLowerCase()}/1700000000-report.pdf`,
      });

      mockGlobalFetch.mockResolvedValue({ ok: true });

      const fileKey = await composable.uploadFile(file, TOKEN_ADDRESS);

      expect(fileKey).toContain(TOKEN_ADDRESS.toLowerCase());
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reports/upload-url",
        expect.objectContaining({
          method: "POST",
          body: expect.objectContaining({
            fileName: "report.pdf",
            contentType: "application/pdf",
            tokenAddress: TOKEN_ADDRESS,
          }),
        }),
      );
    });

    it("throws when R2 upload fails", async () => {
      const file = new File([new Uint8Array([1])], "report.pdf");

      mockFetch.mockResolvedValue({
        uploadUrl: "https://r2.example.com/signed-put-url",
        fileKey: "test-key",
      });

      mockGlobalFetch.mockResolvedValue({
        ok: false,
        statusText: "Forbidden",
      });

      await expect(composable.uploadFile(file, TOKEN_ADDRESS)).rejects.toThrow(
        "File upload failed: Forbidden",
      );
    });
  });

  // ── pinMetadata ─────────────────────────────────────────────────────

  describe("pinMetadata", () => {
    it("calls server API and returns IPFS URI", async () => {
      mockFetch.mockResolvedValue({
        cid: "QmTestCID",
        metadataURI: "ipfs://QmTestCID",
      });

      const uri = await composable.pinMetadata({
        name: "Annual Report",
        reportType: "Annual Report",
        tokenAddress: TOKEN_ADDRESS,
        reportingPeriod: "FY 2025",
        anchorDate: "2025-01-15T00:00:00.000Z",
        docHash: DOC_HASH,
        fileKey: "test-key",
      });

      expect(uri).toBe("ipfs://QmTestCID");
      expect(mockFetch).toHaveBeenCalledWith(
        "/api/reports/pin-metadata",
        expect.objectContaining({ method: "POST" }),
      );
    });
  });

  // ── resetTransactionState ───────────────────────────────────────────

  describe("resetTransactionState", () => {
    it("resets all transaction state to idle", async () => {
      // First trigger an error to set state
      mockWriteContract.mockRejectedValue(new Error("Test error"));
      await composable.anchorReport(TOKEN_ADDRESS, DOC_HASH, METADATA_URI, "Test");

      expect(composable.transactionStatus.value).toBe("error");

      composable.resetTransactionState();

      expect(composable.transactionStatus.value).toBe("idle");
      expect(composable.transactionError.value).toBeNull();
      expect(composable.transactionHash.value).toBeNull();
    });
  });
});
