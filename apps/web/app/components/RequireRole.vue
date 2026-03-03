<!--
  RequireRole — Conditional rendering wrapper based on user role (E03-07).

  Renders the default slot only when the connected user has the required
  permission. Otherwise shows an optional fallback slot or nothing at all.

  Props:
    - permission: a key from usePermissions (e.g. "canAnchorDocuments")
    - fallback: if true, renders the #fallback slot when denied (default: false)

  Usage:
    ```vue
    <RequireRole permission="canAnchorDocuments">
      <UButton label="Anchor document" />
      <template #fallback>
        <p>You don't have permission to anchor documents.</p>
      </template>
    </RequireRole>
    ```

  Design: zero DOM footprint when hidden — uses a render function,
  no wrapper div. Loading state shows a subtle spinner.

  @see usePermissions for the full permission matrix
  @see E03-04 acceptance criteria
-->
<script setup lang="ts">
type PermissionKey =
  | "canGrantRoles"
  | "canRevokeRoles"
  | "canAccessAdmin"
  | "canCreateProject"
  | "canAnchorDocuments"
  | "canPublishReports"
  | "canLogLifecycleEvents"
  | "canViewProjects"
  | "canViewDocuments";

const props = defineProps<{
  /** Permission key from usePermissions. */
  permission: PermissionKey;
  /** Whether to show the fallback slot when denied. */
  showFallback?: boolean;
}>();

const permissions = usePermissions();

/** Whether the user has the required permission. */
const isAllowed = computed(() => {
  const check = permissions[props.permission];
  return check.value;
});

/** Whether roles are still loading (show nothing until resolved). */
const isLoading = computed(() => permissions.isLoadingRoles.value);
</script>

<template>
  <!-- While roles are loading, show nothing to avoid flash -->
  <template v-if="isLoading" />

  <!-- Permission granted: render default slot -->
  <slot v-else-if="isAllowed" />

  <!-- Permission denied: render fallback slot if enabled -->
  <slot v-else-if="showFallback" name="fallback" />
</template>
