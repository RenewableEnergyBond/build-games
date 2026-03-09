# Rebond — Post-MVP Roadmap

This document outlines the planned evolution of the platform beyond the MVP scope.
None of these items are required for the Avalanche Build Games Stage 2 delivery.
Prioritisation is subject to regulatory review and partnership agreements.

---

## 1. ERC-3643 (T-REX) Compliance

**Motivation**: The MVP uses a simplified ERC-20 with whitelist and transfer restrictions.
For production-grade security token issuance, the platform should adopt the **ERC-3643**
standard (T-REX), which is becoming the institutional standard in the EU (MiCA-aligned).

**What it adds**:
- **ONCHAINID** — decentralised identity claims attached to investor addresses
- **Compliance modules** — configurable transfer rules (country restrictions, investor caps,
  lock-up periods)
- **Trusted Issuers Registry** — on-chain registry of KYC/claim issuers
- **Interoperability** — ERC-3643 tokens are recognised by Securitize, Tokeny, and other
  institutional platforms on Avalanche

**Approach**: Replace the custom whitelist mechanism with the full T-REX contract suite.
Existing `BondToken` instances would remain operational; new issuances would use the
upgraded standard.

---

## 2. Dedicated Avalanche L1

**Motivation**: As Rebond scales to multiple issuers and live securities portfolios, enterprise-grade
requirements emerge that a shared public network cannot fully satisfy:

- **Network-level permissioning** — restrict the validator set to known, regulated entities
- **Higher throughput** — support high-frequency reporting events across many concurrent bonds
- **Custom fee structures** — predictable, stable transaction costs suitable for institutional
  budget planning
- **SLA guarantees** — uptime commitments not achievable on a shared public network

**Approach**: Deploy a dedicated Avalanche L1 (via AvaCloud) for permissioned RWA operations,
following the model established by Progmat and Securitize on Avalanche. Maintain a **public
audit anchor on C-Chain** for external verifiability.

See [ADR-001](adr/ADR-001-avalanche-cchain.md) — the C-Chain decision explicitly anticipates
this evolution.

---

## 3. Avalanche Warp Messaging / Interchain Messaging (ICM)

**Motivation**: The dual-layer architecture (private L1 + public C-Chain) creates a cross-chain
communication requirement:

- Lifecycle events and report anchors recorded on the private L1 must be relayed to C-Chain
  for public auditability
- A trusted bridge introduces a new failure point and trust assumption

**Approach**: Use **Avalanche Warp Messaging (AWM) / Interchain Messaging (ICM)** to relay
events from the private L1 to a lightweight `PublicAuditAnchor` contract on C-Chain.

---

## 4. Distribution & Secondary Market Integration

**Motivation**: The MVP explicitly excludes distribution, transfers, and settlement.
Post-MVP, the platform could integrate with regulated distribution channels.

**Potential integrations**:
- **Securitize** — use their licensed infrastructure for investor onboarding and settlement
- **DvP settlement** — delivery versus payment using stablecoins (USDC on Avalanche)
- **Secondary transfer rules** — enforce holding periods, transfer limits via ERC-3643
  compliance modules

---

## 5. ISIN / Regulatory Identifier Integration

When bonds reach the stage of requiring a formal ISIN or equivalent regulatory identifier,
the security token metadata can reference it. This requires coordination with a CSD (Central
Securities Depository) and potentially the issuer's regulatory authority.

---

## 6. Enhanced Reporting & ESG

- Machine-readable ESG data feeds: structured JSON anchored alongside PDF reports
- Integration with third-party ESG rating providers and carbon registries
- Automated CO₂ avoidance calculation derived from energy production data
- Coupon payment tracking with on-chain confirmation

---

## 7. Multi-Issuer Platform

Extend the platform to support multiple independent issuers, each with their own
securities portfolio, whitelist management, and reporting dashboard. This requires:
- Issuer onboarding workflow with identity verification
- Per-issuer dashboards and analytics
- Platform-level admin oversight

---

> Items on this roadmap are indicative. Any feature involving regulated financial operations
> must be reviewed with appropriate legal counsel before implementation.
