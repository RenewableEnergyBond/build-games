# ADR-004 — Authentication Provider: Privy vs Dynamic.xyz

**Date**: 2026-02-28
**Status**: Proposed

---

## Context

Rebond targets professional stakeholders (issuers, operators, institutional viewers) who may
have no prior crypto experience. The authentication layer must satisfy two constraints:

1. **Embedded wallet creation** — email-only users must receive a wallet transparently so they
   can sign on-chain transactions without managing a seed phrase
2. **External wallet support** — users who already hold a wallet (MetaMask, Rabby, WalletConnect)
   must be able to connect it directly

Both **Privy** and **Dynamic.xyz** meet these requirements. A decision is needed before
implementing E03 (Roles & Permissions) to avoid rework.

### Evaluation Criteria

| Criterion | Privy | Dynamic.xyz |
|---|---|---|
| Embedded wallets (email → wallet) | ✅ First-class support | ✅ First-class support |
| External wallet connectors | ✅ Broad (MetaMask, WalletConnect, Coinbase) | ✅ Broad (MetaMask, WalletConnect, Coinbase) |
| Vue / Nuxt SDK | ⚠️ No official Vue SDK — vanilla JS adapter required | ⚠️ No official Vue SDK — React-first, vanilla JS possible |
| Avalanche C-Chain support | ✅ Supported | ✅ Supported |
| wagmi/viem integration | ✅ Native wagmi connector | ✅ Native viem integration |
| Pricing (MVP / testnet) | ✅ Free tier sufficient for MVP | ✅ Free tier sufficient for MVP |
| Institutional branding | ✅ White-label UI | ✅ White-label UI |
| Multi-chain (post-MVP L1) | ✅ Multi-chain ready | ✅ Multi-chain ready |

### Key Differentiator

Neither provider ships an official **Vue / Nuxt** SDK. Both are React-first ecosystems.
The integration will require a vanilla JS adapter wrapping the provider's core SDK into
a Vue composable (`useAuth`). The effort is comparable for both options.

## Decision

<!-- To be decided — update this section and change status to Accepted once chosen. -->

## Consequences

<!-- To be filled once the decision is made. Expected consequences include:
- Choice of SDK package and integration pattern (vanilla JS adapter → Vue composable)
- Impact on E03-01 (Authentication flow) implementation
- Potential lock-in considerations for post-MVP multi-chain support
-->
