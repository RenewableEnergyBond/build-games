<!--
  UserMenu — Authenticated user indicator + actions (E03-01 / E03-04).

  Displays the connected user's identity (truncated address or email) and
  provides a dropdown with session actions (logout, future: role info).

  Design direction: Institutional Fintech
    - Compact pill showing wallet address or email
    - Dropdown with clear logout action
    - Role badge placeholder for E03-04 (role-based UI guards)
-->
<script setup lang="ts">
import { formatWalletAddress } from "@privy-io/js-sdk-core";

const { user, logout } = useAuth();

/** Display label: email if available, otherwise truncated wallet address. */
const displayLabel = computed(() => {
  if (!user.value) return "";
  if (user.value.email) return user.value.email;
  if (user.value.walletAddress) return formatWalletAddress(user.value.walletAddress);
  return "Connected";
});

const menuItems = computed(() => [
  [
    {
      label: "Sign out",
      icon: "i-lucide-log-out",
      onSelect: logout,
    },
  ],
]);
</script>

<template>
  <UDropdownMenu :items="menuItems">
    <UButton
      variant="outline"
      color="neutral"
      size="sm"
      icon="i-lucide-user"
      :label="displayLabel"
      class="max-w-48 truncate"
    />
  </UDropdownMenu>
</template>
