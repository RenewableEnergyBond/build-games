<!--
  Landing page — Institutional Fintech direction.

  Structure:
    1. Hero: clear value proposition, compliance framing, CTA
    2. Trust bar: key stats / proof points (on-chain anchors, roles, network)
    3. Features: three pillars (anchoring, roles, audit trail)

  Design notes:
    - Space Grotesk for all headings (modern yet credible)
    - Teal primary for trust, gold accent for CTAs
    - Compliance disclaimer is a first-class visual element, not an afterthought
-->
<template>
  <div>
    <!-- ── Hero ────────────────────────────────────────────────────────── -->
    <UPageHero
      title="Transparent bond financing, anchored on-chain"
      description="Rebond gives institutional stakeholders a tamper-evident audit trail for renewable energy bonds — built on Avalanche, designed for compliance."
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
            3 contracts
          </p>
          <p class="text-sm text-muted mt-1">
            Role · Document · Lifecycle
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
      title="Auditability for institutional stakeholders"
      description="A compliance-first transparency layer — no regulated process is replaced, every proof is on-chain."
      :features="[
        {
          icon: 'i-lucide-file-check',
          title: 'Document Anchoring',
          description:
            'Anchor document hashes on-chain for tamper-evident integrity verification. Sensitive files never touch the blockchain.',
        },
        {
          icon: 'i-lucide-shield-check',
          title: 'Role-Based Access',
          description:
            'On-chain role management mirrored to Supabase RLS. Issuers, operators, and viewers each see exactly what they should.',
        },
        {
          icon: 'i-lucide-clock',
          title: 'Lifecycle Audit Trail',
          description:
            'Every milestone — issuance, reports, coupons, maturity — is recorded on-chain with a permanent, verifiable timestamp.',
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
        Rebond provides an auditability layer only.
        Primary issuance, KYC/KYB, and the legal investor registry remain with the
        licensed MiFID intermediary. The on-chain layer does not replace regulated processes.
      </p>
    </section>
  </div>
</template>
