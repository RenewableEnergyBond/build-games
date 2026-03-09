# Rebond — Product Vision

## Problem

Debt securities issuance is a structurally opaque process. Investors receive periodic PDF reports
(when they receive anything at all), have no way to independently verify data integrity,
and rely entirely on the issuer’s goodwill for transparency. For green and social bonds in
particular, the gap between what is promised and what is reported is a known market failure.

At the same time, the operational cost of legacy issuance infrastructure keeps the debt capital
market inaccessible to mid-market issuers: corporates, project finance vehicles, and renewable
energy operators who issue securities in the €5M–€50M range face disproportionate overhead
from custodians, CSDs, and compliance intermediaries.

---

## Vision

**Rebond is RWA infrastructure for tokenized securities with verifiable reporting — on Avalanche.**

We provide issuers with a guided web interface to:

1. **Tokenize a debt security** — an ERC-20 security token with transfer restrictions,
   investor whitelist, and RWA metadata stored on-chain
2. **Manage investors** — maintain an on-chain whitelist reflecting off-chain KYC decisions,
   mint tokens to qualified investors
3. **Publish verifiable reporting** — anchor report hashes on-chain so any third party
   can verify integrity without relying on the issuer’s word
4. **Track the asset lifecycle** — record typed milestones on-chain (issuance, coupons,
   payments, maturity) creating an immutable audit trail

The result is a **verifiable, publicly readable security record** that exists as long as
Avalanche exists — independent of Rebond as a company.

---

## Target User

**The issuer**: a financial institution, corporate, or project finance vehicle that wants to
tokenize a debt security and publish transparent reporting to investors and the public.

The MVP targets issuers who:
- Are comfortable with basic blockchain concepts (wallet, transaction)
- Bear their own regulatory obligations (we do not advise)
- Want transparency as a feature, not a burden

Non-crypto-native issuers are supported via **Privy embedded wallets** (email OTP → wallet
auto-created, no MetaMask required).

---

## What Rebond Is

| Capability | Description |
|---|---|
| Security token deployment | ERC-20 security token, one contract per issuance |
| Investor whitelist | On-chain, managed by the issuer |
| Token minting | To whitelisted addresses, capped at `maxSupply` |
| Reporting publication | Document hash anchored on-chain + metadata URI |
| Lifecycle events | Typed on-chain milestones (coupon, payment, maturity) |
| Public security page | Token info, reports, timeline — no authentication required |

---

## What Rebond Is Not

Rebond is **RWA infrastructure for issuers**. It explicitly does not:

| Out of scope | Why |
|---|---|
| KYC / KYB of investors | The issuer is responsible for qualifying their investors |
| Prospectus / regulatory filing | Legal counsel required, not a software problem |
| Distribution & placement | No dealer, no secondary market, no order book |
| Settlement / custody | No cash leg, no DvP — Rebond moves tokens, not money |
| Investment advice | We build infrastructure, not financial services |

> The issuer must explicitly accept these obligations via a **mandatory engagement checkbox**
> before any contract deployment. This is enforced at the smart contract level.

---

## Design Principles

**1. On-chain truth, minimal on-chain storage**  
RWA metadata, whitelist, and event types live on-chain. Documents never do — only
their `keccak256` hash is anchored. What is on-chain is public and permanent.

**2. Ownership = permission**  
The deployer of a `BondToken` (via `BondFactory`) is its owner. All issuer operations
check `BondToken.owner() == msg.sender`. No role registry, no admin keys, no off-chain
permission table.

**3. Open access, explicit responsibility**  
Any wallet can deploy a security token — there is no issuer whitelist or platform approval.
The issuer engagement acceptance replaces gatekeeping with explicit, on-chain commitment.

**4. Public by default**  
All on-chain data is publicly readable. The public security page requires no wallet and no
authentication. Transparency is the core value proposition, not a privacy concern.

---

## MVP Scope (Avalanche Build Games Stage 2)

The MVP delivers the complete issuer flow:

```
Connect wallet → Tokenize security → Whitelist investors → Mint tokens
→ Publish reports → Record lifecycle events → Public security page
```

Contracts deploy to **Avalanche Fuji testnet**. The frontend is deployed on Cloudflare Pages.

See [deliverables.md](deliverables.md) for KPIs and demo requirements.

---

## Post-MVP Direction

| Horizon | Direction |
|---|---|
| Near term | ERC-3643 (T-REX) for institutional-grade compliance modules |
| Medium term | Dedicated Avalanche L1 for permissioned RWA operations |
| Long term | ICM/Warp relay to C-Chain for cross-chain audit anchoring |

See [roadmap.md](roadmap.md) for full post-MVP analysis.
