<script setup lang="ts">
/**
 * Root layout — Institutional Fintech direction.
 *
 * Structure:
 *   UHeader  — brand + navigation + auth (LoginButton / UserMenu)
 *   UMain    — routed page content
 *   UFooter  — brand recap, compliance disclaimer, useful links
 */

useHead({
  meta: [{ name: "viewport", content: "width=device-width, initial-scale=1" }],
  link: [{ rel: "icon", href: "/favicon.ico" }],
  htmlAttrs: { lang: "en" },
});

const title = "Rebond — RWA Infrastructure on Avalanche";
const description =
  "Tokenize debt securities, manage investor whitelists, and publish hash-verified reports — directly on Avalanche C-Chain.";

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
const { isAuthenticated, checkSession } = useAuth();
const { guardedNavigateTo } = useAuthGuard();

onMounted(async () => {
  await checkSession();
});

/**
 * Main navigation items.
 * Only items that are always plain links. "Tokenize" is rendered
 * separately to support guarded navigation (login modal when unauthenticated).
 */
const navigationItems = [
  { label: "Securities", to: "/bonds", icon: "i-lucide-compass" },
];
</script>

<template>
  <UApp>
    <UHeader>
      <template #left>
        <div class="flex items-center gap-3">
          <NuxtLink
            to="/"
            class="font-semibold text-4xl tracking-tight"
          >
            <RebondWordmark />
          </NuxtLink>
          <span class="hidden sm:inline-flex items-center gap-1.5 rounded-md border border-red-500/20 bg-red-500/8 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-red-600 dark:text-red-400">
            <svg class="size-2.5" viewBox="0 0 12 12" fill="currentColor"><path d="M6 1L11 10H1L6 1Z" /></svg>
            Build Games 2026
          </span>
        </div>
      </template>

      <div class="flex items-center gap-1">
        <UNavigationMenu :items="navigationItems" />
        <UButton
          label="Tokenize"
          icon="i-lucide-plus-circle"
          variant="link"
          color="neutral"
          @click="guardedNavigateTo('/bonds/create')"
        />
      </div>

      <template #right>
        <div class="flex items-center gap-2">
          <!-- Auth: show UserMenu when authenticated, LoginButton otherwise -->
          <UserMenu v-if="isAuthenticated" />
          <LoginButton v-else />
          <UColorModeButton />
        </div>
      </template>

      <!-- Mobile menu body (rendered inside the toggle panel) -->
      <template #body>
        <nav class="flex flex-col items-center justify-center gap-6 py-12 min-h-[calc(100dvh-var(--ui-header-height)*2)]">
          <UNavigationMenu
            :items="navigationItems"
            orientation="vertical"
            :ui="{ item: 'text-lg' }"
          />
          <UButton
            label="Tokenize"
            icon="i-lucide-plus-circle"
            variant="soft"
            color="primary"
            size="lg"
            @click="guardedNavigateTo('/bonds/create')"
          />
        </nav>
      </template>
    </UHeader>

    <UMain>
      <NuxtPage />
    </UMain>

    <UFooter>
      <template #left>
        <div class="flex flex-col gap-1">
          <p class="text-sm">
            <RebondWordmark /><span class="text-muted font-normal">.eco</span>
          </p>
          <p class="text-xs text-muted">
            © {{ new Date().getFullYear() }} <RebondWordmark class="text-xs" /> contributors · Built on Avalanche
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
        </div>
      </template>
    </UFooter>

    <!-- ── Regulatory notice ────────────────────────────────────────── -->
    <div class="border-t border-neutral-200 dark:border-neutral-800 bg-neutral-50/80 dark:bg-neutral-950/50 px-4 py-4">
      <p class="max-w-3xl mx-auto text-center text-[11px] text-muted leading-relaxed">
        <UIcon name="i-lucide-scale" class="inline size-3 mr-1 align-text-bottom text-neutral-400" />
        <strong class="text-neutral-600 dark:text-neutral-400">Regulatory notice</strong> · 
        <RebondWordmark class="text-[11px]" /> is a technical tool for issuers.
        The issuer bears full regulatory responsibility and explicitly accepts this
        obligation before deploying any token contract. Rebond does not handle KYC,
        prospectus filing, distribution, secondary trading, settlement, or custody.
      </p>
    </div>
  </UApp>
</template>
