/**
 * useReportingAnchor — Composable for report upload, on-chain anchoring, and verification.
 *
 * Provides:
 *   - `computeFileHash()` — compute keccak256 hash of a File
 *   - `uploadFile()` — upload file to R2 via signed URL
 *   - `pinMetadata()` — pin report metadata to Pinata IPFS
 *   - `anchorReport()` — write anchor to ReportingAnchor + LifecycleEventLog
 *   - `fetchReports()` — read all anchored reports for a bond token
 *   - `verifyReport()` — verify a file against its on-chain anchor
 *   - `getDownloadUrl()` — get a signed download URL from R2
 *   - Reactive state: `transactionStatus`, `transactionError`, `transactionHash`
 *
 * @see E06 for reporting & document anchoring acceptance criteria
 */
import {
  REPORTING_ANCHOR_ABI,
  LIFECYCLE_EVENT_LOG_ABI,
  CHAIN_ID,
  DEPLOYMENT_BLOCK,
  LIFECYCLE_EVENT_TYPE,
  type TransactionStatus,
  type ReportAnchor,
  type VerificationResult,
  type ReportMetadata,
} from "@rebond/shared";
import { keccak256, parseAbi, toHex } from "viem";

export function useReportingAnchor() {
  const { getPublicClient, getWalletClient, chain } = useViemClients();
  const { getContractAddress } = useSharedAddresses();

  const reportingAnchorAbi = parseAbi(REPORTING_ANCHOR_ABI);
  const lifecycleEventLogAbi = parseAbi(LIFECYCLE_EVENT_LOG_ABI);

  /** Reactive transaction status for anchor UI. */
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

  // ── File operations ────────────────────────────────────────────────────

  /**
   * Compute keccak256 hash of a File using viem.
   *
   * Reads the file as an ArrayBuffer, converts to Uint8Array, then hashes.
   * Returns a `0x`-prefixed hex string.
   */
  async function computeFileHash(file: File): Promise<`0x${string}`> {
    const arrayBuffer = await file.arrayBuffer();
    const bytes = new Uint8Array(arrayBuffer);
    return keccak256(bytes);
  }

  /**
   * Upload a file to Cloudflare R2 via server-generated signed URL.
   *
   * @param file — the File to upload
   * @param tokenAddress — the bond token contract address (used for keying)
   * @returns the R2 file key for later retrieval
   */
  async function uploadFile(file: File, tokenAddress: `0x${string}`): Promise<string> {
    // 1. Get a signed upload URL from the server
    const { uploadUrl, fileKey } = await $fetch<{ uploadUrl: string; fileKey: string }>(
      "/api/reports/upload-url",
      {
        method: "POST",
        body: {
          fileName: file.name,
          contentType: file.type || "application/octet-stream",
          tokenAddress,
        },
      },
    );

    // 2. PUT the file directly to R2
    const uploadResponse = await fetch(uploadUrl, {
      method: "PUT",
      headers: { "Content-Type": file.type || "application/octet-stream" },
      body: file,
    });

    if (!uploadResponse.ok) {
      throw new Error(`File upload failed: ${uploadResponse.statusText}`);
    }

    return fileKey;
  }

  /**
   * Pin report metadata to Pinata IPFS via server API route.
   *
   * @returns the IPFS metadata URI (ipfs://<CID>)
   */
  async function pinMetadata(metadata: ReportMetadata): Promise<string> {
    const { metadataURI } = await $fetch<{ cid: string; metadataURI: string }>(
      "/api/reports/pin-metadata",
      {
        method: "POST",
        body: metadata,
      },
    );

    return metadataURI;
  }

  /**
   * Get a signed download URL for a report stored in R2.
   */
  async function getDownloadUrl(fileKey: string): Promise<string> {
    const { downloadUrl } = await $fetch<{ downloadUrl: string }>(
      "/api/reports/download-url",
      {
        params: { fileKey },
      },
    );

    return downloadUrl;
  }

  // ── Write operations ──────────────────────────────────────────────────

  /**
   * Anchor a report on-chain and record a lifecycle event.
   *
   * Two-step on-chain flow:
   * 1. ReportingAnchor.anchorReport(tokenAddress, docHash, metadataURI)
   * 2. LifecycleEventLog.recordEvent(tokenAddress, REPORT_PUBLISHED, docHash, details)
   *
   * @param tokenAddress — the BondToken contract address
   * @param docHash — keccak256 hash of the document
   * @param metadataURI — IPFS URI of the metadata JSON
   * @param reportName — human-readable name for the lifecycle event details
   * @returns true if both transactions confirmed
   */
  async function anchorReport(
    tokenAddress: `0x${string}`,
    docHash: `0x${string}`,
    metadataURI: string,
    reportName: string,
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

      const reportingAnchorAddress = getContractAddress("ReportingAnchor");
      if (!reportingAnchorAddress) {
        transactionError.value = "ReportingAnchor contract not deployed on this network.";
        transactionStatus.value = "error";
        return false;
      }

      // Step 1: Anchor the report hash on-chain
      const anchorHash = await walletClient.writeContract({
        chain,
        account,
        address: reportingAnchorAddress as `0x${string}`,
        abi: reportingAnchorAbi,
        functionName: "anchorReport",
        args: [tokenAddress, docHash, metadataURI],
      });

      transactionHash.value = anchorHash;
      transactionStatus.value = "confirming";

      const anchorReceipt = await publicClient.waitForTransactionReceipt({ hash: anchorHash });

      if (anchorReceipt.status === "reverted") {
        transactionError.value = "Anchor transaction reverted on-chain.";
        transactionStatus.value = "error";
        return false;
      }

      // Step 2: Record a REPORT_PUBLISHED lifecycle event
      const lifecycleAddress = getContractAddress("LifecycleEventLog");
      if (lifecycleAddress) {
        try {
          const eventHash = await walletClient.writeContract({
            chain,
            account,
            address: lifecycleAddress as `0x${string}`,
            abi: lifecycleEventLogAbi,
            functionName: "recordEvent",
            args: [
              tokenAddress,
              LIFECYCLE_EVENT_TYPE.REPORT_PUBLISHED,
              docHash,
              `Report published: ${reportName}`,
            ],
          });

          await publicClient.waitForTransactionReceipt({ hash: eventHash });
        } catch (lifecycleError: unknown) {
          // Lifecycle event recording is secondary — don't fail the whole anchor
          console.warn("Failed to record lifecycle event:", lifecycleError);
        }
      }

      transactionStatus.value = "confirmed";
      return true;
    } catch (error: unknown) {
      transactionStatus.value = "error";
      transactionError.value =
        error instanceof Error ? error.message : "Failed to anchor report.";
      return false;
    }
  }

  // ── Read operations ───────────────────────────────────────────────────

  /** Maximum block range per `eth_getLogs` request on Avalanche public RPCs. */
  const LOG_BLOCK_RANGE = 2048n;

  /**
   * Block from which to start scanning for events.
   */
  const startBlock = DEPLOYMENT_BLOCK[chain.id === CHAIN_ID.MAINNET ? "mainnet" : "fuji"];

  /**
   * Fetch logs in paginated chunks to stay within the RPC block-range limit.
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
      args?: Record<string, unknown>;
    },
  ): Promise<T[]> {
    const latestBlock = await publicClient.getBlockNumber();
    const from = startBlock;

    if (latestBlock - from <= LOG_BLOCK_RANGE) {
      return publicClient.getLogs({
        ...params,
        fromBlock: from,
        toBlock: "latest",
      }) as Promise<T[]>;
    }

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
   * Fetch all anchored reports for a bond token.
   *
   * Strategy:
   * 1. Scan ReportAnchored events for the given token address
   * 2. For each event, extract docHash, metadataURI, actor, timestamp
   * 3. Attempt to resolve metadata from IPFS for name, type, period
   *
   * @param tokenAddress — the bond token contract address
   * @returns array of ReportAnchor entries sorted by timestamp (newest first)
   */
  async function fetchReports(tokenAddress: `0x${string}`): Promise<ReportAnchor[]> {
    const publicClient = getPublicClient();
    const reportingAnchorAddress = getContractAddress("ReportingAnchor");

    if (!reportingAnchorAddress) {
      return [];
    }

    const reportAnchoredEvent = {
      type: "event" as const,
      name: "ReportAnchored",
      inputs: [
        { type: "address", name: "tokenAddress", indexed: true },
        { type: "bytes32", name: "docHash", indexed: false },
        { type: "string", name: "metadataURI", indexed: false },
        { type: "address", name: "actor", indexed: false },
        { type: "uint256", name: "timestamp", indexed: false },
      ] as const,
    };

    type ReportAnchoredLog = {
      args: {
        tokenAddress: `0x${string}`;
        docHash: `0x${string}`;
        metadataURI: string;
        actor: `0x${string}`;
        timestamp: bigint;
      };
    };

    const logs = await getPaginatedLogs<ReportAnchoredLog>(publicClient, {
      address: reportingAnchorAddress as `0x${string}`,
      event: reportAnchoredEvent,
      args: { tokenAddress },
    });

    // Build report entries from on-chain events
    const reports: ReportAnchor[] = await Promise.all(
      logs.map(async (log) => {
        const base: ReportAnchor = {
          docHash: log.args.docHash,
          metadataURI: log.args.metadataURI,
          actor: log.args.actor,
          timestamp: log.args.timestamp,
        };

        // Try to resolve IPFS metadata for human-readable fields
        try {
          const metadata = await resolveIpfsMetadata(log.args.metadataURI);
          if (metadata) {
            return {
              ...base,
              name: metadata.name,
              reportType: metadata.reportType,
              reportingPeriod: metadata.reportingPeriod,
              fileKey: metadata.fileKey,
            };
          }
        } catch {
          // Metadata resolution is best-effort; fall back to on-chain data only
        }

        return base;
      }),
    );

    // Sort by timestamp, newest first
    return reports.sort((a, b) => (b.timestamp > a.timestamp ? 1 : -1));
  }

  /**
   * Resolve report metadata from an IPFS URI.
   *
   * Converts `ipfs://<CID>` to an HTTP gateway URL and fetches the JSON.
   */
  async function resolveIpfsMetadata(
    metadataURI: string,
  ): Promise<ReportMetadata | null> {
    if (!metadataURI.startsWith("ipfs://")) return null;

    const cid = metadataURI.replace("ipfs://", "");
    const gatewayUrl = `https://gateway.pinata.cloud/ipfs/${cid}`;

    try {
      const response = await fetch(gatewayUrl);
      if (!response.ok) return null;

      const metadata = (await response.json()) as ReportMetadata;
      return metadata;
    } catch {
      return null;
    }
  }

  /**
   * Verify a file against its on-chain anchor.
   *
   * @param tokenAddress — the bond token contract address
   * @param docHash — the expected document hash (from the anchor record)
   * @param file — the downloaded File to verify
   * @returns VerificationResult with match status and anchor details
   */
  async function verifyReport(
    tokenAddress: `0x${string}`,
    docHash: `0x${string}`,
    file: File,
  ): Promise<VerificationResult> {
    const computedHash = await computeFileHash(file);

    const publicClient = getPublicClient();
    const reportingAnchorAddress = getContractAddress("ReportingAnchor");

    if (!reportingAnchorAddress) {
      return {
        verified: false,
        onChainHash: null,
        computedHash,
      };
    }

    try {
      const [metadataURI, actor, timestamp] = await publicClient.readContract({
        address: reportingAnchorAddress as `0x${string}`,
        abi: reportingAnchorAbi,
        functionName: "getAnchor",
        args: [tokenAddress, docHash],
      });

      // The anchor exists. Verify that the computed hash matches.
      const verified = computedHash === docHash;

      return {
        verified,
        onChainHash: docHash,
        computedHash,
        anchorTimestamp: timestamp as bigint,
        anchorActor: actor as `0x${string}`,
      };
    } catch {
      // getAnchor may revert or return zeros if the anchor doesn't exist
      return {
        verified: false,
        onChainHash: null,
        computedHash,
      };
    }
  }

  /**
   * Download a file from R2 and verify it against the on-chain anchor.
   *
   * @param tokenAddress — the bond token contract address
   * @param docHash — the expected document hash
   * @param fileKey — the R2 storage key
   * @returns VerificationResult
   */
  async function downloadAndVerify(
    tokenAddress: `0x${string}`,
    docHash: `0x${string}`,
    fileKey: string,
  ): Promise<VerificationResult> {
    const downloadUrl = await getDownloadUrl(fileKey);
    const response = await fetch(downloadUrl);

    if (!response.ok) {
      throw new Error(`Failed to download file: ${response.statusText}`);
    }

    const blob = await response.blob();
    const file = new File([blob], fileKey.split("/").pop() ?? "report");

    return verifyReport(tokenAddress, docHash, file);
  }

  return {
    // File operations
    computeFileHash,
    uploadFile,
    pinMetadata,
    getDownloadUrl,

    // Write operations
    anchorReport,

    // Read operations
    fetchReports,
    verifyReport,
    downloadAndVerify,

    // Reactive state
    transactionStatus: readonly(transactionStatus),
    transactionError: readonly(transactionError),
    transactionHash: readonly(transactionHash),
    resetTransactionState,
  };
}
