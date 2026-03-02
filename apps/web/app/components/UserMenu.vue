<!--
  UserMenu — Authenticated user indicator + actions (E03-01 / E03-04).

  Displays the connected user's identity (truncated address or email) and
  provides a dropdown with session actions (logout, future: role info).
  Shows a role badge when the user has an assigned role (E03-02).

  Design direction: Institutional Fintech
    - Compact pill showing wallet address or email
    - Role badge next to user identity (Issuer, Operator, Viewer)
    - Dropdown with clear logout action
-->
<script setup lang="ts">
import { formatWalletAddress } from "@privy-io/js-sdk-core";

const { user, logout } = useAuth();
const { primaryRoleName, hasAnyRole } = useUserRole();

/** Display label: email if available, otherwise truncated wallet address. */
const displayLabel = computed(() => {
  if (!user.value) return "";
  if (user.value.email) return user.value.email;
  if (user.value.walletAddress) return formatWalletAddress(user.value.walletAddress);
  return "Connected";
});

/** Badge color per role for visual distinction. */
const roleBadgeColor = computed(() => {
  switch (primaryRoleName.value) {
    case "Admin":
      return "error" as const;
    case "Issuer":
      return "primary" as const;
    case "Operator":
      return "secondary" as const;
    case "Viewer":
      return "neutral" as const;
    default:
      return "neutral" as const;
  }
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
  <div class="flex items-center gap-2">
    <!-- Role badge — visible when user has an assigned role -->
    <UBadge
      v-if="hasAnyRole && primaryRoleName"
      :color="roleBadgeColor"
      variant="subtle"
      size="sm"
    >
      {{ primaryRoleName }}
    </UBadge>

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
  </div>
</template>
