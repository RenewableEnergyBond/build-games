<template>
  <div>
    <UPageHero
      title="Rebond"
      description="Compliance-first transparency and auditability layer for renewable energy bond financing on Avalanche C-Chain."
      :links="[
        {
          label: 'Documentation',
          to: 'https://github.com/RenewableEnergyBond/build-games',
          target: '_blank',
          trailingIcon: 'i-lucide-arrow-right',
          size: 'xl',
        },
      ]"
    />

    <UPageSection
      id="features"
      title="Auditability for Institutional Stakeholders"
      description="A tamper-evident audit trail for renewable energy bonds — built on Avalanche, designed for compliance."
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
  </div>
</template>
