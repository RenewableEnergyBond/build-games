<!--
  Landing page — Rebond Bond Tokenisation Platform.

  Vision: "Rebond makes bond issuance simple, transparent, and verifiable — on Avalanche."
  Target: mid-market issuers (€5M–€50M) — corporates, project finance vehicles,
          renewable energy operators.

  Structure:
    1. Hero: dark teal bg, grid texture, gold "verify.", custom CTAs
    2. Stats strip: dark rebond-950, four architectural proof points
    3. Problem: teal-tinted, left-accent pain cards
    4. Capabilities: bento grid — asymmetric 2+1 / 1+2 layout, primary as surface fill
    5. How it works: numbered step badges, green-tinted section
    6. Trust signals: full primary teal bg (rebond-700), inverted — premium finish
    7. Compliance: clean centered, RebondWordmark

  Design direction (2026):
    - Hero: dark brand surface, subtle grid texture, radial glow — bold institutional fintech
    - Bento grid layout for capabilities — asymmetric cards, primary teal as fill
    - Full-bleed primary teal for trust signals — inverted, premium finish
    - Gold as the primary CTA accent and highlight colour
    - Primary colour used as surface fill, not just icon tints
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
          Bond tokenisation platform · Avalanche C-Chain
        </div>

        <!-- Main heading -->
        <h1 class="text-4xl sm:text-5xl lg:text-[4.5rem] font-bold text-white tracking-tight leading-[1.05]">
          Bond issuance that<br />
          investors can <span class="text-gold-400">verify.</span>
        </h1>

        <!-- Description -->
        <p class="mt-6 text-lg text-rebond-200 max-w-2xl mx-auto leading-relaxed">
          <RebondWordmark :inverted="true" /> lets mid-market issuers deploy tokenised bonds on
          Avalanche, manage their investor whitelist, and publish structured reporting with
          cryptographic integrity — no custodian, no CSD, no intermediary.
        </p>

        <!-- CTAs -->
        <div class="mt-10 flex flex-col sm:flex-row items-center justify-center gap-4">
          <NuxtLink
            to="#how-it-works"
            class="inline-flex items-center gap-2 rounded-full bg-gold-400 hover:bg-gold-300 text-rebond-950 font-semibold px-7 py-3.5 text-sm transition-colors"
          >
            Start issuing
            <UIcon name="i-lucide-arrow-right" class="size-4" />
          </NuxtLink>
          <NuxtLink
            to="#features"
            class="inline-flex items-center gap-2 rounded-full border border-rebond-600 hover:border-rebond-400 text-rebond-100 hover:text-white px-7 py-3.5 text-sm transition-colors"
          >
            See capabilities
          </NuxtLink>
        </div>
      </div>
    </section>

    <!-- ── Stats strip ────────────────────────────────────────────────── -->
    <section class="bg-rebond-950 border-b border-rebond-800">
      <div class="mx-auto max-w-5xl px-4 py-4">
        <div class="flex flex-col sm:flex-row items-center justify-center divide-y sm:divide-y-0 sm:divide-x divide-rebond-800">
          <div v-for="stat in statsStrip" :key="stat.label" class="px-8 py-3 text-center">
            <p class="text-[10px] uppercase tracking-widest text-rebond-500 mb-0.5">{{ stat.label }}</p>
            <p class="text-sm font-semibold text-white">{{ stat.value }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Problem statement ───────────────────────────────────────────── -->
    <section class="bg-rebond-50/60 dark:bg-rebond-950/20 border-b border-rebond-100 dark:border-rebond-900 py-20">
      <div class="mx-auto max-w-5xl px-4">
        <div class="grid grid-cols-1 md:grid-cols-2 gap-12 items-center">
          <div>
            <UBadge label="The problem" variant="subtle" icon="i-lucide-alert-circle" size="sm" class="mb-5" />
            <h2 class="text-3xl font-bold text-primary-800 dark:text-primary-200 leading-snug">
              Bond reporting is still<br />a black box.
            </h2>
            <p class="mt-5 text-base text-muted leading-relaxed">
              Investors receive periodic PDFs — when they receive anything at all. There is no way
              to independently verify data integrity, and green bonds in particular suffer a
              well-documented reporting gap between what is promised and what is published.
            </p>
            <p class="mt-3 text-base text-muted leading-relaxed">
              Mid-market issuers in the €5M–€50M range face disproportionate overhead from
              custodians, CSDs, and compliance intermediaries — infrastructure designed for deals
              ten times their size.
            </p>
          </div>
          <div class="flex flex-col gap-3">
            <div
              v-for="pain in painPoints"
              :key="pain.label"
              class="flex items-start gap-4 rounded-xl border border-rebond-100 dark:border-rebond-800 bg-white dark:bg-rebond-900/40 px-5 py-4 border-l-4"
              :style="{ borderLeftColor: pain.accentColor }"
            >
              <UIcon :name="pain.icon" :class="['mt-0.5 shrink-0 size-5', pain.iconColorClass]" />
              <div>
                <p class="text-sm font-semibold text-neutral-900 dark:text-white">{{ pain.label }}</p>
                <p class="text-xs text-muted mt-0.5 leading-relaxed">{{ pain.description }}</p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Capabilities — Bento grid ────────────────────────────────────── -->
    <section id="features" class="py-20 px-4">
      <div class="mx-auto max-w-5xl">
        <div class="text-center mb-12">
          <UBadge label="Capabilities" variant="subtle" icon="i-lucide-layers" size="sm" class="mb-4" />
          <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
            A complete issuer toolkit
          </h2>
          <p class="mt-2 text-base text-muted max-w-xl mx-auto">
            Four integrated capabilities — from deployment to lifecycle reporting — in a single guided interface.
          </p>
        </div>

        <!-- Row 1: large (2 cols) + small (1 col) -->
        <div class="grid grid-cols-1 md:grid-cols-3 gap-4">
          <!-- A — Deploy (light teal surface) -->
          <div class="md:col-span-2 rounded-2xl bg-rebond-50 dark:bg-rebond-950/60 border border-rebond-200 dark:border-rebond-800 p-8 flex flex-col">
            <div class="inline-flex items-center justify-center size-11 rounded-xl bg-rebond-700 text-white mb-5 shrink-0">
              <UIcon name="i-lucide-coins" class="size-5" />
            </div>
            <h3 class="text-lg font-bold text-rebond-900 dark:text-white">Deploy a tokenised bond</h3>
            <p class="mt-2 text-sm text-muted leading-relaxed flex-1">
              Configure your bond instrument — nominal value, coupon, maturity — and deploy an
              ERC-20 security token on Avalanche C-Chain in minutes. Metadata lives on-chain, permanently.
            </p>
            <div class="mt-6 flex flex-wrap gap-2">
              <span
                v-for="tag in ['ERC-20', 'Max supply', 'Bond metadata', 'Pausable']"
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
            <h3 class="text-lg font-bold text-white">Trace the bond lifecycle</h3>
            <p class="mt-2 text-sm text-rebond-300 leading-relaxed flex-1">
              Record typed milestones on-chain: issuance, coupons, payments, maturity. An immutable,
              publicly readable audit trail that persists as long as Avalanche does.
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
    <section id="how-it-works" class="bg-green-rebond-50/40 dark:bg-green-rebond-950/10 border-y border-green-rebond-100 dark:border-green-rebond-900 py-20">
      <div class="mx-auto max-w-5xl px-4">
        <div class="text-center mb-12">
          <UBadge label="How it works" variant="subtle" color="secondary" icon="i-lucide-map" size="sm" class="mb-4" />
          <h2 class="text-3xl font-bold text-neutral-900 dark:text-white">
            From intent to issuance in four steps
          </h2>
          <p class="mt-2 text-base text-muted">
            No MetaMask required — email login via Privy creates your wallet automatically.
          </p>
        </div>
        <div class="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <div
            v-for="(step, index) in steps"
            :key="step.title"
            class="flex flex-col rounded-2xl border border-neutral-200 dark:border-neutral-700 bg-white dark:bg-neutral-800/60 p-6"
          >
            <span :class="['inline-flex items-center justify-center size-8 rounded-full text-xs font-bold mb-4 shrink-0 self-start', step.badgeClass]">
              {{ index + 1 }}
            </span>
            <UIcon :name="step.icon" :class="['size-6 mb-3', step.iconColorClass]" />
            <h3 class="text-sm font-semibold text-neutral-900 dark:text-white">{{ step.title }}</h3>
            <p class="text-xs text-muted mt-1.5 leading-relaxed">{{ step.description }}</p>
          </div>
        </div>
      </div>
    </section>

    <!-- ── Trust signals — full primary fill ────────────────────────────── -->
    <section class="bg-rebond-700 dark:bg-rebond-900 py-16">
      <div class="mx-auto max-w-5xl px-4 grid grid-cols-1 sm:grid-cols-3 gap-10 text-center">
        <div v-for="signal in trustSignals" :key="signal.label">
          <div :class="['inline-flex items-center justify-center size-12 rounded-xl mb-4', signal.iconBgClass]">
            <UIcon :name="signal.icon" class="size-6 text-white" />
          </div>
          <p class="text-sm font-semibold text-white">{{ signal.label }}</p>
          <p class="text-xs text-rebond-200 mt-1.5 leading-relaxed">{{ signal.description }}</p>
        </div>
      </div>
    </section>

    <!-- ── Compliance notice ───────────────────────────────────────────── -->
    <section class="mx-auto max-w-3xl px-4 py-16 text-center">
      <UBadge label="Regulatory notice" variant="subtle" icon="i-lucide-scale" size="sm" />
      <p class="mt-3 text-sm text-muted leading-relaxed">
        <RebondWordmark /> is a <strong class="text-neutral-700 dark:text-neutral-300">technical tool for issuers</strong>.
        The issuer bears full regulatory responsibility and explicitly accepts this obligation
        before deploying any token contract. <RebondWordmark /> does not handle KYC, prospectus
        filing, distribution, secondary trading, settlement, or custody.
      </p>
    </section>
  </div>
</template>

<script setup lang="ts">
interface StatStrip {
  label: string;
  value: string;
}

interface PainPoint {
  icon: string;
  iconColorClass: string;
  accentColor: string;
  label: string;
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

const statsStrip: StatStrip[] = [
  { label: "Network", value: "Avalanche C-Chain" },
  { label: "Token standard", value: "ERC-20 security token" },
  { label: "Documents", value: "100% off-chain, hash-anchored" },
  { label: "Auth", value: "Email → wallet via Privy" },
];

const painPoints: PainPoint[] = [
  {
    icon: "i-lucide-eye-off",
    iconColorClass: "text-rose-500",
    accentColor: "#f43f5e",
    label: "No verifiable reporting",
    description:
      "Investors cannot independently check whether a published document is authentic or has been modified.",
  },
  {
    icon: "i-lucide-building-2",
    iconColorClass: "text-rose-400",
    accentColor: "#fb7185",
    label: "Infrastructure built for large deals",
    description:
      "Custodians, CSDs, and intermediaries are designed for €500M+ transactions — not the €5M–€50M mid-market range.",
  },
  {
    icon: "i-lucide-leaf",
    iconColorClass: "text-green-rebond-500",
    accentColor: "#4a9f6d",
    label: "Green bond greenwashing risk",
    description: "ESG commitments without cryptographic traceability are unverifiable claims.",
  },
];

const steps: Step[] = [
  {
    icon: "i-lucide-wallet",
    iconColorClass: "text-secondary-500 dark:text-secondary-400",
    badgeClass: "bg-secondary-100 dark:bg-secondary-900 text-secondary-700 dark:text-secondary-300",
    title: "Connect your wallet",
    description:
      "Log in with your email — Privy creates a non-custodial wallet automatically. No MetaMask or seed phrase required.",
  },
  {
    icon: "i-lucide-settings-2",
    iconColorClass: "text-primary-600 dark:text-primary-400",
    badgeClass: "bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300",
    title: "Configure your bond",
    description:
      "Fill in the guided form: name, symbol, nominal value, coupon rate, maturity date, and max supply.",
  },
  {
    icon: "i-lucide-rocket",
    iconColorClass: "text-primary-600 dark:text-primary-400",
    badgeClass: "bg-primary-100 dark:bg-primary-900 text-primary-700 dark:text-primary-300",
    title: "Deploy on Avalanche",
    description:
      "Accept the regulatory engagement and deploy your ERC-20 security token in a single on-chain transaction.",
  },
  {
    icon: "i-lucide-file-check-2",
    iconColorClass: "text-gold-600 dark:text-gold-400",
    badgeClass: "bg-gold-100 dark:bg-gold-900/30 text-gold-700 dark:text-gold-300",
    title: "Report and trace",
    description:
      "Publish structured reports with on-chain hash anchoring and record lifecycle milestones as they occur.",
  },
];

const trustSignals: TrustSignal[] = [
  {
    icon: "i-lucide-zap",
    iconBgClass: "bg-rebond-600",
    label: "Avalanche C-Chain",
    description: "Sub-second finality on a production-grade, EVM-compatible network.",
  },
  {
    icon: "i-lucide-lock-keyhole",
    iconBgClass: "bg-green-rebond-600",
    label: "Documents never on-chain",
    description:
      "Only the keccak256 hash is anchored. Your files stay where you choose to store them.",
  },
  {
    icon: "i-lucide-key-round",
    iconBgClass: "bg-gold-600",
    label: "You own your contract",
    description:
      "BondToken.owner() is your wallet. No admin keys, no platform override, no lock-in.",
  },
];
</script>
