<!--
  Landing page — Rebond RWA Infrastructure on Avalanche.

  Vision: "Tokenize debt securities with verifiable reporting — on Avalanche."
  Target: mid-market issuers (€5M–€50M) — corporates, project finance vehicles,
          renewable energy operators.

  Structure:
    1. Hero: dark teal bg, grid texture, gold "verify./trust." glitch, CTAs
    2. Value strip: dark rebond-950, four benefit-oriented badges with gold icons
    3. Why Rebond: three benefit cards — verifiable, mid-market, audit trail
    4. Capabilities: bento grid — asymmetric 2+1 / 1+2 layout, primary as surface fill
    5. How it works: panel grid with large step numbers, subtle teal tint
    6. Built for trust: full primary teal bg, three architectural guarantees
    7. Final CTA: clean centered, repeated call-to-action

  Design direction (2026):
    - Hero: dark brand surface, subtle grid texture, radial glow — bold institutional fintech
    - Bento grid layout for capabilities — asymmetric cards, primary teal as fill
    - Full-bleed primary teal for trust section — inverted, premium finish
    - Gold as the primary CTA accent and highlight colour
    - Primary colour used as surface fill, not just icon tints
    - Regulatory notice moved to global footer
-->
<template>
  <div>
    <!-- ── Hero ────────────────────────────────────────────────────────── -->
    <section class="relative bg-rebond-900 overflow-hidden">
      <!-- Grid texture overlay -->
      <div
        class="pointer-events-none absolute inset-0 opacity-[0.06]"
        style="background-image: linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px); background-size: 48px 48px;"
      />
      <!-- Radial glow behind title -->
      <div class="pointer-events-none absolute top-0 left-1/2 -translate-x-1/2 w-[700px] h-[350px] rounded-full bg-rebond-400/20 blur-[120px]" />

      <div class="relative mx-auto max-w-5xl px-4 py-24 text-center">
        <!-- Status pill -->
        <div class="inline-flex items-center gap-2 rounded-full border border-rebond-700 bg-rebond-800/70 px-4 py-1.5 text-xs font-medium text-rebond-200 mb-10 backdrop-blur-sm">
          <span class="size-1.5 rounded-full bg-green-rebond-400 animate-pulse" />
          RWA Infrastructure · Live on Avalanche Fuji
        </div>

        <!-- Main heading -->
        <h1 class="text-4xl sm:text-5xl lg:text-[4.5rem] font-bold text-white tracking-tight leading-[1.05]">
          Tokenized securities<br />
          anyone can <span class="glitch-wrapper text-gold-400" :data-text="glitchWord"><span :class="{ 'glitch-active': isGlitching }">{{ glitchWord }}</span></span>
        </h1>

        <!-- Description -->
        <p class="mt-6 text-lg text-rebond-200 max-w-2xl mx-auto leading-relaxed">
          Tokenize debt securities, manage your investor whitelist, and anchor
          verifiable reports on-chain — all from one interface, on Avalanche.
          <span class="text-rebond-100 font-medium">No custodian. No CSD. No intermediary.</span>
        </p>

        <!-- CTAs -->
        <div class="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            class="inline-flex items-center gap-2 rounded-full bg-gold-400 hover:bg-gold-300 text-rebond-950 font-semibold px-7 py-3.5 text-sm transition-colors cursor-pointer"
            @click="guardedNavigateTo('/bonds/create')"
          >
            Tokenize now
            <UIcon name="i-lucide-arrow-right" class="size-4" />
          </button>
          <NuxtLink
            to="/bonds"
            class="inline-flex items-center gap-2 rounded-full border border-rebond-600 hover:border-rebond-400 text-rebond-100 hover:text-white px-7 py-3.5 text-sm transition-colors"
          >
            Explore securities
            <UIcon name="i-lucide-landmark" class="size-4" />
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- ── Value strip ────────────────────────────────────────────────── -->
    <section class="bg-rebond-950 border-b border-rebond-800">
      <div class="mx-auto max-w-5xl px-4 py-5">
        <div class="flex flex-col sm:flex-row items-center justify-center gap-4 sm:gap-10">
          <div v-for="badge in valueBadges" :key="badge.text" class="flex items-center gap-2.5 text-sm text-rebond-300">
            <UIcon :name="badge.icon" class="size-4 text-gold-400 shrink-0" />
            <span>{{ badge.text }}</span>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Why Rebond ──────────────────────────────────────────────────── -->
    <section class="py-20 px-4">
      <div class="mx-auto max-w-5xl">
        <div class="text-center mb-14">
          <UBadge label="Why Rebond" variant="subtle" icon="i-lucide-sparkles" size="sm" class="mb-4" />
          <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
            RWA infrastructure that puts transparency first
          </h2>
          <p class="mt-3 text-base text-muted max-w-xl mx-auto">
            Rebond replaces opaque PDF reporting with cryptographic proof —
            and heavy intermediary infrastructure with direct on-chain tokenization.
          </p>
        </div>
        <div class="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div
            v-for="benefit in benefits"
            :key="benefit.title"
            class="group relative rounded-2xl border border-neutral-200 dark:border-neutral-800 bg-white dark:bg-neutral-900/60 p-8 transition-all hover:border-rebond-300 dark:hover:border-rebond-700 hover:shadow-lg hover:shadow-rebond-500/5"
          >
            <div :class="['inline-flex items-center justify-center size-11 rounded-xl mb-5', benefit.iconBgClass]">
              <UIcon :name="benefit.icon" class="size-5 text-white" />
            </div>
            <h3 class="text-base font-semibold text-neutral-900 dark:text-white">{{ benefit.title }}</h3>
            <p class="mt-2 text-sm text-muted leading-relaxed">{{ benefit.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Capabilities — Bento grid ────────────────────────────────────── -->
    <section id="features" class="py-20 px-4">
      <div class="mx-auto max-w-5xl">
        <div class="text-center mb-12">
          <UBadge label="Platform" variant="subtle" icon="i-lucide-layers" size="sm" class="mb-4" />
          <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
            Full-stack RWA infrastructure
          </h2>
          <p class="mt-2 text-base text-muted max-w-xl mx-auto">
            Four integrated modules — from tokenization to lifecycle reporting — in one guided interface.
          </p>
        </div>

        <!-- Row 1: large (2 cols) + small (1 col) -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- A — Deploy (light teal surface) -->
          <div class="md:col-span-2 rounded-2xl bg-rebond-50 dark:bg-rebond-950/60 border border-rebond-200 dark:border-rebond-800 p-8 flex flex-col">
            <div class="inline-flex items-center justify-center size-11 rounded-xl bg-rebond-700 text-white mb-5 shrink-0">
              <UIcon name="i-lucide-coins" class="size-5" />
            </div>
            <h3 class="text-lg font-bold text-rebond-900 dark:text-white">Tokenize a debt security</h3>
            <p class="mt-2 text-sm text-muted leading-relaxed flex-1">
              Configure your instrument — nominal value, coupon, maturity — and deploy an
              ERC-20 security token on Avalanche C-Chain in minutes. On-chain metadata, permanent record.
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              <span
                v-for="tag in ['ERC-20', 'Max supply', 'RWA metadata', 'Pausable']"
                :key="tag"
                class="text-xs bg-rebond-100 dark:bg-rebond-900 text-rebond-700 dark:text-rebond-300 px-3 py-1 rounded-full"
              >
                {{ tag }}
              </span>
            </div>
          </div>

          <!-- B — Whitelist (primary teal inverted) -->
          <div class="rounded-2xl bg-rebond-700 dark:bg-rebond-800 p-8 flex flex-col">
            <div class="inline-flex items-center justify-center size-11 rounded-xl bg-rebond-600 mb-5 shrink-0">
              <UIcon name="i-lucide-shield-check" class="size-5 text-rebond-100" />
            </div>
            <h3 class="text-lg font-bold text-white">Investor whitelist</h3>
            <p class="mt-2 text-sm text-rebond-200 leading-relaxed flex-1">
              The on-chain whitelist reflects your off-chain KYC decisions. Add or remove addresses
              at any time. Transfers to non-whitelisted addresses are rejected at the contract level.
            </p>
          </div>

          <!-- C — Reports (secondary green surface) -->
          <div class="rounded-2xl bg-green-rebond-50 dark:bg-green-rebond-950/40 border border-green-rebond-200 dark:border-green-rebond-900 p-8 flex flex-col">
            <div class="inline-flex items-center justify-center size-11 rounded-xl bg-green-rebond-600 mb-5 shrink-0">
              <UIcon name="i-lucide-file-check" class="size-5 text-white" />
            </div>
            <h3 class="text-lg font-bold text-green-rebond-900 dark:text-white">Verifiable reports</h3>
            <p class="mt-2 text-sm text-green-rebond-700 dark:text-green-rebond-200 leading-relaxed flex-1">
              Anchor report hashes on-chain via keccak256. Any investor or auditor can verify
              document integrity independently — without trusting the issuer's server.
            </p>
          </div>

          <!-- D — Lifecycle (dark teal surface) -->
          <div class="md:col-span-2 rounded-2xl bg-rebond-900 dark:bg-rebond-950 p-8 flex flex-col">
            <div class="inline-flex items-center justify-center size-11 rounded-xl bg-rebond-700 mb-5 shrink-0">
              <UIcon name="i-lucide-activity" class="size-5 text-white" />
            </div>
            <h3 class="text-lg font-bold text-white">Full lifecycle on-chain</h3>
            <p class="mt-2 text-sm text-rebond-300 leading-relaxed flex-1">
              Record typed milestones on-chain: issuance, coupons, payments, maturity. An immutable
              audit trail, publicly readable, that lives as long as Avalanche does.
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              <span
                v-for="event in ['Issuance completed', 'Coupon scheduled', 'Payment confirmed', 'Maturity reached']"
                :key="event"
                class="text-xs border border-rebond-700 text-rebond-300 px-3 py-1 rounded-full"
              >
                {{ event }}
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ── How it works ──────────────────────────────────────────────────── -->
    <section id="how-it-works" class="py-20 px-4 bg-rebond-50/30 dark:bg-rebond-950/10 border-y border-rebond-100 dark:border-rebond-900">
      <div class="mx-auto max-w-5xl">
        <div class="text-center mb-14">
          <UBadge label="How it works" variant="subtle" color="secondary" icon="i-lucide-route" size="sm" class="mb-4" />
          <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
            From sign-in to tokenization in minutes
          </h2>
          <p class="mt-2 text-base text-muted max-w-lg mx-auto">
            No MetaMask. No seed phrase. Just your email.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-px bg-neutral-200 dark:bg-neutral-800 rounded-2xl overflow-hidden border border-neutral-200 dark:border-neutral-800">
          <div
            v-for="(step, index) in steps"
            :key="step.title"
            class="bg-white dark:bg-neutral-900 p-7 flex flex-col"
          >
            <span class="text-3xl font-black text-rebond-200 dark:text-rebond-800 mb-4 font-sans">
              {{ String(index + 1).padStart(2, '0') }}
            </span>
            <UIcon :name="step.icon" :class="['size-5 mb-3', step.iconColorClass]" />
            <h3 class="text-sm font-semibold text-neutral-900 dark:text-white">{{ step.title }}</h3>
            <p class="text-xs text-muted mt-1.5 leading-relaxed">{{ step.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Built for trust ──────────────────────────────────────────────── -->
    <section class="bg-rebond-700 dark:bg-rebond-900 py-20">
      <div class="mx-auto max-w-5xl px-4">
        <div class="text-center mb-12">
          <h2 class="text-2xl font-bold text-white">
            Built for institutional-grade RWA
          </h2>
          <p class="mt-2 text-sm text-rebond-200 max-w-md mx-auto">
            Open-source contracts. No admin keys. No platform lock-in. Fully sovereign.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-3 gap-8 text-center">
          <div v-for="signal in trustSignals" :key="signal.label" class="flex flex-col items-center">
            <div :class="['inline-flex items-center justify-center size-14 rounded-2xl mb-5', signal.iconBgClass]">
              <UIcon :name="signal.icon" class="size-6 text-white" />
            </div>
            <p class="text-sm font-semibold text-white">{{ signal.label }}</p>
            <p class="text-xs text-rebond-200 mt-2 leading-relaxed max-w-[240px]">{{ signal.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Final CTA ───────────────────────────────────────────────────── -->
    <section class="py-20 px-4">
      <div class="mx-auto max-w-2xl text-center">
        <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
          Ready to tokenize your first security?
        </h2>
        <p class="mt-3 text-base text-muted">
          From configuration to on-chain deployment in minutes — no intermediary required.
        </p>
        <div class="mt-8 flex flex-col sm:flex-row items-center justify-center gap-4">
          <button
            class="inline-flex items-center gap-2 rounded-full bg-gold-400 hover:bg-gold-300 text-rebond-950 font-semibold px-7 py-3.5 text-sm transition-colors cursor-pointer"
            @click="guardedNavigateTo('/bonds/create')"
          >
            Tokenize now
            <UIcon name="i-lucide-arrow-right" class="size-4" />
          </button>
          <NuxtLink
            to="/bonds"
            class="inline-flex items-center gap-2 rounded-full border border-neutral-300 dark:border-neutral-700 hover:border-rebond-400 text-neutral-700 dark:text-neutral-300 hover:text-rebond-700 dark:hover:text-rebond-300 px-7 py-3.5 text-sm transition-colors"
          >
            Explore securities
          </NuxtLink>
        </div>
      </div>
    </section>
  </div>
</template>

<script setup lang="ts">
import { onMounted, onUnmounted, ref } from "vue";

const { guardedNavigateTo } = useAuthGuard();

const glitchWords = ["verify.", "trust.", "audit."] as const;
const currentIndex = ref(0);
const isGlitching = ref(false);
const glitchWord = computed(() => glitchWords[currentIndex.value]);

let glitchInterval: ReturnType<typeof setInterval> | undefined;

onMounted(() => {
  glitchInterval = setInterval(() => {
    isGlitching.value = true;
    setTimeout(() => {
      currentIndex.value = (currentIndex.value + 1) % glitchWords.length;
      setTimeout(() => {
        isGlitching.value = false;
      }, 150);
    }, 300);
  }, 3000);
});

onUnmounted(() => {
  if (glitchInterval) clearInterval(glitchInterval);
});

interface ValueBadge {
  icon: string;
  text: string;
}

interface Benefit {
  icon: string;
  iconBgClass: string;
  title: string;
  description: string;
}

interface Step {
  icon: string;
  iconColorClass: string;
  badgeClass: string;
  title: string;
  description: string;
}

interface TrustSignal {
  icon: string;
  iconBgClass: string;
  label: string;
  description: string;
}

const valueBadges: ValueBadge[] = [
  { icon: "i-lucide-landmark", text: "ERC-20 security tokens" },
  { icon: "i-lucide-fingerprint", text: "Hash-verified reporting" },
  { icon: "i-lucide-globe", text: "Fully on-chain audit trail" },
  { icon: "i-lucide-zap", text: "Avalanche C-Chain" },
];

const benefits: Benefit[] = [
  {
    icon: "i-lucide-shield-check",
    iconBgClass: "bg-rebond-700",
    title: "Verifiable by design",
    description:
      "Every report is hash-anchored on-chain. Investors, auditors, and regulators can verify document integrity independently — zero trust required.",
  },
  {
    icon: "i-lucide-zap",
    iconBgClass: "bg-green-rebond-600",
    title: "RWA without the overhead",
    description:
      "No custodian fees, no CSD, no six-month setup. Tokenize a debt security and deploy it on-chain in minutes, not months.",
  },
  {
    icon: "i-lucide-eye",
    iconBgClass: "bg-gold-600",
    title: "Immutable audit trail",
    description:
      "Lifecycle milestones — issuance, coupons, payments, maturity — recorded on-chain. Transparent, public, permanent.",
  },
];

const steps: Step[] = [
  {
    icon: "i-lucide-mail",
    iconColorClass: "text-secondary-500 dark:text-secondary-400",
    badgeClass: "bg-secondary-100 dark:bg-secondary-900 text-secondary-700 dark:text-secondary-300",
    title: "Sign in with email",
    description:
      "Privy creates a secure wallet for you automatically. No browser extension, no seed phrase.",
  },
  {
    icon: "i-lucide-settings-2",
    iconColorClass: "text-primary-600 dark:text-primary-400",
    badgeClass: "bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300",
    title: "Define your security",
    description:
      "Name, symbol, nominal value, coupon rate, maturity — a guided form handles the details.",
  },
  {
    icon: "i-lucide-rocket",
    iconColorClass: "text-primary-600 dark:text-primary-400",
    badgeClass: "bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300",
    title: "Tokenize on Avalanche",
    description:
      "Accept the regulatory engagement, confirm the transaction, and your ERC-20 security token is live on C-Chain.",
  },
  {
    icon: "i-lucide-file-check-2",
    iconColorClass: "text-gold-600 dark:text-gold-400",
    badgeClass: "bg-gold-100 dark:bg-gold-900/30 text-gold-700 dark:text-gold-300",
    title: "Report & trace",
    description:
      "Anchor report hashes, record lifecycle events. An immutable audit trail, publicly readable.",
  },
];

const trustSignals: TrustSignal[] = [
  {
    icon: "i-lucide-mountain",
    iconBgClass: "bg-rebond-600",
    label: "Avalanche-native",
    description:
      "Sub-second finality on C-Chain. Production-grade, EVM-compatible, purpose-built for tokenized financial instruments.",
  },
  {
    icon: "i-lucide-hard-drive",
    iconBgClass: "bg-green-rebond-600",
    label: "Privacy-preserving",
    description:
      "Only the keccak256 hash lives on-chain. Documents stay off-chain — your storage, your rules.",
  },
  {
    icon: "i-lucide-key-round",
    iconBgClass: "bg-gold-600",
    label: "Fully sovereign",
    description:
      "Your wallet deploys the contract. Your wallet owns it. No admin keys, no override, no rent-seeking.",
  },
];
</script>

<style scoped>
.glitch-wrapper {
  position: relative;
  display: inline-block;
}

/* Pseudo-element base for glitch layers */
.glitch-wrapper::before,
.glitch-wrapper::after {
  content: attr(data-text);
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  opacity: 0;
  pointer-events: none;
}

.glitch-wrapper::before {
  color: #ff6b6b;
}

.glitch-wrapper::after {
  color: #4ecdc4;
}

/* Activate glitch layers when toggling */
.glitch-active {
  animation: glitch-text 300ms steps(3, end) forwards;
}

.glitch-wrapper:has(.glitch-active)::before {
  opacity: 0.8;
  animation: glitch-layer-1 300ms steps(4, end) forwards;
}

.glitch-wrapper:has(.glitch-active)::after {
  opacity: 0.8;
  animation: glitch-layer-2 300ms steps(4, end) forwards;
}

@keyframes glitch-text {
  0% {
    transform: none;
    opacity: 1;
  }
  10% {
    transform: skewX(-2deg) translateX(2px);
    opacity: 0.8;
  }
  20% {
    transform: skewX(3deg) translateX(-1px);
  }
  30% {
    transform: none;
    opacity: 0.6;
  }
  40% {
    transform: skewX(-1deg) translateX(3px);
    opacity: 0.9;
  }
  50% {
    transform: translateX(-2px);
    opacity: 0.7;
  }
  60% {
    transform: skewX(2deg);
  }
  70% {
    transform: none;
    opacity: 0.85;
  }
  80% {
    transform: skewX(-3deg) translateX(1px);
    opacity: 0.75;
  }
  90% {
    transform: translateX(-1px);
    opacity: 0.9;
  }
  100% {
    transform: none;
    opacity: 1;
  }
}

@keyframes glitch-layer-1 {
  0% {
    clip-path: inset(0 0 85% 0);
    transform: translateX(-3px);
  }
  25% {
    clip-path: inset(40% 0 30% 0);
    transform: translateX(3px) skewX(-2deg);
  }
  50% {
    clip-path: inset(70% 0 0 0);
    transform: translateX(-2px);
  }
  75% {
    clip-path: inset(10% 0 60% 0);
    transform: translateX(4px) skewX(1deg);
  }
  100% {
    clip-path: inset(0 0 100% 0);
    transform: none;
  }
}

@keyframes glitch-layer-2 {
  0% {
    clip-path: inset(60% 0 0 0);
    transform: translateX(3px);
  }
  25% {
    clip-path: inset(0 0 50% 0);
    transform: translateX(-4px) skewX(2deg);
  }
  50% {
    clip-path: inset(20% 0 40% 0);
    transform: translateX(2px);
  }
  75% {
    clip-path: inset(80% 0 0 0);
    transform: translateX(-3px) skewX(-1deg);
  }
  100% {
    clip-path: inset(100% 0 0 0);
    transform: none;
  }
}
</style>
