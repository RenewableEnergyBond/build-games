<!--
  TokenizeSecurityPage — Guided security tokenization form (E04-01 + E04-02 + E04-03).

  Multi-step form:
    1. Token parameters: name, symbol, max supply
    2. Security terms: nominal value, coupon rate, frequency, dates
    3. Regulatory engagement: mandatory acceptance checkbox
    4. Review & deploy: summary + transaction submission

  Design direction: Institutional Fintech
    - Clean card-based form with clear step progression
    - Gold accent on primary CTA
    - Clear regulatory language and disclaimer
-->
<script setup lang="ts">
import { CHAIN_CONFIG } from "@rebond/shared";
import type { BondFormMetadata, TransactionStatus } from "@rebond/shared";
import { parseUnits } from "viem";

definePageMeta({
  middleware: "auth",
});

const {
  deployBond,
  transactionStatus,
  deployedAddress,
  deployError,
  transactionHash,
  resetDeployState,
} = useBondFactory();
const { walletAddress } = useAuth();
const { network } = useSharedAddresses();
const router = useRouter();

const chainConfig = computed(() => CHAIN_CONFIG[network]);

// ── Form state ─────────────────────────────────────────────────────────

const currentStep = ref(1);
const totalSteps = 4;

const form = reactive({
  // Step 1: Token parameters
  name: "",
  symbol: "",
  maxSupply: 1000,

  // Step 2: Bond metadata
  nominalValue: 1000,
  couponRate: 5.0,
  couponFrequency: 2,
  issuanceDate: "",
  maturityDate: "",

  // Step 3: Regulatory engagement
  issuerEngagement: false,
});

// ── Validation ─────────────────────────────────────────────────────────

const step1Valid = computed(() => {
  return (
    form.name.trim().length >= 3 &&
    form.symbol.trim().length >= 2 &&
    form.symbol.trim().length <= 8 &&
    form.maxSupply > 0
  );
});

const step2Valid = computed(() => {
  return (
    form.nominalValue > 0 &&
    form.couponRate >= 0 &&
    form.couponRate <= 100 &&
    form.couponFrequency > 0 &&
    form.couponFrequency <= 12 &&
    form.issuanceDate !== "" &&
    form.maturityDate !== "" &&
    new Date(form.maturityDate) > new Date(form.issuanceDate)
  );
});

const step3Valid = computed(() => form.issuerEngagement);

const canDeploy = computed(() => step1Valid.value && step2Valid.value && step3Valid.value);

// ── Coupon frequency options ───────────────────────────────────────────

const couponFrequencyOptions = [
  { label: "Annual (1×/year)", value: 1 },
  { label: "Semi-annual (2×/year)", value: 2 },
  { label: "Quarterly (4×/year)", value: 4 },
  { label: "Monthly (12×/year)", value: 12 },
];

// ── Step navigation ────────────────────────────────────────────────────

function nextStep(): void {
  if (currentStep.value < totalSteps) {
    currentStep.value++;
  }
}

function prevStep(): void {
  if (currentStep.value > 1) {
    currentStep.value--;
  }
}

// ── Deploy ─────────────────────────────────────────────────────────────

async function handleDeploy(): Promise<void> {
  if (!canDeploy.value) return;

  const metadata: BondFormMetadata = {
    nominalValue: form.nominalValue,
    couponRate: form.couponRate,
    couponFrequency: form.couponFrequency,
    issuanceDate: form.issuanceDate,
    maturityDate: form.maturityDate,
  };

  const tokenAddress = await deployBond({
    name: form.name.trim(),
    symbol: form.symbol.trim().toUpperCase(),
    maxSupply: parseUnits(String(form.maxSupply), 18),
    issuerEngagement: form.issuerEngagement,
    metadata,
  });

  if (tokenAddress) {
    // Navigate to the bond management page after successful deployment
    setTimeout(() => {
      router.push(`/bonds/${tokenAddress}`);
    }, 3000);
  }
}

/** Format a transaction status for display. */
function statusLabel(status: TransactionStatus): string {
  switch (status) {
    case "idle":
      return "Ready to deploy";
    case "pending":
      return "Waiting for wallet approval…";
    case "confirming":
      return "Confirming on-chain…";
    case "confirmed":
      return "Security token deployed successfully!";
    case "error":
      return "Deployment failed";
    default:
      return "";
  }
}

/** Status icon. */
function statusIcon(status: TransactionStatus): string {
  switch (status) {
    case "pending":
    case "confirming":
      return "i-lucide-loader-2";
    case "confirmed":
      return "i-lucide-check-circle-2";
    case "error":
      return "i-lucide-alert-circle";
    default:
      return "i-lucide-rocket";
  }
}

/** Status color. */
function statusColor(status: TransactionStatus): "primary" | "success" | "error" | "neutral" {
  switch (status) {
    case "pending":
    case "confirming":
      return "primary";
    case "confirmed":
      return "success";
    case "error":
      return "error";
    default:
      return "neutral";
  }
}

// ── Cleanup ────────────────────────────────────────────────────────────

onUnmounted(() => {
  resetDeployState();
});
</script>

<template>
  <div class="mx-auto max-w-3xl px-4 py-10">
    <!-- Page header -->
    <div class="mb-8">
      <NuxtLink to="/bonds" class="inline-flex items-center gap-1.5 text-sm text-muted hover:text-primary-600 dark:hover:text-primary-400 transition-colors mb-4">
        <UIcon name="i-lucide-arrow-left" class="size-4" />
        Back to Securities
      </NuxtLink>
      <h1 class="text-3xl font-bold tracking-tight">Tokenize a new security</h1>
      <p class="mt-2 text-muted">
        Configure and deploy an ERC-20 security token on {{ chainConfig.name }}.
      </p>
    </div>

    <!-- Step indicator -->
    <div class="mb-8">
      <div class="flex items-center gap-2">
        <template v-for="step in totalSteps" :key="step">
          <div
            class="flex items-center justify-center size-8 rounded-full text-sm font-semibold transition-colors"
            :class="
              step === currentStep
                ? 'bg-primary-600 text-white'
                : step < currentStep
                  ? 'bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300'
                  : 'bg-neutral-100 dark:bg-neutral-800 text-muted'
            "
          >
            <UIcon v-if="step < currentStep" name="i-lucide-check" class="size-4" />
            <span v-else>{{ step }}</span>
          </div>
          <div
            v-if="step < totalSteps"
            class="h-0.5 flex-1 transition-colors"
            :class="step < currentStep ? 'bg-primary-400' : 'bg-neutral-200 dark:bg-neutral-700'"
          />
        </template>
      </div>
      <div class="flex justify-between mt-2 text-xs text-muted">
        <span>Token</span>
        <span>Security terms</span>
        <span>Engagement</span>
        <span>Review</span>
      </div>
    </div>

    <!-- Step 1: Token Parameters -->
    <UCard v-if="currentStep === 1">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-coins" class="size-5 text-primary-600" />
          <h2 class="text-lg font-semibold">Token Parameters</h2>
        </div>
        <p class="mt-1 text-sm text-muted">Define the ERC-20 token identity and supply.</p>
      </template>

      <div class="space-y-5">
        <UFormField label="Token name" required>
          <UInput
            v-model="form.name"
            placeholder="e.g. Rebond Green Security 2026"
            icon="i-lucide-type"
            size="lg"
            class="w-full"
          />
          <template #help>
            Full name of the bond token (min. 3 characters).
          </template>
        </UFormField>

        <UFormField label="Token symbol" required>
          <UInput
            v-model="form.symbol"
            placeholder="e.g. RGB26"
            icon="i-lucide-hash"
            size="lg"
            class="w-full uppercase"
          />
          <template #help>
            Short identifier, 2–8 characters. Will be uppercased.
          </template>
        </UFormField>

        <UFormField label="Maximum supply" required>
          <UInput
            v-model.number="form.maxSupply"
            type="number"
            :min="1"
            placeholder="1000"
            icon="i-lucide-layers"
            size="lg"
            class="w-full"
          />
          <template #help>
            Hard cap on total tokens that can ever be minted. Enforced on-chain.
          </template>
        </UFormField>
      </div>

      <template #footer>
        <div class="flex justify-end">
          <UButton
            label="Next: Security terms"
            icon="i-lucide-arrow-right"
            trailing
            :disabled="!step1Valid"
            @click="nextStep"
          />
        </div>
      </template>
    </UCard>

    <!-- Step 2: Bond Metadata -->
    <UCard v-if="currentStep === 2">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-file-text" class="size-5 text-primary-600" />
          <h2 class="text-lg font-semibold">Security Terms</h2>
        </div>
        <p class="mt-1 text-sm text-muted">Define the financial terms of the debt security.</p>
      </template>

      <div class="space-y-5">
        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <UFormField label="Nominal value (€)" required>
            <UInput
              v-model.number="form.nominalValue"
              type="number"
              :min="1"
              placeholder="1000"
              icon="i-lucide-euro"
              size="lg"
              class="w-full"
            />
            <template #help>
              Face value per bond token in euros.
            </template>
          </UFormField>

          <UFormField label="Coupon rate (%)" required>
            <UInput
              v-model.number="form.couponRate"
              type="number"
              :min="0"
              :max="100"
              :step="0.01"
              placeholder="5.00"
              icon="i-lucide-percent"
              size="lg"
              class="w-full"
            />
            <template #help>
              Annual coupon rate as a percentage.
            </template>
          </UFormField>
        </div>

        <UFormField label="Coupon frequency" required>
          <USelect
            v-model.number="form.couponFrequency"
            :items="couponFrequencyOptions"
            value-key="value"
            size="lg"
            class="w-full"
          />
        </UFormField>

        <div class="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <UFormField label="Issuance date" required>
            <UInput
              v-model="form.issuanceDate"
              type="date"
              size="lg"
              class="w-full"
            />
          </UFormField>

          <UFormField label="Maturity date" required>
            <UInput
              v-model="form.maturityDate"
              type="date"
              size="lg"
              class="w-full"
            />
            <template v-if="form.issuanceDate && form.maturityDate && new Date(form.maturityDate) <= new Date(form.issuanceDate)" #error>
              Maturity date must be after issuance date.
            </template>
          </UFormField>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-between">
          <UButton
            label="Back"
            variant="outline"
            icon="i-lucide-arrow-left"
            @click="prevStep"
          />
          <UButton
            label="Next: Engagement"
            icon="i-lucide-arrow-right"
            trailing
            :disabled="!step2Valid"
            @click="nextStep"
          />
        </div>
      </template>
    </UCard>

    <!-- Step 3: Regulatory Engagement (E04-02) -->
    <UCard v-if="currentStep === 3">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-shield-check" class="size-5 text-primary-600" />
          <h2 class="text-lg font-semibold">Regulatory Engagement</h2>
        </div>
        <p class="mt-1 text-sm text-muted">
          You must acknowledge your regulatory obligations before deploying.
        </p>
      </template>

      <div class="space-y-6">
        <!-- Disclaimer text -->
        <UAlert
          icon="i-lucide-info"
          color="primary"
          variant="subtle"
          title="Important — please read carefully"
        >
          <template #description>
            <div class="space-y-3 text-sm leading-relaxed">
              <p>
                <strong>Rebond is a technical platform only.</strong> It provides smart contract
                infrastructure for tokenizing and managing debt securities on Avalanche.
              </p>
              <p>
                Rebond <strong>does not</strong> perform KYC/KYB verification, investor qualification,
                securities distribution, settlement, custody, or any regulatory filing on your behalf.
              </p>
              <p>
                As the deploying issuer, you bear <strong>full and sole regulatory responsibility</strong>
                for this issuance, including compliance with applicable securities laws, prospectus
                requirements, and investor protection regulations in all relevant jurisdictions.
              </p>
              <p>
                This acknowledgement will be recorded <strong>immutably on-chain</strong> in the
                deployed bond token contract.
              </p>
            </div>
          </template>
        </UAlert>

        <!-- Mandatory checkbox -->
        <div class="rounded-lg border-2 p-4 transition-colors" :class="form.issuerEngagement ? 'border-primary-500 bg-primary-50 dark:bg-primary-950/30' : 'border-neutral-200 dark:border-neutral-700'">
          <label class="flex items-start gap-3 cursor-pointer">
            <UCheckbox v-model="form.issuerEngagement" class="mt-0.5" />
            <span class="text-sm font-medium leading-relaxed">
              I confirm that I, as the issuer, bear <strong>full regulatory responsibility</strong>
              for this securities issuance. I understand that Rebond is a technical tool and does not
              provide legal, regulatory, or financial advice.
            </span>
          </label>
        </div>
      </div>

      <template #footer>
        <div class="flex justify-between">
          <UButton
            label="Back"
            variant="outline"
            icon="i-lucide-arrow-left"
            @click="prevStep"
          />
          <UButton
            label="Next: Review"
            icon="i-lucide-arrow-right"
            trailing
            :disabled="!step3Valid"
            @click="nextStep"
          />
        </div>
      </template>
    </UCard>

    <!-- Step 4: Review & Deploy (E04-03) -->
    <UCard v-if="currentStep === 4">
      <template #header>
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-rocket" class="size-5 text-primary-600" />
          <h2 class="text-lg font-semibold">Review & Deploy</h2>
        </div>
        <p class="mt-1 text-sm text-muted">
          Verify all parameters before deploying to {{ chainConfig.name }}.
        </p>
      </template>

      <div class="space-y-6">
        <!-- Token summary -->
        <div>
          <h3 class="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Token</h3>
          <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted">Name</dt>
            <dd class="font-medium">{{ form.name }}</dd>
            <dt class="text-muted">Symbol</dt>
            <dd class="font-medium">{{ form.symbol.toUpperCase() }}</dd>
            <dt class="text-muted">Max supply</dt>
            <dd class="font-medium">{{ form.maxSupply.toLocaleString() }} tokens</dd>
          </dl>
        </div>

        <USeparator />

        <!-- Bond terms summary -->
        <div>
          <h3 class="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Security Terms</h3>
          <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted">Nominal value</dt>
            <dd class="font-medium">€{{ form.nominalValue.toLocaleString() }}</dd>
            <dt class="text-muted">Coupon rate</dt>
            <dd class="font-medium">{{ form.couponRate }}%</dd>
            <dt class="text-muted">Frequency</dt>
            <dd class="font-medium">{{ couponFrequencyOptions.find((o: { label: string; value: number }) => o.value === form.couponFrequency)?.label }}</dd>
            <dt class="text-muted">Issuance date</dt>
            <dd class="font-medium">{{ form.issuanceDate }}</dd>
            <dt class="text-muted">Maturity date</dt>
            <dd class="font-medium">{{ form.maturityDate }}</dd>
          </dl>
        </div>

        <USeparator />

        <!-- Deployment info -->
        <div>
          <h3 class="text-sm font-semibold text-muted uppercase tracking-wide mb-3">Deployment</h3>
          <dl class="grid grid-cols-2 gap-x-6 gap-y-2 text-sm">
            <dt class="text-muted">Network</dt>
            <dd class="font-medium">{{ chainConfig.name }}</dd>
            <dt class="text-muted">Deployer (owner)</dt>
            <dd class="font-mono text-xs truncate">{{ walletAddress }}</dd>
            <dt class="text-muted">Regulatory engagement</dt>
            <dd class="font-medium text-green-rebond-600">✓ Accepted</dd>
          </dl>
        </div>

        <!-- Transaction status -->
        <div v-if="transactionStatus !== 'idle'">
          <USeparator class="mb-4" />
          <UAlert
            :icon="statusIcon(transactionStatus)"
            :color="statusColor(transactionStatus)"
            :title="statusLabel(transactionStatus)"
          >
            <template v-if="transactionHash" #description>
              <div class="space-y-2">
                <p class="text-xs font-mono truncate">
                  Tx: {{ transactionHash }}
                </p>
                <NuxtLink
                  :to="`${chainConfig.blockExplorerUrl}/tx/${transactionHash}`"
                  target="_blank"
                  class="inline-flex items-center gap-1 text-xs hover:underline"
                >
                  View on Snowtrace
                  <UIcon name="i-lucide-external-link" class="size-3" />
                </NuxtLink>
                <div v-if="deployedAddress" class="mt-2">
                  <p class="text-xs text-muted">Deployed at:</p>
                  <p class="text-sm font-mono font-medium">{{ deployedAddress }}</p>
                  <p class="text-xs text-muted mt-1">Redirecting to security page…</p>
                </div>
              </div>
            </template>
          </UAlert>

          <UAlert
            v-if="deployError"
            icon="i-lucide-alert-circle"
            color="error"
            variant="subtle"
            :title="deployError"
            class="mt-3"
          />
        </div>
      </div>

      <template #footer>
        <div class="flex justify-between">
          <UButton
            label="Back"
            variant="outline"
            icon="i-lucide-arrow-left"
            :disabled="transactionStatus === 'pending' || transactionStatus === 'confirming'"
            @click="prevStep"
          />
          <UButton
            label="Deploy Security Token"
            icon="i-lucide-rocket"
            color="primary"
            size="lg"
            :loading="transactionStatus === 'pending' || transactionStatus === 'confirming'"
            :disabled="!canDeploy || transactionStatus === 'confirmed'"
            @click="handleDeploy"
          />
        </div>
      </template>
    </UCard>
  </div>
</template>
