<!--
  SecurityDiscoveryPage — Public tokenized securities listing (E08-04).

  Displays a card grid of all securities tokenized via BondFactory.
  Accessible without authentication — data sourced from on-chain registry.
  Authenticated issuers see a "My Securities" filter toggle and a "Tokenize" CTA.

  Design direction: Institutional Fintech
    - Clean card grid with security name, symbol, supply, stage, issuer
    - Lifecycle stage badge on each card (E08-05)
    - Search/filter by name, symbol, or issuer address
    - Click to navigate to individual security page (/bonds/:address)
-->
<script setup lang="ts">
import { CHAIN_CONFIG } from "@rebond/shared";
import type { BondSummary } from "@rebond/shared";
import { formatUnits } from "viem";

const { walletAddress, isAuthenticated } = useAuth();
const { fetchAllBondSummaries } = useBondFactory();
const { network } = useSharedAddresses();

const chainConfig = computed(() => CHAIN_CONFIG[network]);

const allBonds = ref<BondSummary[]>([]);
const isLoading = ref(true);
const loadError = ref<string | null>(null);

/** When true, only show bonds owned by the connected issuer. */
const showMyBondsOnly = ref(false);

/** Search query for filtering bonds. */
const searchQuery = ref("");

/**
 * Filtered bond list: applies search + optional "My Bonds" filter.
 */
const filteredBonds = computed(() => {
  let result = allBonds.value;

  // "My Bonds" filter — only when authenticated
  if (showMyBondsOnly.value && walletAddress.value) {
    result = result.filter(
      (bond) => bond.owner.toLowerCase() === walletAddress.value?.toLowerCase(),
    );
  }

  // Search filter — match name, symbol, or issuer address
  const query = searchQuery.value.trim().toLowerCase();
  if (query.length > 0) {
    result = result.filter(
      (bond) =>
        bond.name.toLowerCase().includes(query) ||
        bond.symbol.toLowerCase().includes(query) ||
        bond.owner.toLowerCase().includes(query) ||
        bond.tokenAddress.toLowerCase().includes(query),
    );
  }

  return result;
});

/**
 * Load all bonds from on-chain registry.
 */
async function loadBonds(): Promise<void> {
  isLoading.value = true;
  loadError.value = null;

  try {
    allBonds.value = await fetchAllBondSummaries();
  } catch (error: unknown) {
    loadError.value = error instanceof Error ? error.message : "Failed to load bonds.";
  } finally {
    isLoading.value = false;
  }
}

onMounted(() => {
  loadBonds();
});

/**
 * Format supply for display.
 */
function formatSupply(value: bigint): string {
  return Number(formatUnits(value, 18)).toLocaleString();
}

/**
 * Stage badge configuration (E08-05).
 */
function stageBadge(stage: string): {
  label: string;
  color: "primary" | "success" | "warning" | "neutral";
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

/**
 * Format nominal value from euro-cents to euros.
 */
function formatNominalValue(euroCents: bigint): string {
  return `€${(Number(euroCents) / 100).toLocaleString()}`;
}

/**
 * Format coupon rate from basis points to percentage.
 */
function formatCouponRate(basisPoints: bigint): string {
  return `${(Number(basisPoints) / 100).toFixed(2)}%`;
}

/**
 * Truncate address for display.
 */
function truncateAddress(address: string): string {
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Check if a bond is owned by the connected wallet. */
function isOwnBond(bond: BondSummary): boolean {
  if (!walletAddress.value) return false;
  return bond.owner.toLowerCase() === walletAddress.value.toLowerCase();
}
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-10">
    <!-- Page header -->
    <div class="flex items-start justify-between mb-8 gap-4">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">Securities</h1>
        <p class="mt-1 text-muted">
          Explore tokenized securities on {{ chainConfig.name }}.
        </p>
      </div>
      <NuxtLink v-if="isAuthenticated" to="/bonds/create">
        <UButton
          label="Tokenize"
          icon="i-lucide-plus"
          color="primary"
          size="lg"
        />
      </NuxtLink>
    </div>

    <!-- Search & filter bar -->
    <div class="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 mb-6">
      <UInput
        v-model="searchQuery"
        placeholder="Search by name, symbol, or address…"
        icon="i-lucide-search"
        class="flex-1"
        size="md"
      />
      <UButton
        v-if="isAuthenticated"
        :label="showMyBondsOnly ? 'Show all' : 'My securities'"
        :icon="showMyBondsOnly ? 'i-lucide-globe' : 'i-lucide-user'"
        :variant="showMyBondsOnly ? 'solid' : 'outline'"
        :color="showMyBondsOnly ? 'primary' : 'neutral'"
        size="md"
        @click="showMyBondsOnly = !showMyBondsOnly"
      />
    </div>

    <!-- Loading state -->
    <div v-if="isLoading" class="flex items-center justify-center py-20">
      <div class="text-center space-y-3">
        <UIcon name="i-lucide-loader-2" class="size-8 text-primary-500 animate-spin mx-auto" />
        <p class="text-sm text-muted">Loading securities from the blockchain…</p>
      </div>
    </div>

    <!-- Error state -->
    <UAlert
      v-else-if="loadError"
      icon="i-lucide-alert-circle"
      color="error"
      variant="subtle"
      :title="loadError"
      class="mb-6"
    >
      <template #actions>
        <UButton label="Retry" variant="outline" size="sm" @click="loadBonds" />
      </template>
    </UAlert>

    <!-- Empty state — no bonds at all -->
    <div
      v-else-if="allBonds.length === 0"
      class="flex flex-col items-center justify-center py-20 text-center"
    >
      <div class="size-16 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
        <UIcon name="i-lucide-landmark" class="size-8 text-primary-600 dark:text-primary-400" />
      </div>
      <h2 class="text-xl font-semibold mb-2">No securities tokenized yet</h2>
      <p class="text-muted max-w-sm mb-6">
        Be the first to tokenize a debt security on {{ chainConfig.name }}.
      </p>
      <NuxtLink v-if="isAuthenticated" to="/bonds/create">
        <UButton
          label="Tokenize your first security"
          icon="i-lucide-plus"
          color="primary"
          size="lg"
        />
      </NuxtLink>
    </div>

    <!-- Empty state — search/filter returned nothing -->
    <div
      v-else-if="filteredBonds.length === 0"
      class="flex flex-col items-center justify-center py-16 text-center"
    >
      <UIcon name="i-lucide-search-x" class="size-10 text-muted mb-3" />
      <h3 class="text-lg font-semibold mb-1">No securities match your criteria</h3>
      <p class="text-sm text-muted max-w-sm">
        Try adjusting your search or removing the filter.
      </p>
    </div>

    <!-- Bond cards grid -->
    <div v-else>
      <p class="text-xs text-muted mb-4">
        {{ filteredBonds.length }} securit{{ filteredBonds.length > 1 ? "ies" : "y" }}
        <template v-if="showMyBondsOnly"> · filtered to your portfolio</template>
      </p>

      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
        <NuxtLink
          v-for="bond in filteredBonds"
          :key="bond.tokenAddress"
          :to="`/bonds/${bond.tokenAddress}`"
          class="group"
        >
          <UCard class="h-full transition-shadow hover:shadow-lg hover:ring-1 hover:ring-primary-300 dark:hover:ring-primary-700">
            <template #header>
              <div class="flex items-start justify-between">
                <div class="min-w-0">
                  <h3 class="font-semibold truncate group-hover:text-primary-600 dark:group-hover:text-primary-400 transition-colors">
                    {{ bond.name }}
                  </h3>
                  <p class="text-sm font-mono text-muted">{{ bond.symbol }}</p>
                </div>
                <UBadge
                  :label="stageBadge(bond.stage).label"
                  :color="stageBadge(bond.stage).color"
                  :icon="stageBadge(bond.stage).icon"
                  variant="subtle"
                  size="sm"
                />
              </div>
            </template>

            <dl class="space-y-2 text-sm">
              <div class="flex justify-between">
                <dt class="text-muted">Nominal</dt>
                <dd class="font-medium">{{ formatNominalValue(bond.metadata.nominalValue) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Coupon</dt>
                <dd class="font-medium">{{ formatCouponRate(bond.metadata.couponRate) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Supply</dt>
                <dd class="font-medium">{{ formatSupply(bond.totalSupply) }} / {{ formatSupply(bond.maxSupply) }}</dd>
              </div>
              <div class="flex justify-between">
                <dt class="text-muted">Issuer</dt>
                <dd class="font-mono text-xs">{{ truncateAddress(bond.owner) }}</dd>
              </div>
            </dl>

            <template #footer>
              <div class="flex items-center justify-between text-xs text-muted">
                <div class="flex items-center gap-2">
                  <div class="flex items-center gap-1">
                    <UIcon name="i-lucide-link" class="size-3" />
                    <span>{{ chainConfig.name }}</span>
                  </div>
                  <UBadge
                    v-if="isOwnBond(bond)"
                    label="You"
                    color="primary"
                    variant="subtle"
                    size="xs"
                  />
                </div>
                <div v-if="bond.paused" class="flex items-center gap-1 text-amber-600">
                  <UIcon name="i-lucide-pause-circle" class="size-3" />
                  <span>Paused</span>
                </div>
                <UIcon v-else name="i-lucide-arrow-right" class="size-4 text-primary-400 group-hover:translate-x-0.5 transition-transform" />
              </div>
            </template>
          </UCard>
        </NuxtLink>
      </div>
    </div>
  </div>
</template>
