# ADR-004 — Authentication Provider: Privy vs Dynamic.xyz

**Date**: 2026-02-28
**Updated**: 2026-03-02
**Status**: Accepted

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

### Extended Analysis (2026-03-02)

| Criterion | Privy | Dynamic.xyz | Edge for Rebond |
|---|---|---|---|
| Vanilla JS SDK maturity | `@privy-io/js-sdk-core` — **175k dl/week**, 929 versions | `@dynamic-labs-sdk/client` — **29k dl/week**, 80 versions | **Privy** — 6× more battle-tested |
| JS SDK version | v0.60 (pre-1.0, highly active) | v0.13 (pre-1.0, young) | **Privy** |
| Embedded wallet architecture | Iframe-signer + TEE (key reconstituted client-side) | TSS-MPC + TEE (key never fully assembled) | **Dynamic** on paper |
| Signing latency | < 20 ms (documented) | Not specified (1 MPC round) | **Privy** |
| Free tier | 499 MAU | 1 000 MAU | **Dynamic** |
| Pricing model | Signature-based (can spike) | MAU-based (predictable) | **Dynamic** |
| Institutional / RWA clients | Fintech & trading (Hyperliquid) | Ondo Finance, Kraken, Maple (regulated finance) | **Dynamic** |
| Corporate backing | Independent, well-funded | Acquired by Fireblocks (institutional custody standard) | **Dynamic** |
| Vue integration pattern | Iframe mount + `postMessage` wiring | Event-driven API, slightly cleaner | **Dynamic** slightly |
| Community Vue package | 1 (immature, 0 dl/week) | None | Neither viable |
| Core JS documentation | Dedicated recipe, clear | Dedicated JS docs section | Tie |

### Deciding Factor

Rebond runs on **Nuxt 3 / Vue 3** — there is no React in the stack. The entire auth layer
will depend on a headless JS SDK wrapped in a custom Vue composable (`useAuth`). The
reliability and maturity of this SDK is therefore the **highest-weight criterion**.

Privy's `@privy-io/js-sdk-core` has 6× the weekly downloads and 10× the release history
compared to Dynamic's JS SDK. For an MVP where velocity matters, building on the more
proven headless SDK reduces integration risk.

Dynamic has compelling advantages (TSS-MPC key management, Fireblocks backing, RWA
alignment, better free tier), but its JS SDK is at v0.13 — too young to be a safe
foundation for a critical auth layer today.

---

## Decision

**Use Privy** as the authentication and embedded wallet provider for the MVP.

- Package: `@privy-io/js-sdk-core` (vanilla JS, no React dependency)
- Integration pattern: Nuxt client-side plugin → Vue composable `useAuth`
- Embedded wallets: iframe-signer + TEE model
- External wallets: MetaMask, Rabby, WalletConnect via Privy connectors
- viem integration: `createWalletClient({ transport: custom(privyProvider) })`

This decision will be **re-evaluated post-MVP** when Dynamic's JS SDK reaches v1.0
and the Fireblocks acquisition impact is clearer.

---

## Consequences

### Positive
- **Lower integration risk** — most mature headless JS SDK available, well-documented
  Core JS recipe, extensive release history
- **Fast signing** — sub-20 ms embedded wallet signatures reduce UX friction for
  on-chain anchoring operations
- **Free tier sufficient** — 499 MAU covers the entire MVP / demo phase
  (< 50 institutional users expected)

### Negative / Trade-offs
- **Iframe wiring** — the embedded wallet requires mounting a Privy iframe and handling
  `postMessage` communication manually. This is a client-side-only concern (Nuxt plugin)
  but adds integration surface compared to a fully headless approach.
- **Key management model** — iframe-signer reconstitutes the key client-side, which is
  less architecturally pure than Dynamic's TSS-MPC (key never assembled). For regulatory
  due diligence with institutional partners, this may need explanation.
- **Signature-based pricing** — at scale, frequent on-chain writes (document anchoring,
  lifecycle events) could drive signature costs. Monitor usage and evaluate pricing tier
  before production launch.

### Impact on E03
- E03-01 (Authentication flow): implement as a Nuxt plugin (`plugins/privy.client.ts`)
  exposing a `useAuth()` composable with `login()`, `logout()`, `user`, `walletAddress`,
  and `getProvider()` methods.
- E03-03 (Role admin UI): on-chain transactions will be signed via the Privy-provided
  EIP-1193 provider, passed to viem's `createWalletClient`.

### Re-evaluation Trigger
Re-evaluate this decision if any of the following occur:
- Dynamic.xyz JS SDK reaches v1.0 with stable embedded wallet support
- Privy deprecates `@privy-io/js-sdk-core` or introduces breaking iframe changes
- Regulatory review requires TSS-MPC key management specifically
