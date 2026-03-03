<!--
  Admin / Roles — Role administration page (E03-06 / E03-03).

  Allows users with DEFAULT_ADMIN_ROLE to:
    - View all current role assignments
    - Grant new roles (Issuer, Operator, Viewer)
    - Revoke existing roles

  The page is guarded client-side: unauthenticated users are redirected,
  and the grant/revoke actions check for admin privileges.

  Data flow:
    - Read: Supabase user_roles table (via useAllRoles)
    - Write: RoleManager.sol on-chain (via useRoleManager)
    - Sync: On-chain events → Envio → webhook → Supabase (async)

  @see E03-03 acceptance criteria
  @see ADR-003 for role mirroring architecture
-->
<script setup lang="ts">
import { CHAIN_CONFIG, CHAIN_ID } from "@rebond/shared";
import type { NetworkName } from "@rebond/shared";
import type { Address, Hex } from "viem";

definePageMeta({
  layout: false,
});

const { isAuthenticated, walletAddress } = useAuth();
const { isAdmin } = useUserRole();
const { allRoles, isLoading, fetchError, fetchAllRoles } = useAllRoles();
const {
  revokeRole,
  isContractConfigured,
  isPending,
  isConfirming,
  isConfirmed,
  txHash,
  txError,
  resetTxState,
} = useRoleManager();

const config = useRuntimeConfig();
const chainId = Number(config.public.chainId);
const network: NetworkName = chainId === CHAIN_ID.MAINNET ? "mainnet" : "fuji";
const explorerUrl = CHAIN_CONFIG[network].blockExplorerUrl;

/** Load all roles on mount. */
onMounted(async () => {
  await fetchAllRoles();
});

/** Handle revoke: on-chain tx → refresh table. */
async function handleRevoke(role: string, address: string): Promise<void> {
  const hash = await revokeRole(role as Hex, address as Address);
  if (hash) {
    // Brief delay to let the indexer process the event
    setTimeout(async () => {
      await fetchAllRoles();
      resetTxState();
    }, 3000);
  }
}

/** Refresh table after a successful grant. */
async function handleGranted(): Promise<void> {
  // Brief delay to let the Envio indexer process the RoleGranted event
  setTimeout(async () => {
    await fetchAllRoles();
  }, 3000);
}
</script>

<template>
  <NuxtLayout>
    <UContainer class="py-8">
      <!-- Page header -->
      <div class="mb-8">
        <div class="flex items-center gap-3 mb-2">
          <UIcon
            name="i-lucide-shield-check"
            class="size-7 text-primary-600 dark:text-primary-400"
          />
          <h1 class="text-2xl font-bold">
            Role Administration
          </h1>
        </div>
        <p class="text-sm text-muted max-w-2xl">
          Manage on-chain role assignments for the Rebond platform.
          Changes are submitted as transactions to the RoleManager contract on
          {{ network === "mainnet" ? "Avalanche C-Chain" : "Avalanche Fuji Testnet" }}.
        </p>
      </div>

      <!-- Not authenticated -->
      <UAlert
        v-if="!isAuthenticated"
        color="warning"
        variant="subtle"
        icon="i-lucide-log-in"
        title="Authentication required"
        description="Please connect your wallet to access role administration."
        class="mb-6"
      />

      <!-- Contract not configured -->
      <UAlert
        v-else-if="!isContractConfigured"
        color="warning"
        variant="subtle"
        icon="i-lucide-alert-triangle"
        title="Contract not deployed"
        description="The RoleManager contract address is not configured for this network. Deploy the contract and update DEPLOYED_ADDRESSES in @rebond/shared."
        class="mb-6"
      />

      <!-- Authenticated content -->
      <template v-else>
        <!-- Admin notice -->
        <UAlert
          v-if="!isAdmin"
          color="info"
          variant="subtle"
          icon="i-lucide-info"
          title="View-only access"
          description="You can view role assignments but only addresses with DEFAULT_ADMIN_ROLE can grant or revoke roles."
          class="mb-6"
        />

        <!-- Revoke tx feedback -->
        <UAlert
          v-if="isConfirmed && txHash"
          color="success"
          variant="subtle"
          icon="i-lucide-check-circle"
          title="Role revoked successfully"
          class="mb-4"
        >
          <template #description>
            <a
              :href="`${explorerUrl}/tx/${txHash}`"
              target="_blank"
              class="text-success-600 dark:text-success-400 hover:underline text-xs"
            >
              View on Snowtrace ↗
            </a>
          </template>
        </UAlert>

        <UAlert
          v-if="txError"
          color="error"
          variant="subtle"
          icon="i-lucide-alert-circle"
          title="Revoke failed"
          :description="txError"
          class="mb-4"
        />

        <!-- Two-column layout: form + table -->
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6">
          <!-- Grant form — only for admins -->
          <div v-if="isAdmin" class="lg:col-span-1">
            <AdminRoleGrantForm @granted="handleGranted" />
          </div>

          <!-- Role table -->
          <div :class="isAdmin ? 'lg:col-span-2' : 'lg:col-span-3'">
            <AdminRoleTable
              :roles="allRoles"
              :is-loading="isLoading"
              :can-revoke="isAdmin"
              @revoke="handleRevoke"
            />

            <!-- Fetch error -->
            <UAlert
              v-if="fetchError"
              color="error"
              variant="subtle"
              icon="i-lucide-database"
              title="Failed to load roles"
              :description="fetchError"
              class="mt-4"
            />
          </div>
        </div>

        <!-- Network info footer -->
        <div class="mt-8 text-center">
          <p class="text-xs text-muted">
            Connected to {{ network === "mainnet" ? "Avalanche C-Chain" : "Fuji Testnet" }}
            <span v-if="walletAddress" class="mx-1">·</span>
            <code v-if="walletAddress" class="text-xs font-mono">
              {{ walletAddress.slice(0, 6) }}…{{ walletAddress.slice(-4) }}
            </code>
          </p>
        </div>
      </template>
    </UContainer>
  </NuxtLayout>
</template>
