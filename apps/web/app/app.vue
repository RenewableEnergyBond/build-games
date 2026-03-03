<script setup lang="ts">
/**
 * Root layout — Institutional Fintech direction.
 *
 * Structure:
 *   UHeader  — brand + navigation + auth (LoginButton / UserMenu)
 *   UMain    — routed page content
 *   UFooter  — brand recap, compliance disclaimer, useful links
 *
 * Navigation items are intentionally declared here so that role-based
 * guards (E03-04) can filter them in a single place.
 */

useHead({
  meta: [{ name: "viewport", content: "width=device-width, initial-scale=1" }],
  link: [{ rel: "icon", href: "/favicon.ico" }],
  htmlAttrs: { lang: "en" },
});

const title = "Rebond — Renewable Bond Financing";
const description =
  "Compliance-first transparency and auditability layer for renewable energy bond financing on Avalanche.";

useSeoMeta({
  title,
  description,
  ogTitle: title,
  ogDescription: description,
});

/**
 * Authentication — restore session on app mount.
 * The composable is reactive: `isAuthenticated` drives conditional rendering
 * of LoginButton vs UserMenu in the header.
 */
const { isAuthenticated, checkSession, onAuthSuccess, onLogout } = useAuth();

/**
 * Role mirroring — auto-fetch user roles from Supabase on login (E03-02).
 * Roles are cleared on logout to prevent stale data.
 */
const { fetchRoles, clearRoles } = useUserRole();
onAuthSuccess(fetchRoles);
onLogout(clearRoles);

onMounted(async () => {
  await checkSession();
});

/**
 * Main navigation items.
 * Admin link is conditionally shown based on permission (E03-07).
 */
const { canAccessAdmin } = usePermissions();

const navigationItems = computed(() => {
  const items = [
    { label: "Dashboard", to: "/", icon: "i-lucide-layout-dashboard" },
    { label: "Projects", to: "/projects", icon: "i-lucide-folder-kanban" },
    { label: "Documents", to: "/documents", icon: "i-lucide-file-check" },
  ];

  if (canAccessAdmin.value) {
    items.push({ label: "Roles", to: "/admin/roles", icon: "i-lucide-shield-check" });
  }

  return items;
});
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <NuxtLink
          to="/"
          class="flex items-center gap-2 font-semibold text-lg tracking-tight"
        >
          <!-- Brand mark: teal dot + wordmark -->
          <span
            class="inline-block size-2.5 rounded-full bg-primary-600 dark:bg-primary-400"
          />
          <span class="text-highlighted">rebond</span>
        </NuxtLink>
      </template>

      <UNavigationMenu :items="navigationItems" />

      <template #right>
        <div class="flex items-center gap-2">
          <!-- Auth: show UserMenu when authenticated, LoginButton otherwise -->
          <UserMenu v-if="isAuthenticated" />
          <LoginButton v-else />
          <UColorModeButton />
        </div>
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <UFooter>
      <template #left>
        <div class="flex flex-col gap-1">
          <p class="text-sm font-medium">
            rebond.eco
          </p>
          <p class="text-xs text-muted">
            © {{ new Date().getFullYear() }} Rebond contributors · Built on Avalanche
          </p>
        </div>
      </template>

      <template #right>
        <div class="flex items-center gap-4 text-xs text-muted">
          <NuxtLink
            to="https://github.com/RenewableEnergyBond/build-games"
            target="_blank"
            class="hover:text-primary-600 dark:hover:text-primary-400 transition-colors"
          >
            GitHub
          </NuxtLink>
          <span class="text-neutral-300 dark:text-neutral-700">·</span>
          <!--
            Compliance disclaimer — required per deliverables.md:
            "the role of the blockchain layer (auditability only) must be visible"
          -->
          <span>
            Blockchain layer provides auditability only — does not replace regulated intermediaries.
          </span>
        </div>
      </template>
    </UFooter>
  </UApp>
</template>
