<!--
  Landing page — Bond Tokenisation Platform.

  Structure:
    1. Hero: clear value proposition, issuer-centric, CTA
    2. Trust bar: key stats / proof points
    3. Features: three pillars (tokenisation, whitelist, reporting)

  Design notes:
    - Space Grotesk for all headings (modern yet credible)
    - Teal primary for trust, gold accent for CTAs
    - Compliance disclaimer is a first-class visual element, not an afterthought
-->
<template>
  <div>
    <!-- ── Hero ────────────────────────────────────────────────────────── -->
    <UPageHero
      title="Bond tokenisation & reporting, anchored on Avalanche"
      description="Rebond lets issuers deploy ERC-20 security tokens, manage an investor whitelist, and publish verifiable structured reporting — with on-chain integrity anchoring."
      :links="[
        {
          label: 'View documentation',
          to: 'https://github.com/RenewableEnergyBond/build-games',
          target: '_blank',
          trailingIcon: 'i-lucide-arrow-right',
          size: 'xl',
        },
        {
          label: 'Avalanche Build Games 2026',
          to: 'https://www.avax.network/',
          target: '_blank',
          variant: 'outline',
          size: 'xl',
        },
      ]"
    />

    <!-- ── Trust bar ───────────────────────────────────────────────────── -->
    <section class="border-y border-neutral-200 dark:border-neutral-800 bg-neutral-50 dark:bg-neutral-900/50">
      <div class="mx-auto max-w-7xl px-4 py-6 grid grid-cols-1 sm:grid-cols-3 gap-6 text-center">
        <div>
          <p class="text-2xl font-bold text-primary-700 dark:text-primary-400">
            Avalanche C-Chain
          </p>
          <p class="text-sm text-muted mt-1">
            Production-grade L1 network
          </p>
        </div>
        <div>
          <p class="text-2xl font-bold text-primary-700 dark:text-primary-400">
            ERC-20 Security Tokens
          </p>
          <p class="text-sm text-muted mt-1">
            Whitelist · Pausable · Bond metadata
          </p>
        </div>
        <div>
          <p class="text-2xl font-bold text-primary-700 dark:text-primary-400">
            100% off-chain docs
          </p>
          <p class="text-sm text-muted mt-1">
            Only hashes touch the chain
          </p>
        </div>
      </div>
    </section>

    <!-- ── Features ────────────────────────────────────────────────────── -->
    <UPageSection
      id="features"
      title="A complete issuer toolkit for tokenised bonds"
      description="Deploy, manage, and report — all from a single guided interface."
      :features="[
        {
          icon: 'i-lucide-coins',
          title: 'Bond Tokenisation',
          description:
            'Deploy ERC-20 security tokens via a guided form with bond metadata, issuer engagement, and on-chain deployment.',
        },
        {
          icon: 'i-lucide-shield-check',
          title: 'Investor Whitelist',
          description:
            'Manage who can hold your tokens. Add or remove addresses from the on-chain whitelist before minting.',
        },
        {
          icon: 'i-lucide-file-check',
          title: 'Verified Reporting',
          description:
            'Publish reports with on-chain hash anchoring. Anyone can verify document integrity without trusting an intermediary.',
        },
      ]"
    />

    <!-- ── Compliance notice ───────────────────────────────────────────── -->
    <section class="mx-auto max-w-3xl px-4 pb-16 text-center">
      <UBadge
        label="Compliance notice"
        variant="subtle"
        icon="i-lucide-info"
        size="sm"
      />
      <p class="mt-3 text-sm text-muted leading-relaxed">
        Rebond is a technical tool — the issuer bears full regulatory responsibility
        and explicitly accepts this obligation before deploying any token contract.
        Rebond does not handle distribution, secondary trading, settlement, or custody.
      </p>
    </section>
  </div>
</template>
