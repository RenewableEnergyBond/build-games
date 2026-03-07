<!--
  BondDashboard — Issuer's bond listing page (E04-04).

  Displays a card grid of all bonds deployed by the connected issuer.
  Data sourced from BondFactory registry (on-chain via useBondFactory).

  Design direction: Institutional Fintech
    - Clean card grid with bond name, symbol, supply, stage, last activity
    - Link to individual bond management page
    - CTA to create a new bond
    - Only shows bonds where connected wallet is the owner
-->
<script setup lang="ts">
import { CHAIN_CONFIG } from "@rebond/shared";
import type { BondSummary } from "@rebond/shared";
import { formatUnits } from "viem";

definePageMeta({
  middleware: "auth",
});

const { walletAddress } = useAuth();
const { fetchAllIssuerBondSummaries } = useBondFactory();
const { network } = useSharedAddresses();

const chainConfig = computed(() => CHAIN_CONFIG[network]);

const bonds = ref<BondSummary[]>([]);
const isLoading = ref(true);
const loadError = ref<string | null>(null);

/**
 * Load all bonds for the connected issuer from on-chain registry.
 */
async function loadBonds(): Promise<void> {
  const address = walletAddress.value;
  if (!address) return;

  isLoading.value = true;
  loadError.value = null;

  try {
    bonds.value = await fetchAllIssuerBondSummaries(address as `0x${string}`);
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
 * Stage badge configuration.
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
</script>

<template>
  <div class="mx-auto max-w-5xl px-4 py-10">
    <!-- Page header -->
    <div class="flex items-center justify-between mb-8">
      <div>
        <h1 class="text-3xl font-bold tracking-tight">My Bonds</h1>
        <p class="mt-1 text-muted">
          Manage your tokenised bond issuances on {{ chainConfig.name }}.
        </p>
      </div>
      <NuxtLink to="/bonds/create">
        <UButton
          label="Create bond"
          icon="i-lucide-plus"
          color="primary"
          size="lg"
        />
      </NuxtLink>
    </div>

    <!-- Loading state -->
    <div v-if="isLoading" class="flex items-center justify-center py-20">
      <div class="text-center space-y-3">
        <UIcon name="i-lucide-loader-2" class="size-8 text-primary-500 animate-spin mx-auto" />
        <p class="text-sm text-muted">Loading your bonds from the blockchain…</p>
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

    <!-- Empty state -->
    <div
      v-else-if="bonds.length === 0"
      class="flex flex-col items-center justify-center py-20 text-center"
    >
      <div class="size-16 rounded-full bg-primary-100 dark:bg-primary-900 flex items-center justify-center mb-4">
        <UIcon name="i-lucide-landmark" class="size-8 text-primary-600 dark:text-primary-400" />
      </div>
      <h2 class="text-xl font-semibold mb-2">No bonds yet</h2>
      <p class="text-muted max-w-sm mb-6">
        Deploy your first tokenised bond on {{ chainConfig.name }}. Configure token parameters,
        define bond terms, and go live in minutes.
      </p>
      <NuxtLink to="/bonds/create">
        <UButton
          label="Create your first bond"
          icon="i-lucide-plus"
          color="primary"
          size="lg"
        />
      </NuxtLink>
    </div>

    <!-- Bond cards grid -->
    <div v-else class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
      <NuxtLink
        v-for="bond in bonds"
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
              <dt class="text-muted">Contract</dt>
              <dd class="font-mono text-xs">{{ truncateAddress(bond.tokenAddress) }}</dd>
            </div>
          </dl>

          <template #footer>
            <div class="flex items-center justify-between text-xs text-muted">
              <div class="flex items-center gap-1">
                <UIcon name="i-lucide-link" class="size-3" />
                <span>{{ chainConfig.name }}</span>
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
</template>
