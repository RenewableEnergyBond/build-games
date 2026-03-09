# Rebond — Domain Model

## Overview

Rebond is **RWA infrastructure for tokenized debt securities on Avalanche**.
It enables issuers (financial institutions, corporates) to tokenize debt securities
(ERC-20 security tokens) on Avalanche C-Chain, manage an investor
whitelist, and publish verifiable reporting — all through a guided web interface.

> **Regulatory posture** — Rebond is a technical tool for the issuer.
> The issuer bears full regulatory responsibility for the issuance and explicitly
> accepts this obligation before deploying any token contract.
> Rebond does not perform distribution, secondary trading, settlement, or custody.

---

## Core Entities

### Bond Token
A tokenized debt security represented as an **ERC-20 security token** with transfer
restrictions. Each bond token is deployed as a separate smart contract via the `BondFactory`.

- **ERC-20 standard** — fungible, composable with DeFi and institutional tooling
- **Whitelist-gated transfers** — only addresses on the investor whitelist can receive tokens
- **Pausable** — the issuer can freeze all transfers (regulatory hold, corporate action)
- **Max supply** — hard cap set at deployment, enforced on-chain
- **RWA metadata on-chain** — nominal value, coupon rate, coupon frequency, issuance date,
  maturity date
- **Issuer engagement** — the deploying address must explicitly accept regulatory responsibility
  before the factory deploys the contract

**Token identifier**: each deployed `BondToken` has a unique contract address on C-Chain.

**Lifecycle states**

| State | Description | Triggered by |
|---|---|---|
| `DRAFT` | Security configured locally; contract not yet deployed | Creation form |
| `ISSUED` | Contract deployed on-chain; token is live | Successful deployment tx |
| `ACTIVE` | Investors whitelisted and tokens minted; reporting ongoing | First mint |
| `MATURED` | Bond has reached its maturity date | `MATURITY_REACHED` event |

### Investor Whitelist
An on-chain registry of addresses authorised to receive security tokens.

- Managed by the issuer (owner of the `BondToken` contract)
- Represents the on-chain reflection of off-chain KYC/KYB decisions
- Transfers to non-whitelisted addresses are rejected at the contract level
- Adding/removing investors emits `AddressWhitelisted` / `AddressRemovedFromWhitelist`

### Reporting Data
Structured project finance and ESG data published by the issuer post-issuance.

- Anchored on a dedicated **reporting contract** (`ReportingAnchor`) linked to the bond token
- Includes document hash (integrity proof) + metadata URI (structured data pointer)
- Publicly readable — any address can verify report integrity
- Types: ESG reports, performance reports, coupon notices, financial statements

### Lifecycle Event
A typed event recorded on-chain to mark a security lifecycle milestone.

| Event Type | Description |
|---|---|
| `ISSUANCE_COMPLETED` | Bond token contract deployed and issuance finalised by the issuer |
| `REPORT_PUBLISHED` | Reporting document published and anchored |
| `COUPON_SCHEDULED` | Coupon payment date recorded |
| `PAYMENT_CONFIRMED` | Coupon or redemption payment confirmed |
| `MATURITY_REACHED` | Bond reached its maturity date |

Each event references: `eventType`, `tokenAddress`, `docHash` (optional), `details`, `actor`, `timestamp`.

---

## Permission Model

| Actor | How identified | Capabilities |
|---|---|---|
| **Issuer** (bond owner) | `BondToken.owner() == walletAddress` | Tokenize securities, manage whitelist, mint, publish reporting, record lifecycle events |
| **Public** | No authentication required | Read-only access to all on-chain data (token info, reports, timeline) |

There is no separate role registry. The deployer of a `BondToken` (via `BondFactory`) is its
owner and has full control. All on-chain data is publicly readable.

---

## Key Workflows

### 1. Security Tokenization (Issuer Flow)
1. Issuer connects wallet and authenticates via Privy
2. Fills creation form: name, symbol, nominal value, coupon rate, frequency, dates, max supply
3. **☑️ Accepts regulatory responsibility** (mandatory checkbox — contract deployment blocked without it)
4. `BondFactory` deploys a new `BondToken` contract on Avalanche C-Chain
5. Token address appears in issuer dashboard (queried from on-chain registry)

### 2. Investor Whitelist Management
1. Issuer adds investor Ethereum addresses to the whitelist via the web interface
2. Each `whitelistAddress(address)` call emits an on-chain event
3. KYC/KYB verification is performed **off-chain** by the issuer — the whitelist is
   the on-chain reflection of that decision
4. Issuer can remove addresses if needed (revocation)

### 3. Token Minting
1. Issuer mints tokens to whitelisted investor addresses
2. `maxSupply` enforced on-chain — minting beyond the cap reverts
3. Each `mint(address, amount)` emits a standard ERC-20 `Transfer` event from `address(0)`

### 4. Reporting & Document Publishing
1. Issuer uploads report (PDF, structured data) → stored in Cloudflare R2
2. Client computes `keccak256` hash locally
3. Hash + metadata URI anchored on-chain via `ReportingAnchor`
4. `REPORT_PUBLISHED` lifecycle event recorded
5. Report is **publicly visible** — anyone can verify its integrity

### 5. Public Access
1. Any user with the bond token address can view:
   - Token metadata (name, symbol, supply, bond terms)
   - Investor count and whitelist status (public on-chain data)
   - Published reports with integrity verification
   - Lifecycle event timeline
2. No wallet or authentication required for read-only public data

---

## Compliance Boundaries

| In scope (Rebond — RWA infrastructure) | Out of scope (Issuer responsibility) |
|---|---|
| Token deployment infrastructure | KYC / KYB of investors |
| Whitelist management interface | Legal qualification of investors |
| Reporting publication & anchoring | Prospectus / regulatory filings |
| Lifecycle event recording | Distribution & settlement |
| Public transparency dashboard | Custody of investor funds |

> **Key principle**: Rebond provides the tool. The issuer assumes the regulatory obligation.
> This is enforced via the mandatory engagement checkbox before any contract deployment.
