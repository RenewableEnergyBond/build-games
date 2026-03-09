<!--
  SecurityPage — Public security detail page with management features for the owner.

  Publicly accessible (E08-01) — no authentication required.
  Tabs visible to everyone:
    1. Overview — token info, security terms, contract address, Snowtrace link
    2. Reports — published reports with integrity verification (E08-02)
    3. Timeline — lifecycle events chronology (E08-03)
  Owner-only tab:
    4. Investors — whitelist management (E05)

  Owner (issuer) sees additional write controls in all tabs.
  Lifecycle stage badge (E08-05) in the header.

  Design direction: Institutional Fintech
    - Clean header with security identity and stage badge
    - Tabbed layout for different concerns
    - Snowtrace link for contract verification
-->
<script setup lang="ts">
import { CHAIN_CONFIG, LIFECYCLE_EVENT_TYPE } from "@rebond/shared";
import type {
  BondSummary,
  InvestorInfo,
  LifecycleEvent,
  ReportAnchor,
  VerificationResult,
} from "@rebond/shared";
import { formatUnits, parseUnits } from "viem";

const route = useRoute();
const { fetchBondSummary } = useBondFactory();
const { walletAddress, isAuthenticated } = useAuth();
const { network } = useSharedAddresses();
const {
  whitelistAddress,
  removeFromWhitelist,
  mintTokens,
  fetchInvestors,
  fetchSupplyInfo,
  validateAddress,
  transactionStatus,
  transactionError,
  transactionHash,
  resetTransactionState,
} = useBondToken();

const chainConfig = computed(() => CHAIN_CONFIG[network]);
const tokenAddress = computed(() => route.params.address as `0x${string}`);

const { labels, setLabel, getLabel } = useInvestorLabels(tokenAddress);

const {
  computeFileHash,
  uploadFile,
  pinMetadata,
  anchorReport,
  fetchReports,
  downloadAndVerify,
  getDownloadUrl,
  transactionStatus: reportTxStatus,
  transactionError: reportTxError,
  transactionHash: reportTxHash,
  resetTransactionState: resetReportTxState,
} = useReportingAnchor();

const {
  recordEvent: submitLifecycleEvent,
  fetchEvents,
  transactionStatus: timelineTxStatus,
  transactionError: timelineTxError,
  transactionHash: timelineTxHash,
  resetTransactionState: resetTimelineTxState,
} = useLifecycleEvents();

const bond = ref<BondSummary | null>(null);
const isLoading = ref(true);
const loadError = ref<string | null>(null);
const isOwner = computed(() => {
  if (!(bond.value && walletAddress.value)) return false;
  return bond.value.owner.toLowerCase() === walletAddress.value.toLowerCase();
});

/**
 * Load bond data from chain.
 */
async function loadBond(): Promise<void> {
  isLoading.value = true;
  loadError.value = null;

  try {
    bond.value = await fetchBondSummary(tokenAddress.value);
  } catch (error: unknown) {
    loadError.value = error instanceof Error ? error.message : "Failed to load bond data.";
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  loadBond();
});

// ── Tab items ──────────────────────────────────────────────────────────

const activeTab = ref("overview");

const tabItems = computed(() => {
  const publicTabs = [
    { label: "Overview", value: "overview", icon: "i-lucide-info" },
    { label: "Reports", value: "reports", icon: "i-lucide-file-text" },
    { label: "Timeline", value: "timeline", icon: "i-lucide-clock" },
  ];

  if (isOwner.value) {
    // Insert Investors tab after Overview for the bond owner
    publicTabs.splice(1, 0, { label: "Investors", value: "investors", icon: "i-lucide-users" });
  }

  return publicTabs;
});

// ── Investors tab state ────────────────────────────────────────────────

const investors = ref<InvestorInfo[]>([]);
const supplyInfo = ref<{
  totalSupply: bigint;
  maxSupply: bigint;
  remainingSupply: bigint;
  holderCount: number;
} | null>(null);
const isLoadingInvestors = ref(false);
const investorsError = ref<string | null>(null);

// Add investor form
const newInvestorAddress = ref("");
const newInvestorLabel = ref("");
const addressValidationError = ref<string | null>(null);

// Remove confirmation
const showRemoveModal = ref(false);
const investorToRemove = ref<InvestorInfo | null>(null);

// Mint modal
const showMintModal = ref(false);
const mintRecipient = ref<InvestorInfo | null>(null);
const mintAmount = ref("");
const mintAmountError = ref<string | null>(null);

/**
 * Load investors and supply info from on-chain.
 */
async function loadInvestors(): Promise<void> {
  isLoadingInvestors.value = true;
  investorsError.value = null;

  try {
    const investorList = await fetchInvestors(tokenAddress.value, (address) => getLabel(address));
    investors.value = investorList;
    supplyInfo.value = await fetchSupplyInfo(tokenAddress.value, investorList);
  } catch (error: unknown) {
    investorsError.value = error instanceof Error ? error.message : "Failed to load investor data.";
  } finally {
    isLoadingInvestors.value = false;
  }
}

/**
 * Handle adding a new investor to the whitelist.
 */
async function handleAddInvestor(): Promise<void> {
  addressValidationError.value = null;

  const validated = validateAddress(newInvestorAddress.value);
  if (!validated) {
    addressValidationError.value =
      "Invalid Ethereum address. Please enter a valid checksummed address.";
    return;
  }

  // Check if already in the list and whitelisted
  const existing = investors.value.find(
    (investor) => investor.address.toLowerCase() === validated.toLowerCase(),
  );
  if (existing?.isWhitelisted) {
    addressValidationError.value = "This address is already whitelisted.";
    return;
  }

  // Save label if provided
  if (newInvestorLabel.value.trim().length > 0) {
    setLabel(validated, newInvestorLabel.value.trim());
  }

  const success = await whitelistAddress(tokenAddress.value, validated);

  if (success) {
    newInvestorAddress.value = "";
    newInvestorLabel.value = "";
    await loadInvestors();
  }
}

/**
 * Confirm and execute investor removal from whitelist.
 */
function promptRemoveInvestor(investor: InvestorInfo): void {
  investorToRemove.value = investor;
  showRemoveModal.value = true;
}

async function confirmRemoveInvestor(): Promise<void> {
  if (!investorToRemove.value) return;

  const success = await removeFromWhitelist(tokenAddress.value, investorToRemove.value.address);

  showRemoveModal.value = false;
  investorToRemove.value = null;

  if (success) {
    await loadInvestors();
  }
}

/**
 * Open the mint modal for a specific investor.
 */
function openMintModal(investor: InvestorInfo): void {
  mintRecipient.value = investor;
  mintAmount.value = "";
  mintAmountError.value = null;
  resetTransactionState();
  showMintModal.value = true;
}

/**
 * Execute token minting to the selected investor.
 */
async function handleMint(): Promise<void> {
  mintAmountError.value = null;

  if (!mintRecipient.value) return;

  const amountStr = String(mintAmount.value).trim();
  if (amountStr.length === 0 || Number(amountStr) <= 0) {
    mintAmountError.value = "Please enter a valid positive amount.";
    return;
  }

  let amountWei: bigint;
  try {
    amountWei = parseUnits(amountStr, 18);
  } catch {
    mintAmountError.value = "Invalid amount format.";
    return;
  }

  if (supplyInfo.value && amountWei > supplyInfo.value.remainingSupply) {
    mintAmountError.value = `Amount exceeds remaining supply (${formatTokenAmount(supplyInfo.value.remainingSupply)} available).`;
    return;
  }

  const success = await mintTokens(tokenAddress.value, mintRecipient.value.address, amountWei);

  if (success) {
    showMintModal.value = false;
    mintRecipient.value = null;
    mintAmount.value = "";
    await loadInvestors();
    // Refresh bond summary to update supply on overview tab
    if (bond.value) {
      bond.value = await fetchBondSummary(tokenAddress.value);
    }
  }
}

/** Count of currently whitelisted investors. */
const whitelistedCount = computed(
  () => investors.value.filter((investor) => investor.isWhitelisted).length,
);

/** Supply progress percentage. */
const supplyProgress = computed(() => {
  if (!supplyInfo.value || supplyInfo.value.maxSupply === 0n) return 0;
  return Number((supplyInfo.value.totalSupply * 100n) / supplyInfo.value.maxSupply);
});

// Load investors when Investors tab is selected
watch(activeTab, (tab) => {
  if (tab === "investors" && investors.value.length === 0 && !isLoadingInvestors.value) {
    loadInvestors();
  }
  if (tab === "reports" && reports.value.length === 0 && !isLoadingReports.value) {
    loadReports();
  }
  if (tab === "timeline" && lifecycleEvents.value.length === 0 && !isLoadingEvents.value) {
    loadEvents();
  }
});

// ── Reports tab state (E06) ────────────────────────────────────────────

const reports = ref<ReportAnchor[]>([]);
const isLoadingReports = ref(false);
const reportsError = ref<string | null>(null);

// Upload form
const reportFile = ref<File | null>(null);
const reportName = ref("");
const reportType = ref("Annual Report");
const reportingPeriod = ref("");
const computedHash = ref<`0x${string}` | null>(null);
const isUploading = ref(false);
const uploadStep = ref<
  "idle" | "hashing" | "uploading" | "pinning" | "anchoring" | "done" | "error"
>("idle");
const uploadError = ref<string | null>(null);

// Drag-and-drop state
const isDragOver = ref(false);

// Verification
const verificationResults = ref<Map<string, VerificationResult>>(new Map());
const verifyingHash = ref<string | null>(null);

const reportTypeOptions = [
  "Annual Report",
  "Semi-Annual Report",
  "Quarterly Report",
  "Financial Statement",
  "Impact Report",
  "Investor Update",
  "Audit Report",
  "Other",
];

/**
 * Handle file selection from input or drag-and-drop.
 */
async function handleFileSelected(file: File): Promise<void> {
  reportFile.value = file;
  computedHash.value = null;

  // Auto-compute hash on file selection
  try {
    computedHash.value = await computeFileHash(file);
  } catch (error: unknown) {
    console.warn("Failed to compute file hash:", error);
  }
}

function handleFileInput(event: Event): void {
  const target = event.target as HTMLInputElement;
  if (target.files?.[0]) {
    handleFileSelected(target.files[0]);
  }
}

function handleDrop(event: DragEvent): void {
  isDragOver.value = false;
  const file = event.dataTransfer?.files?.[0];
  if (file) {
    handleFileSelected(file);
  }
}

function handleDragOver(event: DragEvent): void {
  event.preventDefault();
  isDragOver.value = true;
}

function handleDragLeave(): void {
  isDragOver.value = false;
}

/**
 * Full upload & anchor flow.
 */
async function handleUploadAndAnchor(): Promise<void> {
  // biome-ignore lint/complexity/useSimplifiedLogicExpression: clearer as individual checks
  if (!reportFile.value || !reportName.value.trim() || !reportingPeriod.value.trim()) {
    uploadError.value = "Please fill in all required fields and select a file.";
    return;
  }

  uploadError.value = null;
  isUploading.value = true;
  uploadStep.value = "hashing";

  try {
    // Step 1: Compute hash (may already be done)
    if (!computedHash.value) {
      computedHash.value = await computeFileHash(reportFile.value);
    }
    const docHash = computedHash.value;

    // Step 2: Upload file to R2
    uploadStep.value = "uploading";
    const fileKey = await uploadFile(reportFile.value, tokenAddress.value);

    // Step 3: Pin metadata to IPFS
    uploadStep.value = "pinning";
    const metadataURI = await pinMetadata({
      name: reportName.value.trim(),
      reportType: reportType.value,
      tokenAddress: tokenAddress.value,
      reportingPeriod: reportingPeriod.value.trim(),
      anchorDate: new Date().toISOString(),
      docHash,
      fileKey,
    });

    // Step 4: Anchor on-chain + record lifecycle event
    uploadStep.value = "anchoring";
    const success = await anchorReport(
      tokenAddress.value,
      docHash,
      metadataURI,
      reportName.value.trim(),
    );

    if (success) {
      uploadStep.value = "done";

      // Reset form
      reportFile.value = null;
      reportName.value = "";
      reportType.value = "Annual Report";
      reportingPeriod.value = "";
      computedHash.value = null;

      // Reload reports
      await loadReports();
    } else {
      uploadStep.value = "error";
      uploadError.value = reportTxError.value ?? "Anchor transaction failed.";
    }
  } catch (error: unknown) {
    uploadStep.value = "error";
    uploadError.value = error instanceof Error ? error.message : "Upload failed.";
  } finally {
    isUploading.value = false;
  }
}

/**
 * Load anchored reports from on-chain.
 */
async function loadReports(): Promise<void> {
  isLoadingReports.value = true;
  reportsError.value = null;

  try {
    reports.value = await fetchReports(tokenAddress.value);
  } catch (error: unknown) {
    reportsError.value = error instanceof Error ? error.message : "Failed to load reports.";
  } finally {
    isLoadingReports.value = false;
  }
}

/**
 * Verify a report's integrity by downloading and hashing.
 */
async function handleVerify(report: ReportAnchor): Promise<void> {
  if (!report.fileKey) {
    return;
  }

  verifyingHash.value = report.docHash;

  try {
    const result = await downloadAndVerify(tokenAddress.value, report.docHash, report.fileKey);
    verificationResults.value.set(report.docHash, result);
  } catch (error: unknown) {
    verificationResults.value.set(report.docHash, {
      verified: false,
      onChainHash: report.docHash,
      computedHash: "0x" as `0x${string}`,
    });
  } finally {
    verifyingHash.value = null;
  }
}

/**
 * Download a report file via signed URL.
 */
async function handleDownload(report: ReportAnchor): Promise<void> {
  if (!report.fileKey) return;

  try {
    const downloadUrl = await getDownloadUrl(report.fileKey);
    window.open(downloadUrl, "_blank");
  } catch (error: unknown) {
    console.error("Download failed:", error);
  }
}

// ── Timeline tab state (E07) ────────────────────────────────────────

const lifecycleEvents = ref<LifecycleEvent[]>([]);
const isLoadingEvents = ref(false);
const eventsError = ref<string | null>(null);

// Record event form
type ManualEventTypeValue =
  | typeof LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED
  | typeof LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED
  | typeof LIFECYCLE_EVENT_TYPE.MATURITY_REACHED;

const newEventType = ref<ManualEventTypeValue>(LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED);
const newEventDocHash = ref("");
const newEventDetails = ref("");
const newEventDate = ref("");

/** Whether the selected event type should show a date picker. */
const eventTypeDateConfig = computed(() => {
  const eventType: number = newEventType.value;
  switch (eventType) {
    case LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED:
      return { show: true, label: "Coupon Date", required: true, placeholder: "Payment due date" };
    case LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED:
      return {
        show: true,
        label: "Payment Date",
        required: false,
        placeholder: "Date payment was made",
      };
    default:
      return { show: false, label: "", required: false, placeholder: "" };
  }
});

// Event detail modal
const showEventDetail = ref(false);
const selectedEvent = ref<LifecycleEvent | null>(null);

/** Manual event types available in the form (auto events excluded). */
const manualEventTypes = [
  { label: "Coupon Scheduled", value: LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED },
  { label: "Payment Confirmed", value: LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED },
  { label: "Maturity Reached", value: LIFECYCLE_EVENT_TYPE.MATURITY_REACHED },
];

/** Icon mapping for event types. */
const eventTypeConfig: Record<number, { icon: string; color: string }> = {
  [LIFECYCLE_EVENT_TYPE.ISSUANCE_COMPLETED]: { icon: "i-lucide-rocket", color: "success" },
  [LIFECYCLE_EVENT_TYPE.REPORT_PUBLISHED]: { icon: "i-lucide-file-text", color: "info" },
  [LIFECYCLE_EVENT_TYPE.COUPON_SCHEDULED]: { icon: "i-lucide-calendar", color: "warning" },
  [LIFECYCLE_EVENT_TYPE.PAYMENT_CONFIRMED]: { icon: "i-lucide-circle-check", color: "success" },
  [LIFECYCLE_EVENT_TYPE.MATURITY_REACHED]: { icon: "i-lucide-flag", color: "primary" },
};

function getEventIcon(eventType: number): string {
  return eventTypeConfig[eventType]?.icon ?? "i-lucide-circle-dot";
}

function getEventColor(eventType: number): string {
  return eventTypeConfig[eventType]?.color ?? "neutral";
}

/** Check if a bytes32 hash is non-zero. */
function isNonZeroHash(hash: string): boolean {
  return (
    hash !== "0x0000000000000000000000000000000000000000000000000000000000000000" && hash !== "0x"
  );
}

/**
 * Parse event details string to extract an optional [YYYY-MM-DD] date prefix.
 * Returns the event date (if any) and the remaining text.
 */
function parseEventDetails(details: string): { eventDate: string | null; text: string } {
  const match = details.match(/^\[(\d{4}-\d{2}-\d{2})\]\s*(.*)$/);
  if (match) {
    return { eventDate: match[1] ?? null, text: match[2] ?? "" };
  }
  return { eventDate: null, text: details };
}

/** Format a YYYY-MM-DD date string to a human-readable locale date. */
function formatEventDate(dateString: string): string {
  const date = new Date(`${dateString}T00:00:00`);
  return date.toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

/**
 * Load lifecycle events from on-chain.
 */
async function loadEvents(): Promise<void> {
  isLoadingEvents.value = true;
  eventsError.value = null;

  try {
    lifecycleEvents.value = await fetchEvents(tokenAddress.value);
  } catch (error: unknown) {
    eventsError.value = error instanceof Error ? error.message : "Failed to load lifecycle events.";
  } finally {
    isLoadingEvents.value = false;
  }
}

/**
 * Handle recording a new lifecycle event.
 */
async function handleRecordEvent(): Promise<void> {
  // Validate required date for event types that need one
  if (eventTypeDateConfig.value.required && !newEventDate.value) {
    return;
  }

  // Compose details string: prepend date as [YYYY-MM-DD] if provided
  const datePart = newEventDate.value ? `[${newEventDate.value}]` : "";
  const textPart = newEventDetails.value.trim();
  const composedDetails = datePart && textPart ? `${datePart} ${textPart}` : datePart || textPart;

  const success = await submitLifecycleEvent(
    tokenAddress.value,
    newEventType.value,
    newEventDocHash.value.trim(),
    composedDetails,
  );

  if (success) {
    newEventDocHash.value = "";
    newEventDetails.value = "";
    newEventDate.value = "";
    await loadEvents();
  }
}

/**
 * Open event detail modal.
 */
function openEventDetail(event: LifecycleEvent): void {
  selectedEvent.value = event;
  showEventDetail.value = true;
}

const uploadStepLabel = computed(() => {
  switch (uploadStep.value) {
    case "hashing":
      return "Computing document hash…";
    case "uploading":
      return "Uploading file to secure storage…";
    case "pinning":
      return "Pinning metadata to IPFS…";
    case "anchoring":
      return "Anchoring hash on-chain — please confirm in your wallet…";
    case "done":
      return "Report anchored successfully!";
    case "error":
      return uploadError.value ?? "An error occurred.";
    default:
      return "";
  }
});

function formatFileSize(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function formatTimestamp(timestamp: bigint): string {
  if (timestamp === 0n) return "—";
  return new Date(Number(timestamp) * 1000).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

function truncateHash(hash: string): string {
  return `${hash.slice(0, 10)}…${hash.slice(-8)}`;
}

// ── Formatting helpers ─────────────────────────────────────────────────

function formatSupply(value: bigint): string {
  return Number(formatUnits(value, 18)).toLocaleString();
}

function formatNominalValue(euroCents: bigint): string {
  return `€${(Number(euroCents) / 100).toLocaleString()}`;
}

function formatCouponRate(basisPoints: bigint): string {
  return `${(Number(basisPoints) / 100).toFixed(2)}%`;
}

function formatFrequency(frequency: bigint): string {
  const map: Record<number, string> = {
    1: "Annual",
    2: "Semi-annual",
    4: "Quarterly",
    12: "Monthly",
  };
  return map[Number(frequency)] ?? `${frequency}×/year`;
}

function formatDate(timestamp: bigint): string {
  if (timestamp === 0n) return "—";
  return new Date(Number(timestamp) * 1000).toLocaleDateString("en-GB", {
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

function formatTokenAmount(value: bigint): string {
  return Number(formatUnits(value, 18)).toLocaleString();
}

function stageBadge(stage: string): {
  label: string;
  color: "primary" | "success" | "warning";
  icon: string;
} {
  switch (stage) {
    case "ACTIVE":
      return { label: "Active", color: "success", icon: "i-lucide-activity" };
    case "MATURED":
      return { label: "Matured", color: "warning", icon: "i-lucide-calendar-check" };
    default:
      return { label: "Issued", color: "primary", icon: "i-lucide-badge-check" };
  }
}
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-10">
    <!-- Back link -->
    <NuxtLink
      to="/bonds"
      class="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors mb-6"
    >
      <UIcon name="i-lucide-arrow-left" class="size-4" />
      Back to Securities
    </NuxtLink>

    <!-- Loading -->
    <div v-if="isLoading" class="flex items-center justify-center py-20">
      <div class="text-center space-y-3">
        <UIcon name="i-lucide-loader-2" class="size-8 text-primary-500 animate-spin mx-auto" />
        <p class="text-sm text-muted">Loading security data…</p>
      </div>
    </div>

    <!-- Error -->
    <UAlert
      v-else-if="loadError"
      icon="i-lucide-alert-circle"
      color="error"
      variant="subtle"
      :title="loadError"
    >
      <template #actions>
        <UButton label="Retry" variant="outline" size="sm" @click="loadBond" />
      </template>
    </UAlert>

    <!-- Read-only notice for non-owners -->
    <UAlert
      v-else-if="bond && !isOwner && isAuthenticated"
      icon="i-lucide-eye"
      color="info"
      variant="subtle"
      title="Viewing in read-only mode"
      class="mb-6"
    >
      <template #description>
        <p class="text-sm">
          This security is managed by {{ truncateAddress(bond.owner) }}.
        </p>
      </template>
    </UAlert>

    <!-- Bond header -->
    <template v-if="bond">
      <div class="flex items-start justify-between mb-8">
        <div>
          <div class="flex items-center gap-3 mb-1">
            <h1 class="text-3xl font-bold tracking-tight">{{ bond.name }}</h1>
            <UBadge
              :label="stageBadge(bond.stage).label"
              :color="stageBadge(bond.stage).color"
              :icon="stageBadge(bond.stage).icon"
              variant="subtle"
            />
            <UBadge
              v-if="bond.paused"
              label="Paused"
              color="warning"
              icon="i-lucide-pause-circle"
              variant="subtle"
            />
          </div>
          <p class="text-muted font-mono text-sm">{{ bond.symbol }}</p>
        </div>

        <NuxtLink
          :to="`${chainConfig.blockExplorerUrl}/address/${bond.tokenAddress}`"
          target="_blank"
          class="shrink-0"
        >
          <UButton
            label="View on Snowtrace"
            icon="i-lucide-external-link"
            variant="outline"
            size="sm"
            trailing
          />
        </NuxtLink>
      </div>

      <!-- Tabs -->
      <UTabs
        :items="tabItems"
        v-model="activeTab"
        class="mb-6"
      />

      <!-- Tab: Overview -->
      <div v-if="activeTab === 'overview'" class="space-y-6">
        <!-- Key metrics -->
        <div class="grid grid-cols-2 md:grid-cols-4 gap-4">
          <UCard>
            <div class="text-center">
              <p class="text-xs text-muted uppercase tracking-wide mb-1">Nominal Value</p>
              <p class="text-lg font-bold">{{ formatNominalValue(bond.metadata.nominalValue) }}</p>
            </div>
          </UCard>
          <UCard>
            <div class="text-center">
              <p class="text-xs text-muted uppercase tracking-wide mb-1">Coupon Rate</p>
              <p class="text-lg font-bold">{{ formatCouponRate(bond.metadata.couponRate) }}</p>
            </div>
          </UCard>
          <UCard>
            <div class="text-center">
              <p class="text-xs text-muted uppercase tracking-wide mb-1">Supply</p>
              <p class="text-lg font-bold">{{ formatSupply(bond.totalSupply) }}</p>
              <p class="text-xs text-muted">of {{ formatSupply(bond.maxSupply) }}</p>
            </div>
          </UCard>
          <UCard>
            <div class="text-center">
              <p class="text-xs text-muted uppercase tracking-wide mb-1">Frequency</p>
              <p class="text-lg font-bold">{{ formatFrequency(bond.metadata.couponFrequency) }}</p>
            </div>
          </UCard>
        </div>

        <!-- Detail cards -->
        <div class="grid grid-cols-1 md:grid-cols-2 gap-6">
          <!-- Token Information -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-coins" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Token Information</h3>
              </div>
            </template>
            <dl class="space-y-3 text-sm">
              <div class="flex justify-between">
                <dt class="text-muted">Name</dt>
                <dd class="font-medium">{{ bond.name }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Symbol</dt>
                <dd class="font-medium font-mono">{{ bond.symbol }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Decimals</dt>
                <dd class="font-medium">18</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Max Supply</dt>
                <dd class="font-medium">{{ formatSupply(bond.maxSupply) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Total Supply</dt>
                <dd class="font-medium">{{ formatSupply(bond.totalSupply) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Paused</dt>
                <dd class="font-medium" :class="bond.paused ? 'text-amber-600' : 'text-green-rebond-600'">
                  {{ bond.paused ? "Yes" : "No" }}
                </dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Engagement</dt>
                <dd class="font-medium text-green-rebond-600">✓ Accepted</dd>
              </div>
            </dl>
          </UCard>

          <!-- Security Terms -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-file-text" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Security Terms</h3>
              </div>
            </template>
            <dl class="space-y-3 text-sm">
              <div class="flex justify-between">
                <dt class="text-muted">Nominal Value</dt>
                <dd class="font-medium">{{ formatNominalValue(bond.metadata.nominalValue) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Coupon Rate</dt>
                <dd class="font-medium">{{ formatCouponRate(bond.metadata.couponRate) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Coupon Frequency</dt>
                <dd class="font-medium">{{ formatFrequency(bond.metadata.couponFrequency) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Issuance Date</dt>
                <dd class="font-medium">{{ formatDate(bond.metadata.issuanceDate) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Maturity Date</dt>
                <dd class="font-medium">{{ formatDate(bond.metadata.maturityDate) }}</dd>
              </div>
            </dl>
          </UCard>
        </div>

        <!-- Contract details -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-link" class="size-5 text-primary-600" />
              <h3 class="font-semibold">Contract Details</h3>
            </div>
          </template>
          <dl class="space-y-3 text-sm">
            <div class="flex justify-between items-center">
              <dt class="text-muted">Contract Address</dt>
              <dd class="flex items-center gap-2">
                <span class="font-mono text-xs">{{ bond.tokenAddress }}</span>
                <NuxtLink
                  :to="`${chainConfig.blockExplorerUrl}/address/${bond.tokenAddress}`"
                  target="_blank"
                >
                  <UButton icon="i-lucide-external-link" variant="ghost" size="xs" />
                </NuxtLink>
              </dd>
            </div>
            <div class="flex justify-between items-center">
              <dt class="text-muted">Owner (Issuer)</dt>
              <dd class="flex items-center gap-2">
                <span class="font-mono text-xs">{{ bond.owner }}</span>
                <NuxtLink
                  :to="`${chainConfig.blockExplorerUrl}/address/${bond.owner}`"
                  target="_blank"
                >
                  <UButton icon="i-lucide-external-link" variant="ghost" size="xs" />
                </NuxtLink>
              </dd>
            </div>
            <div class="flex justify-between">
              <dt class="text-muted">Network</dt>
              <dd class="font-medium">{{ chainConfig.name }}</dd>
            </div>
          </dl>
        </UCard>
      </div>

      <!-- Tab: Investors (E05) -->
      <div v-else-if="activeTab === 'investors'" class="space-y-6">

        <!-- Supply overview (E05-05) -->
        <UCard>
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-bar-chart-3" class="size-5 text-primary-600" />
              <h3 class="font-semibold">Supply Overview</h3>
            </div>
          </template>

          <div v-if="isLoadingInvestors && !supplyInfo" class="flex justify-center py-6">
            <UIcon name="i-lucide-loader-2" class="size-5 text-primary-500 animate-spin" />
          </div>

          <div v-else-if="supplyInfo" class="space-y-4">
            <div class="flex items-end justify-between text-sm mb-1">
              <span class="text-muted">Minted Supply</span>
              <span class="font-medium">
                {{ formatTokenAmount(supplyInfo.totalSupply) }}
                / {{ formatTokenAmount(supplyInfo.maxSupply) }} tokens
              </span>
            </div>
            <UProgress
              v-if="supplyProgress > 0"
              :value="supplyProgress"
              color="primary"
              size="md"
            />
            <div class="grid grid-cols-3 gap-4 pt-2">
              <div class="text-center">
                <p class="text-xs text-muted uppercase tracking-wide">Total Supply</p>
                <p class="text-lg font-bold">{{ formatTokenAmount(supplyInfo.totalSupply) }}</p>
              </div>
              <div class="text-center">
                <p class="text-xs text-muted uppercase tracking-wide">Remaining</p>
                <p class="text-lg font-bold">{{ formatTokenAmount(supplyInfo.remainingSupply) }}</p>
              </div>
              <div class="text-center">
                <p class="text-xs text-muted uppercase tracking-wide">Token Holders</p>
                <p class="text-lg font-bold">{{ supplyInfo.holderCount }}</p>
              </div>
            </div>
          </div>
        </UCard>

        <!-- Add investor form (E05-01) -->
        <UCard v-if="isOwner">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-user-plus" class="size-5 text-primary-600" />
              <h3 class="font-semibold">Add Investor to Whitelist</h3>
            </div>
          </template>

          <form class="space-y-4" @submit.prevent="handleAddInvestor">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <UFormField label="Ethereum Address" required>
                <UInput
                  v-model="newInvestorAddress"
                  placeholder="0x…"
                  icon="i-lucide-wallet"
                  class="font-mono"
                />
              </UFormField>
              <UFormField label="Label (optional)">
                <UInput
                  v-model="newInvestorLabel"
                  placeholder="e.g. Fund Alpha, Investor #3"
                  icon="i-lucide-tag"
                />
              </UFormField>
            </div>

            <UAlert
              v-if="addressValidationError"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-circle"
              :title="addressValidationError"
              class="text-sm"
            />

            <!-- Transaction status feedback -->
            <UAlert
              v-if="transactionStatus === 'pending'"
              color="info"
              variant="subtle"
              icon="i-lucide-loader-2"
              title="Please confirm the transaction in your wallet…"
            />
            <UAlert
              v-if="transactionStatus === 'confirming'"
              color="info"
              variant="subtle"
              icon="i-lucide-loader-2"
              title="Waiting for on-chain confirmation…"
            />
            <UAlert
              v-if="transactionStatus === 'confirmed' && activeTab === 'investors'"
              color="success"
              variant="subtle"
              icon="i-lucide-check-circle"
              title="Transaction confirmed successfully."
            />
            <UAlert
              v-if="transactionStatus === 'error' && transactionError"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-circle"
              :title="transactionError"
            />

            <div class="flex justify-end">
              <UButton
                type="submit"
                label="Add to Whitelist"
                icon="i-lucide-plus"
                :loading="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                :disabled="transactionStatus === 'pending' || transactionStatus === 'confirming'"
              />
            </div>
          </form>
        </UCard>

        <!-- Investor list (E05-03) -->
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-users" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Investor Registry</h3>
              </div>
              <div class="flex items-center gap-3">
                <UBadge
                  :label="`${whitelistedCount} whitelisted`"
                  color="primary"
                  variant="subtle"
                />
                <UButton
                  icon="i-lucide-refresh-cw"
                  variant="ghost"
                  size="xs"
                  :loading="isLoadingInvestors"
                  @click="loadInvestors"
                />
              </div>
            </div>
          </template>

          <div v-if="isLoadingInvestors && investors.length === 0" class="flex justify-center py-12">
            <div class="text-center space-y-3">
              <UIcon name="i-lucide-loader-2" class="size-6 text-primary-500 animate-spin mx-auto" />
              <p class="text-sm text-muted">Loading investor data from chain…</p>
            </div>
          </div>

          <UAlert
            v-else-if="investorsError"
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :title="investorsError"
          >
            <template #actions>
              <UButton label="Retry" variant="outline" size="sm" @click="loadInvestors" />
            </template>
          </UAlert>

          <div v-else-if="investors.length === 0" class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-users" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">No Investors Yet</h3>
            <p class="text-sm text-muted max-w-md">
              Add investor addresses to the whitelist above to authorise them to receive security tokens.
            </p>
          </div>

          <div v-else class="overflow-x-auto">
            <table class="w-full text-sm">
              <thead>
                <tr class="border-b border-gray-200 dark:border-gray-700">
                  <th class="text-left py-3 px-3 font-medium text-muted">Address</th>
                  <th class="text-left py-3 px-3 font-medium text-muted">Label</th>
                  <th class="text-center py-3 px-3 font-medium text-muted">Status</th>
                  <th class="text-right py-3 px-3 font-medium text-muted">Balance</th>
                  <th v-if="isOwner" class="text-right py-3 px-3 font-medium text-muted">Actions</th>
                </tr>
              </thead>
              <tbody>
                <tr
                  v-for="investor in investors"
                  :key="investor.address"
                  class="border-b border-gray-100 dark:border-gray-800 hover:bg-gray-50 dark:hover:bg-gray-800/50 transition-colors"
                >
                  <td class="py-3 px-3">
                    <NuxtLink
                      :to="`${chainConfig.blockExplorerUrl}/address/${investor.address}`"
                      target="_blank"
                      class="font-mono text-xs hover:text-primary-600 transition-colors inline-flex items-center gap-1"
                    >
                      {{ truncateAddress(investor.address) }}
                      <UIcon name="i-lucide-external-link" class="size-3" />
                    </NuxtLink>
                  </td>
                  <td class="py-3 px-3 text-muted">
                    {{ investor.label || "—" }}
                  </td>
                  <td class="py-3 px-3 text-center">
                    <UBadge
                      v-if="investor.isWhitelisted"
                      label="Whitelisted"
                      color="success"
                      variant="subtle"
                      size="xs"
                    />
                    <UBadge
                      v-else
                      label="Removed"
                      color="neutral"
                      variant="subtle"
                      size="xs"
                    />
                  </td>
                  <td class="py-3 px-3 text-right font-mono text-xs">
                    {{ formatTokenAmount(investor.balance) }}
                  </td>
                  <td v-if="isOwner" class="py-3 px-3 text-right">
                    <div class="flex items-center justify-end gap-1">
                      <UButton
                        v-if="investor.isWhitelisted"
                        label="Mint"
                        icon="i-lucide-coins"
                        variant="soft"
                        size="xs"
                        @click="openMintModal(investor)"
                      />
                      <UButton
                        v-if="investor.isWhitelisted"
                        icon="i-lucide-user-minus"
                        variant="soft"
                        color="error"
                        size="xs"
                        @click="promptRemoveInvestor(investor)"
                      />
                    </div>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>
        </UCard>

        <!-- Remove confirmation modal (E05-02) -->
        <UModal v-model:open="showRemoveModal">
          <template #content>
            <UCard>
              <template #header>
                <div class="flex items-center gap-2">
                  <UIcon name="i-lucide-alert-triangle" class="size-5 text-amber-500" />
                  <h3 class="font-semibold">Remove from Whitelist</h3>
                </div>
              </template>

              <p class="text-sm text-muted mb-4">
                Are you sure you want to remove this address from the whitelist?
                This address will no longer be able to receive token transfers.
              </p>

              <div v-if="investorToRemove" class="bg-gray-50 dark:bg-gray-800 rounded-lg p-3 mb-4">
                <p class="font-mono text-xs break-all">{{ investorToRemove.address }}</p>
                <p v-if="investorToRemove.label" class="text-sm text-muted mt-1">
                  {{ investorToRemove.label }}
                </p>
                <p v-if="investorToRemove.balance > 0n" class="text-sm text-amber-600 mt-1">
                  ⚠ This address holds {{ formatTokenAmount(investorToRemove.balance) }} tokens
                </p>
              </div>

              <UAlert
                v-if="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                color="info"
                variant="subtle"
                icon="i-lucide-loader-2"
                :title="transactionStatus === 'pending' ? 'Confirm in wallet…' : 'Waiting for confirmation…'"
                class="mb-4"
              />

              <UAlert
                v-if="transactionStatus === 'error' && transactionError"
                color="error"
                variant="subtle"
                icon="i-lucide-alert-circle"
                :title="transactionError"
                class="mb-4"
              />

              <div class="flex justify-end gap-2">
                <UButton
                  label="Cancel"
                  variant="outline"
                  @click="showRemoveModal = false"
                />
                <UButton
                  label="Remove"
                  color="error"
                  icon="i-lucide-user-minus"
                  :loading="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                  :disabled="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                  @click="confirmRemoveInvestor"
                />
              </div>
            </UCard>
          </template>
        </UModal>

        <!-- Mint modal (E05-04) -->
        <UModal v-model:open="showMintModal">
          <template #content>
            <UCard>
              <template #header>
                <div class="flex items-center gap-2">
                  <UIcon name="i-lucide-coins" class="size-5 text-primary-600" />
                  <h3 class="font-semibold">Mint Tokens</h3>
                </div>
              </template>

              <div v-if="mintRecipient" class="space-y-4">
                <div>
                  <p class="text-xs text-muted uppercase tracking-wide mb-1">Recipient</p>
                  <p class="font-mono text-xs break-all">{{ mintRecipient.address }}</p>
                  <p v-if="mintRecipient.label" class="text-sm text-muted">
                    {{ mintRecipient.label }}
                  </p>
                </div>

                <div>
                  <p class="text-xs text-muted uppercase tracking-wide mb-1">Current Balance</p>
                  <p class="font-medium">{{ formatTokenAmount(mintRecipient.balance) }} tokens</p>
                </div>

                <div v-if="supplyInfo">
                  <p class="text-xs text-muted uppercase tracking-wide mb-1">Available to Mint</p>
                  <p class="font-medium">{{ formatTokenAmount(supplyInfo.remainingSupply) }} tokens</p>
                </div>

                <UFormField label="Amount to Mint" required>
                  <UInput
                    v-model="mintAmount"
                    type="number"
                    placeholder="e.g. 1000"
                    icon="i-lucide-hash"
                    step="any"
                    min="0"
                  />
                </UFormField>

                <UAlert
                  v-if="mintAmountError"
                  color="error"
                  variant="subtle"
                  icon="i-lucide-alert-circle"
                  :title="mintAmountError"
                />

                <UAlert
                  v-if="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                  color="info"
                  variant="subtle"
                  icon="i-lucide-loader-2"
                  :title="transactionStatus === 'pending' ? 'Confirm in wallet…' : 'Waiting for confirmation…'"
                />

                <UAlert
                  v-if="transactionStatus === 'error' && transactionError"
                  color="error"
                  variant="subtle"
                  icon="i-lucide-alert-circle"
                  :title="transactionError"
                />

                <div class="flex justify-end gap-2 pt-2">
                  <UButton
                    label="Cancel"
                    variant="outline"
                    @click="showMintModal = false"
                  />
                  <UButton
                    label="Mint Tokens"
                    icon="i-lucide-coins"
                    :loading="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                    :disabled="transactionStatus === 'pending' || transactionStatus === 'confirming'"
                    @click="handleMint"
                  />
                </div>
              </div>
            </UCard>
          </template>
        </UModal>
      </div>

      <!-- Tab: Reports (E06) -->
      <div v-else-if="activeTab === 'reports'" class="space-y-6">

        <!-- Upload form (E06-01 / E06-02) — owner only -->
        <UCard v-if="isOwner">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-upload" class="size-5 text-primary-600" />
              <h3 class="font-semibold">Publish Report</h3>
            </div>
          </template>

          <form class="space-y-4" @submit.prevent="handleUploadAndAnchor">
            <!-- Drag-and-drop zone -->
            <div
              class="border-2 border-dashed rounded-lg p-8 text-center transition-colors cursor-pointer"
              :class="isDragOver
                ? 'border-primary-500 bg-primary-50 dark:bg-primary-900/20'
                : 'border-gray-300 dark:border-gray-600 hover:border-primary-400'"
              @dragover="handleDragOver"
              @dragleave="handleDragLeave"
              @drop.prevent="handleDrop"
              @click="($refs.fileInput as HTMLInputElement)?.click()"
            >
              <input
                ref="fileInput"
                type="file"
                accept=".pdf,.doc,.docx,.xls,.xlsx,.csv,.json,.xml,.txt"
                class="hidden"
                @change="handleFileInput"
              />

              <div v-if="!reportFile">
                <UIcon name="i-lucide-cloud-upload" class="size-10 text-muted mx-auto mb-3" />
                <p class="text-sm font-medium mb-1">Drop a file here or click to browse</p>
                <p class="text-xs text-muted">PDF, DOCX, XLSX, CSV, JSON, XML — max 50 MB</p>
              </div>

              <div v-else class="flex items-center justify-center gap-3">
                <UIcon name="i-lucide-file-check" class="size-8 text-green-rebond-600" />
                <div class="text-left">
                  <p class="text-sm font-medium">{{ reportFile.name }}</p>
                  <p class="text-xs text-muted">{{ formatFileSize(reportFile.size) }}</p>
                </div>
                <UButton
                  icon="i-lucide-x"
                  variant="ghost"
                  size="xs"
                  @click.stop="reportFile = null; computedHash = null"
                />
              </div>
            </div>

            <!-- Hash preview -->
            <UAlert
              v-if="computedHash"
              color="info"
              variant="subtle"
              icon="i-lucide-hash"
              title="Document Hash (keccak256)"
            >
              <template #description>
                <p class="font-mono text-xs break-all mt-1">{{ computedHash }}</p>
              </template>
            </UAlert>

            <!-- Metadata fields -->
            <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
              <UFormField label="Report Name" required>
                <UInput
                  v-model="reportName"
                  placeholder="e.g. Annual Report 2025"
                  icon="i-lucide-file-text"
                />
              </UFormField>

              <UFormField label="Report Type" required>
                <USelect
                  v-model="reportType"
                  :items="reportTypeOptions"
                  icon="i-lucide-tag"
                />
              </UFormField>

              <UFormField label="Reporting Period" required>
                <UInput
                  v-model="reportingPeriod"
                  placeholder="e.g. Q1 2026, FY 2025"
                  icon="i-lucide-calendar"
                />
              </UFormField>
            </div>

            <!-- Upload progress -->
            <UAlert
              v-if="uploadStep !== 'idle' && uploadStep !== 'done' && uploadStep !== 'error'"
              color="info"
              variant="subtle"
              icon="i-lucide-loader-2"
              :title="uploadStepLabel"
            />

            <UAlert
              v-if="uploadStep === 'done'"
              color="success"
              variant="subtle"
              icon="i-lucide-check-circle"
              title="Report anchored on-chain successfully!"
            />

            <UAlert
              v-if="uploadStep === 'error' && uploadError"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-circle"
              :title="uploadError"
            />

            <div class="flex justify-end">
              <UButton
                type="submit"
                label="Upload & Anchor On-Chain"
                icon="i-lucide-anchor"
                :loading="isUploading"
                :disabled="isUploading || !reportFile || !reportName.trim() || !reportingPeriod.trim()"
              />
            </div>
          </form>
        </UCard>

        <!-- Report list (E06-04) -->
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-file-text" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Published Reports</h3>
              </div>
              <div class="flex items-center gap-3">
                <UBadge
                  v-if="reports.length > 0"
                  :label="`${reports.length} report${reports.length > 1 ? 's' : ''}`"
                  color="primary"
                  variant="subtle"
                />
                <UButton
                  icon="i-lucide-refresh-cw"
                  variant="ghost"
                  size="xs"
                  :loading="isLoadingReports"
                  @click="loadReports"
                />
              </div>
            </div>
          </template>

          <div v-if="isLoadingReports && reports.length === 0" class="flex justify-center py-12">
            <div class="text-center space-y-3">
              <UIcon name="i-lucide-loader-2" class="size-6 text-primary-500 animate-spin mx-auto" />
              <p class="text-sm text-muted">Loading reports from chain…</p>
            </div>
          </div>

          <UAlert
            v-else-if="reportsError"
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :title="reportsError"
          >
            <template #actions>
              <UButton label="Retry" variant="outline" size="sm" @click="loadReports" />
            </template>
          </UAlert>

          <div v-else-if="reports.length === 0" class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-file-text" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">No Reports Published</h3>
            <p class="text-sm text-muted max-w-md">
              {{ isOwner
                ? "Upload a report above to anchor its integrity hash on-chain."
                : "No reports have been published for this security yet."
              }}
            </p>
          </div>

          <div v-else class="space-y-4">
            <div
              v-for="report in reports"
              :key="report.docHash"
              class="border border-gray-200 dark:border-gray-700 rounded-lg p-4 space-y-3"
            >
              <!-- Report header -->
              <div class="flex items-start justify-between">
                <div>
                  <h4 class="font-semibold text-sm">
                    {{ report.name ?? "Untitled Report" }}
                  </h4>
                  <div class="flex items-center gap-2 mt-1">
                    <UBadge
                      v-if="report.reportType"
                      :label="report.reportType"
                      color="primary"
                      variant="subtle"
                      size="xs"
                    />
                    <span v-if="report.reportingPeriod" class="text-xs text-muted">
                      {{ report.reportingPeriod }}
                    </span>
                  </div>
                </div>
                <div class="flex items-center gap-1">
                  <UButton
                    v-if="report.fileKey"
                    icon="i-lucide-download"
                    variant="soft"
                    size="xs"
                    label="Download"
                    @click="handleDownload(report)"
                  />
                  <UButton
                    v-if="report.fileKey"
                    icon="i-lucide-shield-check"
                    variant="soft"
                    size="xs"
                    label="Verify"
                    :loading="verifyingHash === report.docHash"
                    :disabled="verifyingHash === report.docHash"
                    @click="handleVerify(report)"
                  />
                </div>
              </div>

              <!-- Anchor details -->
              <dl class="grid grid-cols-2 md:grid-cols-4 gap-2 text-xs">
                <div>
                  <dt class="text-muted">Anchored</dt>
                  <dd class="font-medium">{{ formatTimestamp(report.timestamp) }}</dd>
                </div>
                <div>
                  <dt class="text-muted">Document Hash</dt>
                  <dd class="font-mono">{{ truncateHash(report.docHash) }}</dd>
                </div>
                <div>
                  <dt class="text-muted">Anchored By</dt>
                  <dd class="font-mono">{{ truncateAddress(report.actor) }}</dd>
                </div>
                <div>
                  <dt class="text-muted">Metadata</dt>
                  <dd>
                    <NuxtLink
                      v-if="report.metadataURI.startsWith('ipfs://')"
                      :to="`https://gateway.pinata.cloud/ipfs/${report.metadataURI.replace('ipfs://', '')}`"
                      target="_blank"
                      class="text-primary-600 hover:underline inline-flex items-center gap-0.5"
                    >
                      IPFS <UIcon name="i-lucide-external-link" class="size-3" />
                    </NuxtLink>
                    <span v-else class="text-muted">—</span>
                  </dd>
                </div>
              </dl>

              <!-- Verification result (E06-03) -->
              <UAlert
                v-if="verificationResults.get(report.docHash)?.verified"
                color="success"
                variant="subtle"
                icon="i-lucide-check-circle"
                title="✅ Integrity verified"
              >
                <template #description>
                  <p class="text-xs">
                    The downloaded file's keccak256 hash matches the on-chain anchor.
                    Anchored on {{ formatTimestamp(verificationResults.get(report.docHash)!.anchorTimestamp ?? 0n) }}
                    by {{ truncateAddress(verificationResults.get(report.docHash)!.anchorActor ?? '0x0') }}.
                  </p>
                </template>
              </UAlert>
              <UAlert
                v-else-if="verificationResults.has(report.docHash) && !verificationResults.get(report.docHash)?.verified"
                color="warning"
                variant="subtle"
                icon="i-lucide-alert-triangle"
                title="⚠️ Hash mismatch"
              >
                <template #description>
                  <p class="text-xs">
                    The downloaded file does not match the on-chain anchor hash.
                    This may indicate the file has been modified.
                  </p>
                  <div class="mt-1 font-mono text-xs space-y-0.5">
                    <p>Expected: {{ truncateHash(report.docHash) }}</p>
                    <p>Computed: {{ truncateHash(verificationResults.get(report.docHash)!.computedHash) }}</p>
                  </div>
                </template>
              </UAlert>
            </div>
          </div>
        </UCard>
      </div>

      <!-- Tab: Timeline (E07) -->
      <div v-else-if="activeTab === 'timeline'" class="space-y-6">

        <!-- Record event form (owner only) -->
        <UCard v-if="isOwner">
          <template #header>
            <div class="flex items-center gap-2">
              <UIcon name="i-lucide-plus-circle" class="size-5 text-primary-600" />
              <h3 class="font-semibold">Record Lifecycle Event</h3>
            </div>
          </template>

          <form class="space-y-4" @submit.prevent="handleRecordEvent">
            <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
              <UFormField label="Event Type" required>
                <USelect
                  v-model="newEventType"
                  :items="manualEventTypes"
                  value-key="value"
                  icon="i-lucide-tag"
                />
              </UFormField>

              <UFormField
                v-if="eventTypeDateConfig.show"
                :label="eventTypeDateConfig.label"
                :required="eventTypeDateConfig.required"
              >
                <UInput
                  v-model="newEventDate"
                  type="date"
                  icon="i-lucide-calendar"
                  :placeholder="eventTypeDateConfig.placeholder"
                />
              </UFormField>

              <UFormField label="Document Hash (optional)">
                <UInput
                  v-model="newEventDocHash"
                  placeholder="0x… (bytes32)"
                  icon="i-lucide-hash"
                  class="font-mono"
                />
              </UFormField>

              <UFormField label="Details">
                <UInput
                  v-model="newEventDetails"
                  placeholder="e.g. Q2 2026 semi-annual coupon"
                  icon="i-lucide-text"
                />
              </UFormField>
            </div>

            <!-- Transaction status feedback -->
            <UAlert
              v-if="timelineTxStatus === 'pending'"
              color="info"
              variant="subtle"
              icon="i-lucide-loader-2"
              title="Please confirm the transaction in your wallet…"
            />
            <UAlert
              v-if="timelineTxStatus === 'confirming'"
              color="info"
              variant="subtle"
              icon="i-lucide-loader-2"
              title="Waiting for on-chain confirmation…"
            />
            <UAlert
              v-if="timelineTxStatus === 'confirmed'"
              color="success"
              variant="subtle"
              icon="i-lucide-check-circle"
              title="Lifecycle event recorded successfully."
            />
            <UAlert
              v-if="timelineTxStatus === 'error' && timelineTxError"
              color="error"
              variant="subtle"
              icon="i-lucide-alert-circle"
              :title="timelineTxError"
            />

            <div class="flex justify-end">
              <UButton
                type="submit"
                label="Record Event"
                icon="i-lucide-plus"
                :loading="timelineTxStatus === 'pending' || timelineTxStatus === 'confirming'"
                :disabled="timelineTxStatus === 'pending' || timelineTxStatus === 'confirming'"
              />
            </div>
          </form>
        </UCard>

        <!-- Event timeline -->
        <UCard>
          <template #header>
            <div class="flex items-center justify-between">
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-clock" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Lifecycle Timeline</h3>
              </div>
              <div class="flex items-center gap-3">
                <UBadge
                  v-if="lifecycleEvents.length > 0"
                  :label="`${lifecycleEvents.length} event${lifecycleEvents.length > 1 ? 's' : ''}`"
                  color="primary"
                  variant="subtle"
                />
                <UButton
                  icon="i-lucide-refresh-cw"
                  variant="ghost"
                  size="xs"
                  :loading="isLoadingEvents"
                  @click="loadEvents"
                />
              </div>
            </div>
          </template>

          <!-- Loading -->
          <div v-if="isLoadingEvents && lifecycleEvents.length === 0" class="flex justify-center py-12">
            <div class="text-center space-y-3">
              <UIcon name="i-lucide-loader-2" class="size-6 text-primary-500 animate-spin mx-auto" />
              <p class="text-sm text-muted">Loading lifecycle events from chain…</p>
            </div>
          </div>

          <!-- Error -->
          <UAlert
            v-else-if="eventsError"
            color="error"
            variant="subtle"
            icon="i-lucide-alert-circle"
            :title="eventsError"
          >
            <template #actions>
              <UButton label="Retry" variant="outline" size="sm" @click="loadEvents" />
            </template>
          </UAlert>

          <!-- Empty state -->
          <div v-else-if="lifecycleEvents.length === 0" class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-clock" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">No Lifecycle Events</h3>
            <p class="text-sm text-muted max-w-md">
              {{ isOwner
                ? "Record lifecycle events above to build the security's audit trail."
                : "No lifecycle events have been recorded for this security yet."
              }}
            </p>
          </div>

          <!-- Timeline list -->
          <div v-else class="relative">
            <!-- Vertical line -->
            <div class="absolute left-5 top-0 bottom-0 w-px bg-gray-200 dark:bg-gray-700" />

            <div class="space-y-6">
              <div
                v-for="event in lifecycleEvents"
                :key="event.index"
                class="relative flex items-start gap-4 cursor-pointer group"
                @click="openEventDetail(event)"
              >
                <!-- Timeline dot -->
                <div
                  class="relative z-10 flex-shrink-0 size-10 rounded-full flex items-center justify-center border-2 transition-colors"
                  :class="[
                    getEventColor(event.eventType) === 'success' ? 'bg-green-100 border-green-500 dark:bg-green-900/30 dark:border-green-400' : '',
                    getEventColor(event.eventType) === 'info' ? 'bg-blue-100 border-blue-500 dark:bg-blue-900/30 dark:border-blue-400' : '',
                    getEventColor(event.eventType) === 'warning' ? 'bg-amber-100 border-amber-500 dark:bg-amber-900/30 dark:border-amber-400' : '',
                    getEventColor(event.eventType) === 'primary' ? 'bg-primary-100 border-primary-500 dark:bg-primary-900/30 dark:border-primary-400' : '',
                    getEventColor(event.eventType) === 'neutral' ? 'bg-gray-100 border-gray-400 dark:bg-gray-800 dark:border-gray-500' : '',
                  ]"
                >
                  <UIcon
                    :name="getEventIcon(event.eventType)"
                    class="size-5"
                    :class="[
                      getEventColor(event.eventType) === 'success' ? 'text-green-600 dark:text-green-400' : '',
                      getEventColor(event.eventType) === 'info' ? 'text-blue-600 dark:text-blue-400' : '',
                      getEventColor(event.eventType) === 'warning' ? 'text-amber-600 dark:text-amber-400' : '',
                      getEventColor(event.eventType) === 'primary' ? 'text-primary-600 dark:text-primary-400' : '',
                      getEventColor(event.eventType) === 'neutral' ? 'text-gray-500 dark:text-gray-400' : '',
                    ]"
                  />
                </div>

                <!-- Event content -->
                <div class="flex-1 min-w-0 pb-2 group-hover:bg-gray-50 dark:group-hover:bg-gray-800/50 -mx-2 px-2 rounded-lg transition-colors">
                  <div class="flex items-center justify-between gap-2">
                    <div class="flex items-center gap-2">
                      <UBadge
                        :label="event.eventLabel"
                        :color="getEventColor(event.eventType) as 'success' | 'info' | 'warning' | 'primary' | 'neutral'"
                        variant="subtle"
                        size="sm"
                      />
                    </div>
                    <span class="text-xs text-muted shrink-0">
                      {{ formatTimestamp(event.timestamp) }}
                    </span>
                  </div>

                  <div class="mt-1.5 space-y-1">
                    <div v-if="parseEventDetails(event.details).eventDate" class="flex items-center gap-1.5 text-sm">
                      <UIcon name="i-lucide-calendar-clock" class="size-3.5 text-muted" />
                      <span class="font-medium">{{ formatEventDate(parseEventDetails(event.details).eventDate!) }}</span>
                    </div>
                    <p v-if="parseEventDetails(event.details).text" class="text-sm">
                      {{ parseEventDetails(event.details).text }}
                    </p>
                    <div class="flex items-center gap-3 text-xs text-muted">
                      <NuxtLink
                        :to="`${chainConfig.blockExplorerUrl}/address/${event.actor}`"
                        target="_blank"
                        class="font-mono hover:text-primary-600 transition-colors inline-flex items-center gap-0.5"
                        @click.stop
                      >
                        {{ truncateAddress(event.actor) }}
                        <UIcon name="i-lucide-external-link" class="size-3" />
                      </NuxtLink>
                      <span
                        v-if="isNonZeroHash(event.docHash)"
                        class="font-mono"
                      >
                        Doc: {{ truncateHash(event.docHash) }}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </UCard>

        <!-- Event detail modal -->
        <UModal v-model:open="showEventDetail">
          <template #content>
            <UCard v-if="selectedEvent">
              <template #header>
                <div class="flex items-center gap-2">
                  <UIcon :name="getEventIcon(selectedEvent.eventType)" class="size-5 text-primary-600" />
                  <h3 class="font-semibold">Event Details</h3>
                </div>
              </template>

              <dl class="space-y-4 text-sm">
                <div class="flex justify-between items-center">
                  <dt class="text-muted">Event Type</dt>
                  <dd>
                    <UBadge
                      :label="selectedEvent.eventLabel"
                      :color="getEventColor(selectedEvent.eventType) as 'success' | 'info' | 'warning' | 'primary' | 'neutral'"
                      variant="subtle"
                    />
                  </dd>
                </div>

                <div class="flex justify-between">
                  <dt class="text-muted">Timestamp</dt>
                  <dd class="font-medium">{{ formatTimestamp(selectedEvent.timestamp) }}</dd>
                </div>

                <div class="flex justify-between items-center">
                  <dt class="text-muted">Recorded By</dt>
                  <dd class="flex items-center gap-1">
                    <span class="font-mono text-xs">{{ truncateAddress(selectedEvent.actor) }}</span>
                    <NuxtLink
                      :to="`${chainConfig.blockExplorerUrl}/address/${selectedEvent.actor}`"
                      target="_blank"
                    >
                      <UButton icon="i-lucide-external-link" variant="ghost" size="xs" />
                    </NuxtLink>
                  </dd>
                </div>

                <div v-if="isNonZeroHash(selectedEvent.docHash)">
                  <dt class="text-muted mb-1">Document Hash</dt>
                  <dd class="font-mono text-xs break-all bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    {{ selectedEvent.docHash }}
                  </dd>
                </div>

                <div v-if="parseEventDetails(selectedEvent.details).eventDate" class="flex justify-between">
                  <dt class="text-muted">Event Date</dt>
                  <dd class="font-medium">{{ formatEventDate(parseEventDetails(selectedEvent.details).eventDate!) }}</dd>
                </div>

                <div v-if="parseEventDetails(selectedEvent.details).text">
                  <dt class="text-muted mb-1">Details</dt>
                  <dd class="bg-gray-50 dark:bg-gray-800 rounded-lg p-3">
                    {{ parseEventDetails(selectedEvent.details).text }}
                  </dd>
                </div>

                <div class="flex justify-between">
                  <dt class="text-muted">Event Index</dt>
                  <dd class="font-medium">#{{ selectedEvent.index }}</dd>
                </div>
              </dl>

              <div class="flex justify-end pt-4">
                <UButton
                  label="Close"
                  variant="outline"
                  @click="showEventDetail = false"
                />
              </div>
            </UCard>
          </template>
        </UModal>
      </div>
    </template>
  </div>
</template>
