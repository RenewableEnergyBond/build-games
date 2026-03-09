# Rebond — RWA Infrastructure for Tokenized Securities on Avalanche

[![CI](https://github.com/RenewableEnergyBond/build-games/actions/workflows/ci.yml/badge.svg)](https://github.com/RenewableEnergyBond/build-games/actions/workflows/ci.yml)
[![Deploy](https://github.com/RenewableEnergyBond/build-games/actions/workflows/deploy.yml/badge.svg)](https://github.com/RenewableEnergyBond/build-games/actions/workflows/deploy.yml)
[![CodeQL](https://github.com/RenewableEnergyBond/build-games/actions/workflows/github-code-scanning/codeql/badge.svg)](https://github.com/RenewableEnergyBond/build-games/actions/workflows/github-code-scanning/codeql)
[![License: MIT](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

> Tokenize debt securities. Manage investor whitelists. Publish hash-verified reports. All on Avalanche C-Chain.

Rebond enables issuers to tokenize debt securities (ERC-20 security tokens) on
Avalanche, manage an investor whitelist, and anchor structured reporting with on-chain
integrity verification — all through a guided web interface.

> **Regulatory model** — Rebond is a technical tool for issuers. The issuer bears full
> regulatory responsibility and explicitly accepts this obligation before deploying any
> token contract. Rebond does not handle distribution, secondary trading, settlement,
> or custody.

---

## Documentation

| Document | Description |
|---|---|
| [Vision](docs/vision.md) | Product vision, problem statement, design principles, MVP scope |
| [Architecture](docs/architecture.md) | Stack, contracts, data flow, design decisions |
| [Domain Model](docs/domain.md) | Entities, roles, workflows, compliance boundaries |
| [Roadmap](docs/roadmap.md) | Post-MVP vision: Avalanche L1, ICM/Warp Messaging |
| [Deliverables](docs/deliverables.md) | Build Games KPIs and delivery checklist |
| [ADRs](docs/adr/) | Architecture Decision Records |
| [Contributing](CONTRIBUTING.md) | Development workflow and code quality guidelines |
| [Security](SECURITY.md) | Vulnerability disclosure policy |
| [License](LICENSE) | MIT |

---

## Monorepo Structure

```
apps/
  web/                → Nuxt 3 frontend (Vue 3, TypeScript, Nuxt UI v4)
    app/
      components/     → Vue components (LoginButton, UserMenu)
      composables/    → Reactive composables (useAuth, useViemClients)
      pages/          → File-based routing (/, /bonds/*)
      plugins/        → Client plugins (privy)
      types/          → TypeScript interfaces (auth)
packages/
  contracts/          → Foundry project (Solidity ^0.8.28, OpenZeppelin 5.x)
                        Platform: BondFactory, ReportingAnchor, LifecycleEventLog
                        Per-security: BondToken (ERC-20 + whitelist + pausable + RWA metadata)
  shared/             → ABIs, TypeScript types, constants, deployment addresses
docs/
  adr/                → Architecture Decision Records
backlog/              → Epic-level user stories (E01–E08)
```

---

## Prerequisites

| Tool | Version | Install |
|---|---|---|
| Node.js | ≥ 20 | [nodejs.org](https://nodejs.org) |
| pnpm | ≥ 9 | `npm install -g pnpm` |
| Foundry | latest | `curl -L https://foundry.paradigm.xyz \| bash && foundryup` |

### External Services

| Service | Purpose | Dashboard |
|---|---|---|
| [Privy](https://dashboard.privy.io) | Authentication (email OTP + embedded wallet) | Get your App ID |
| Avalanche Fuji | Testnet for contract deployment | [Faucet](https://faucet.avax.network) |

---

## Getting Started

```bash
# Clone and install dependencies
git clone https://github.com/RenewableEnergyBond/build-games.git
cd build-games
pnpm install

# Copy environment variables and fill in values
cp apps/web/.env.example apps/web/.env
# Required: NUXT_PUBLIC_PRIVY_APP_ID

# Compile smart contracts
pnpm --filter @rebond/contracts build   # or: cd packages/contracts && forge build

# Run contract tests
pnpm --filter @rebond/contracts test    # or: cd packages/contracts && forge test

# Start frontend dev server
pnpm --filter @rebond/web dev           # or: cd apps/web && pnpm dev

# Lint and format check (from root)
pnpm lint
pnpm format --check
```

---

## CI

CI runs on every push and pull request to `main`:

- **Lint & Format** — Biome check
- **Smart Contracts** — `forge build` + `forge test`
- **Type-check** — Nuxt TypeScript verification
- **Deploy** — Cloudflare Pages (main branch only)
- **CodeQL** — Static analysis security scanning
- **Dependabot** — Automated dependency updates

---

## Disclaimer

**For professional / qualified investors only. Capital at risk. Limited liquidity.**

This software is a prototype produced for the Avalanche Build Games 2026 programme.
It does not constitute financial advice, an offer to sell securities, or a regulated service.
The issuer assumes full regulatory responsibility for any security token deployed via this platform.
