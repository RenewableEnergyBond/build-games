<!--
  RebondWordmark — brand logotype component.

  Brand rule: "re" renders in secondary (green-rebond), "bond" renders in primary (teal).
  Used in every context where the product name appears as a visual element.

  Props:
    inverted — lighter colour variants for use on dark/primary-filled backgrounds (default: false)
-->
<script setup lang="ts">
withDefaults(defineProps<{ inverted?: boolean }>(), { inverted: false });
</script>

<template>
  <span class="tracking-tight font-semibold">
    <span :class="inverted ? 'text-green-rebond-300' : 'text-secondary-500 dark:text-secondary-400'">re</span>
    <span :class="inverted ? 'text-rebond-200' : 'text-primary-700 dark:text-primary-400'">bond</span>
  </span>
</template>
