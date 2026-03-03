<!--
  RoleGrantForm — Grant an on-chain role to a wallet address (E03-06).

  Renders a compact form with:
    - Address input (0x... Ethereum address)
    - Role selector dropdown (Issuer, Operator, Viewer)
    - Submit button with reactive transaction state

  Emits `granted` when the on-chain transaction is confirmed so the
  parent can refresh the role table.

  Design direction: Institutional Fintech
    - Clean form card, minimal fields
    - Clear feedback: pending → confirming → confirmed
    - Tx hash links to block explorer
-->
<script setup lang="ts">
import { CHAIN_CONFIG, CHAIN_ID, ROLES } from "@rebond/shared";
import type { NetworkName } from "@rebond/shared";
import type { Address, Hex } from "viem";

const emit = defineEmits<{
  granted: [];
}>();

const { grantRole, isPending, isConfirming, isConfirmed, txHash, txError, resetTxState } =
  useRoleManager();

const config = useRuntimeConfig();
const chainId = Number(config.public.chainId);
const network: NetworkName = chainId === CHAIN_ID.MAINNET ? "mainnet" : "fuji";
const explorerUrl = CHAIN_CONFIG[network].blockExplorerUrl;

/** Grantable roles — DEFAULT_ADMIN is excluded (too dangerous from UI). */
const roleOptions = [
  { label: "Issuer", value: ROLES.ISSUER },
  { label: "Operator", value: ROLES.OPERATOR },
  { label: "Viewer", value: ROLES.VIEWER },
];

const selectedRole = ref(roleOptions[0].value);
const addressInput = ref("");

/** Basic Ethereum address validation. */
const isValidAddress = computed(() => /^0x[a-fA-F0-9]{40}$/.test(addressInput.value));

/** Whether the form can be submitted. */
const canSubmit = computed(() => isValidAddress.value && !isPending.value && !isConfirming.value);

/** Human-readable status label for the button. */
const buttonLabel = computed(() => {
  if (isPending.value) return "Sign in wallet…";
  if (isConfirming.value) return "Confirming…";
  return "Grant role";
});

async function handleSubmit() {
  if (!canSubmit.value) return;

  const hash = await grantRole(
    selectedRole.value as Hex,
    addressInput.value.toLowerCase() as Address,
  );

  if (hash) {
    emit("granted");
    // Reset form after success (keep success state visible briefly)
    setTimeout(() => {
      addressInput.value = "";
      resetTxState();
    }, 3000);
  }
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center gap-2">
        <UIcon name="i-lucide-user-plus" class="size-5 text-primary-600 dark:text-primary-400" />
        <h3 class="text-base font-semibold">
          Grant role
        </h3>
      </div>
    </template>

    <form class="flex flex-col gap-4" @submit.prevent="handleSubmit">
      <!-- Address input -->
      <UFormField label="Wallet address">
        <UInput
          v-model="addressInput"
          placeholder="0x..."
          icon="i-lucide-wallet"
          class="font-mono"
          :color="addressInput.length > 0 && !isValidAddress ? 'error' : undefined"
        />
        <template v-if="addressInput.length > 0 && !isValidAddress" #help>
          <span class="text-error-500 text-xs">Enter a valid Ethereum address (0x + 40 hex chars)</span>
        </template>
      </UFormField>

      <!-- Role selector -->
      <UFormField label="Role">
        <USelect
          v-model="selectedRole"
          :items="roleOptions"
        />
      </UFormField>

      <!-- Submit -->
      <UButton
        type="submit"
        :label="buttonLabel"
        icon="i-lucide-shield-plus"
        :loading="isPending || isConfirming"
        :disabled="!canSubmit"
        block
      />

      <!-- Success feedback -->
      <div v-if="isConfirmed && txHash" class="rounded-md bg-success-50 dark:bg-success-950 p-3 text-sm">
        <p class="font-medium text-success-700 dark:text-success-300">
          ✓ Role granted successfully
        </p>
        <a
          :href="`${explorerUrl}/tx/${txHash}`"
          target="_blank"
          class="text-xs text-success-600 dark:text-success-400 hover:underline mt-1 inline-block"
        >
          View on Snowtrace ↗
        </a>
      </div>

      <!-- Error feedback -->
      <UAlert
        v-if="txError"
        color="error"
        variant="subtle"
        icon="i-lucide-alert-circle"
        title="Transaction failed"
        :description="txError"
      />
    </form>
  </UCard>
</template>
