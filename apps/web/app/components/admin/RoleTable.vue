<!--
  RoleTable — Displays all role assignments from Supabase (E03-06).

  Shows a table of user_roles rows with:
    - Wallet address (truncated, with copy button)
    - Role name (with color badge)
    - Granted date
    - Revoke action (for admin users)

  Props:
    - roles: readonly array of UserRole from useUserRole or a direct query
    - isLoading: whether data is being fetched
    - canRevoke: whether the current user can revoke roles (admin only)

  Emits:
    - revoke(role, address): when the revoke button is clicked

  Design direction: Institutional Fintech
    - Clean data table with proper column headers
    - Role badges consistent with UserMenu colors
    - Revoke is a destructive action with confirmation
-->
<script setup lang="ts">
import type { UserRole } from "~/types/roles";

const props = defineProps<{
  roles: readonly UserRole[];
  isLoading: boolean;
  canRevoke: boolean;
}>();

const emit = defineEmits<{
  revoke: [role: string, address: string];
}>();

/** Truncate address for display: 0x1234...abcd */
function truncateAddress(address: string): string {
  if (address.length <= 12) return address;
  return `${address.slice(0, 6)}…${address.slice(-4)}`;
}

/** Copy address to clipboard. */
async function copyAddress(address: string): Promise<void> {
  try {
    await navigator.clipboard.writeText(address);
  } catch {
    // Fallback: silent fail — the full address is visible on hover via title
  }
}

/** Badge color per role for visual distinction. */
function roleBadgeColor(roleName: string): "error" | "primary" | "secondary" | "neutral" {
  switch (roleName) {
    case "Admin":
      return "error";
    case "Issuer":
      return "primary";
    case "Operator":
      return "secondary";
    case "Viewer":
      return "neutral";
    default:
      return "neutral";
  }
}

/** Confirm and emit revoke. */
const revokeModalOpen = ref(false);
const pendingRevoke = ref<{ role: string; address: string } | null>(null);

function requestRevoke(role: string, address: string): void {
  pendingRevoke.value = { role, address };
  revokeModalOpen.value = true;
}

function confirmRevoke(): void {
  if (pendingRevoke.value) {
    emit("revoke", pendingRevoke.value.role, pendingRevoke.value.address);
  }
  revokeModalOpen.value = false;
  pendingRevoke.value = null;
}

function cancelRevoke(): void {
  revokeModalOpen.value = false;
  pendingRevoke.value = null;
}
</script>

<template>
  <UCard>
    <template #header>
      <div class="flex items-center justify-between">
        <div class="flex items-center gap-2">
          <UIcon name="i-lucide-shield" class="size-5 text-primary-600 dark:text-primary-400" />
          <h3 class="text-base font-semibold">
            Role assignments
          </h3>
        </div>
        <UBadge variant="subtle" color="neutral" size="sm">
          {{ props.roles.length }} role{{ props.roles.length !== 1 ? "s" : "" }}
        </UBadge>
      </div>
    </template>

    <!-- Loading state -->
    <div v-if="isLoading" class="flex items-center justify-center py-8">
      <UIcon name="i-lucide-loader-2" class="size-5 animate-spin text-muted" />
      <span class="ml-2 text-sm text-muted">Loading roles…</span>
    </div>

    <!-- Empty state -->
    <div
      v-else-if="props.roles.length === 0"
      class="flex flex-col items-center justify-center py-12 text-center"
    >
      <UIcon name="i-lucide-users" class="size-10 text-muted mb-3" />
      <p class="text-sm font-medium text-muted">
        No roles assigned yet
      </p>
      <p class="text-xs text-muted mt-1">
        Use the form above to grant the first role.
      </p>
    </div>

    <!-- Table -->
    <div v-else class="overflow-x-auto">
      <table class="w-full text-sm">
        <thead>
          <tr class="border-b border-neutral-200 dark:border-neutral-800">
            <th class="text-left py-2 px-3 font-medium text-muted">
              Address
            </th>
            <th class="text-left py-2 px-3 font-medium text-muted">
              Role
            </th>
            <th class="text-left py-2 px-3 font-medium text-muted">
              Granted
            </th>
            <th v-if="canRevoke" class="text-right py-2 px-3 font-medium text-muted">
              Actions
            </th>
          </tr>
        </thead>
        <tbody>
          <tr
            v-for="role in props.roles"
            :key="`${role.address}-${role.role}`"
            class="border-b border-neutral-100 dark:border-neutral-800/50 hover:bg-neutral-50 dark:hover:bg-neutral-900/30 transition-colors"
          >
            <!-- Address -->
            <td class="py-2.5 px-3">
              <div class="flex items-center gap-1.5">
                <code class="text-xs font-mono" :title="role.address">
                  {{ truncateAddress(role.address) }}
                </code>
                <button
                  class="text-muted hover:text-foreground transition-colors"
                  title="Copy address"
                  @click="copyAddress(role.address)"
                >
                  <UIcon name="i-lucide-copy" class="size-3.5" />
                </button>
              </div>
            </td>

            <!-- Role badge -->
            <td class="py-2.5 px-3">
              <UBadge
                :color="roleBadgeColor(role.roleName)"
                variant="subtle"
                size="sm"
              >
                {{ role.roleName }}
              </UBadge>
            </td>

            <!-- Granted date -->
            <td class="py-2.5 px-3 text-xs text-muted">
              {{ new Date(role.grantedAt).toLocaleDateString("en-GB", {
                day: "2-digit",
                month: "short",
                year: "numeric",
              }) }}
            </td>

            <!-- Revoke action -->
            <td v-if="canRevoke" class="py-2.5 px-3 text-right">
              <UButton
                variant="ghost"
                color="error"
                size="xs"
                icon="i-lucide-shield-x"
                label="Revoke"
                @click="requestRevoke(role.role, role.address)"
              />
            </td>
          </tr>
        </tbody>
      </table>
    </div>

    <!-- Revoke confirmation modal -->
    <UModal v-model:open="revokeModalOpen" :dismissible="true">
      <template #default>
        <div class="p-6">
          <h3 class="text-lg font-semibold mb-2">
            Confirm revoke
          </h3>
          <p class="text-sm text-muted mb-4">
            This will submit an on-chain transaction to revoke the role.
            The change will be reflected after block confirmation.
          </p>
          <p v-if="pendingRevoke" class="text-sm mb-6">
            Revoking role from
            <code class="text-xs font-mono bg-neutral-100 dark:bg-neutral-800 px-1.5 py-0.5 rounded">
              {{ truncateAddress(pendingRevoke.address) }}
            </code>
          </p>
          <div class="flex justify-end gap-2">
            <UButton variant="outline" color="neutral" label="Cancel" @click="cancelRevoke" />
            <UButton color="error" label="Revoke role" icon="i-lucide-shield-x" @click="confirmRevoke" />
          </div>
        </div>
      </template>
    </UModal>
  </UCard>
</template>
