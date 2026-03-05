<!--
  BondManagementPage — Individual bond management with tabbed interface (E04-05).

  Tabs:
    1. Overview — token info, bond terms, contract address, Snowtrace link
    2. Investors — whitelist management (placeholder for E05)
    3. Reports — reporting publication (placeholder for E06)
    4. Timeline — lifecycle events (placeholder for E07)

  Design direction: Institutional Fintech
    - Clean header with bond identity and stage badge
    - Tabbed layout for different management concerns
    - Snowtrace link for contract verification
    - Only accessible by the bond owner (issuer)
-->
<script setup lang="ts">
import { CHAIN_CONFIG } from "@rebond/shared";
import type { BondSummary } from "@rebond/shared";
import { formatUnits } from "viem";

definePageMeta({
  middleware: "auth",
});

const route = useRoute();
const { fetchBondSummary } = useBondFactory();
const { walletAddress } = useAuth();
const { network } = useSharedAddresses();

const chainConfig = computed(() => CHAIN_CONFIG[network]);
const tokenAddress = computed(() => route.params.address as `0x${string}`);

const bond = ref<BondSummary | null>(null);
const isLoading = ref(true);
const loadError = ref<string | null>(null);
const isOwner = computed(() => {
  if (!bond.value || !walletAddress.value) return false;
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

function stageBadge(stage: string): { label: string; color: "primary" | "success" | "warning"; icon: string } {
  switch (stage) {
    case "ACTIVE":
      return { label: "Active", color: "success", icon: "i-lucide-activity" };
    case "MATURED":
      return { label: "Matured", color: "warning", icon: "i-lucide-calendar-check" };
    default:
      return { label: "Issued", color: "primary", icon: "i-lucide-badge-check" };
  }
}

// ── Tab items ──────────────────────────────────────────────────────────

const activeTab = ref("overview");

const tabItems = [
  { label: "Overview", value: "overview", icon: "i-lucide-info" },
  { label: "Investors", value: "investors", icon: "i-lucide-users" },
  { label: "Reports", value: "reports", icon: "i-lucide-file-text" },
  { label: "Timeline", value: "timeline", icon: "i-lucide-clock" },
];
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-10">
    <!-- Back link -->
    <NuxtLink
      to="/bonds"
      class="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors mb-6"
    >
      <UIcon name="i-lucide-arrow-left" class="size-4" />
      Back to My Bonds
    </NuxtLink>

    <!-- Loading -->
    <div v-if="isLoading" class="flex items-center justify-center py-20">
      <div class="text-center space-y-3">
        <UIcon name="i-lucide-loader-2" class="size-8 text-primary-500 animate-spin mx-auto" />
        <p class="text-sm text-muted">Loading bond data…</p>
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

    <!-- Not owner warning -->
    <UAlert
      v-else-if="bond && !isOwner"
      icon="i-lucide-shield-alert"
      color="warning"
      variant="subtle"
      title="You are not the owner of this bond"
      class="mb-6"
    >
      <template #description>
        <p class="text-sm">
          Only the bond owner ({{ truncateAddress(bond.owner) }}) can perform management actions.
          You can view the bond data in read-only mode.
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

          <!-- Bond Terms -->
          <UCard>
            <template #header>
              <div class="flex items-center gap-2">
                <UIcon name="i-lucide-file-text" class="size-5 text-primary-600" />
                <h3 class="font-semibold">Bond Terms</h3>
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

      <!-- Tab: Investors (placeholder for E05) -->
      <div v-else-if="activeTab === 'investors'">
        <UCard>
          <div class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-users" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">Investor Whitelist</h3>
            <p class="text-sm text-muted max-w-md">
              Manage the investor whitelist for this bond. Add or remove addresses authorised
              to receive tokens. Coming in E05.
            </p>
          </div>
        </UCard>
      </div>

      <!-- Tab: Reports (placeholder for E06) -->
      <div v-else-if="activeTab === 'reports'">
        <UCard>
          <div class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-file-text" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">Reporting & Documents</h3>
            <p class="text-sm text-muted max-w-md">
              Publish structured reports and anchor document hashes on-chain for
              cryptographic integrity verification. Coming in E06.
            </p>
          </div>
        </UCard>
      </div>

      <!-- Tab: Timeline (placeholder for E07) -->
      <div v-else-if="activeTab === 'timeline'">
        <UCard>
          <div class="flex flex-col items-center justify-center py-12 text-center">
            <div class="size-12 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
              <UIcon name="i-lucide-clock" class="size-6 text-primary-600 dark:text-primary-400" />
            </div>
            <h3 class="text-lg font-semibold mb-2">Lifecycle Timeline</h3>
            <p class="text-sm text-muted max-w-md">
              View and record lifecycle events — issuance milestones, coupon schedules,
              payment confirmations, and maturity. Coming in E07.
            </p>
          </div>
        </UCard>
      </div>
    </template>
  </div>
</template>
