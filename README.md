# Rebond — Compliance-First Renewable Bond Financing

> Transparency and auditability layer for renewable energy bond financing on Avalanche C-Chain.

Rebond enables licensed investment firms to anchor key documents and record bond lifecycle events
on-chain, producing a tamper-evident audit trail for professional stakeholders.
It is **not** a trading or placement platform.

> **Compliance notice** — Primary issuance, KYC/KYB, and the legal investor registry remain under
> the responsibility of a **licensed MiFID intermediary**. The blockchain layer provides auditability
> and operational efficiency; it does not replace regulated processes.

---

## Documentation

| Document | Description |
|---|---|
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
      components/     → Vue components (LoginButton, UserMenu, RequireRole, admin/*)
      composables/    → Reactive composables (useAuth, usePermissions, useRoleManager…)
      middleware/     → Nuxt route guards (auth middleware)
      pages/          → File-based routing (/, /admin/roles)
      plugins/        → Client plugins (privy, supabase)
      types/          → TypeScript interfaces (auth, roles)
    server/
      utils/          → Server-only Supabase client (service role)
packages/
  contracts/          → Foundry project (Solidity ^0.8.28, OpenZeppelin 5.x)
  shared/             → ABIs, TypeScript types, constants, deployment addresses
docs/
  adr/                → Architecture Decision Records
supabase/
  migrations/         → SQL migrations (user_roles table, RLS policies)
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
| [Supabase](https://supabase.com) | Off-chain role mirror, RLS-enforced queries | Create a project, run migration |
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
# Required: NUXT_PUBLIC_PRIVY_APP_ID, NUXT_PUBLIC_SUPABASE_URL,
#           NUXT_PUBLIC_SUPABASE_ANON_KEY, SUPABASE_SERVICE_ROLE_KEY

# Run the Supabase migration (in Supabase SQL Editor or via CLI)
# → supabase/migrations/20260302000000_user_roles.sql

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

![CI](https://github.com/RenewableEnergyBond/build-games/actions/workflows/ci.yml/badge.svg)

CI runs on every push and pull request to `main`:

- Biome lint + format check
- `forge build` + `forge test`
- Nuxt TypeScript type-check

---

## Disclaimer

**For professional / qualified investors only. Capital at risk. Limited liquidity.**

This software is a prototype produced for the Avalanche Build Games programme.
It does not constitute financial advice, an offer to sell securities, or a regulated service.
