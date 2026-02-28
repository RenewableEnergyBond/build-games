# Rebond MVP — Architecture Overview

## Stack Summary

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity ^0.8.26, Foundry, OpenZeppelin 5.x |
| Frontend | Nuxt 3 (Vue 3, TypeScript) |
| UI | Nuxt UI v3 (Tailwind CSS v4, Radix Vue) |
| Web3 | wagmi v2 (@wagmi/vue), viem v2 |
| Auth | Privy or Dynamic.xyz — see [ADR-004](adr/ADR-004-auth-provider.md) |
| Off-chain DB | Supabase (Postgres + RLS + Storage) |
| File storage | Cloudflare R2 (private, documents never on-chain) |
| IPFS metadata | Pinata |
| Indexing | Envio (on-chain event indexer) |
| CI/CD | GitHub Actions + Vercel |
| Linting | Biome |

---

## Monorepo Structure

```
apps/
  web/              → Nuxt 3 frontend
packages/
  contracts/        → Foundry project (src/, test/, script/)
  shared/           → ABIs, TypeScript types, constants
```

---

## Smart Contracts (Avalanche C-Chain)

### `DocumentAnchor.sol`
- Stores `keccak256` hash + metadata URI per document
- Emits `DocumentAnchored(bytes32 hash, string uri, address actor, uint256 timestamp)`

### `LifecycleEventLog.sol`
- Records typed lifecycle events (enum: `ISSUANCE`, `REPORT`, `COUPON`, `MATURITY`, …)
- Each event references an optional document anchor hash
- Emits `EventRecorded(EventType, bytes32 docHash, address actor, uint256 timestamp)`

### `RoleManager.sol`
- OpenZeppelin `AccessControl`
- Roles: `ISSUER_ROLE`, `OPERATOR_ROLE`, `VIEWER_ROLE`
- Every role grant/revoke is an on-chain auditable event

---

## Data Flow

```
User (browser)
  │
  ├─ Auth ──────────────────→ Privy / Dynamic
  │
  ├─ Project data / reports → Supabase (RLS enforced per role)
  │
  ├─ Document upload ───────→ Cloudflare R2 (private)
  │     └─ hash computed client-side (SHA-256 / keccak256)
  │
  ├─ Metadata pointer ──────→ Pinata (IPFS CID stored off-chain)
  │
  └─ On-chain writes ───────→ wagmi/viem → Avalanche C-Chain
                                  ├─ DocumentAnchor
                                  └─ LifecycleEventLog
                                          │
                                    Envio Indexer
                                    (audit timeline API)
```

---

## Indexing Layer (Envio)

Envio indexes on-chain events and exposes them via a GraphQL API, decoupling the frontend
from direct RPC calls for all read-heavy operations (event timeline, document anchor history,
role change history).

### Indexed Events

| Contract | Event | Consumed by |
|---|---|---|
| `DocumentAnchor` | `DocumentAnchored` | Document list, verification flow |
| `LifecycleEventLog` | `EventRecorded` | Audit trail timeline |
| `RoleManager` | `RoleGranted`, `RoleRevoked` | Role sync webhook → Supabase |

### Role Sync Flow

On-chain role changes propagate to Supabase automatically:

```
RoleManager.sol
  └─ emits RoleGranted / RoleRevoked
          │
     Envio Indexer
          │
     Webhook → Supabase Edge Function
          │
     user_roles table updated
          │
     RLS policies take effect immediately
```

The on-chain contract is the **source of truth**; Supabase is a read-optimised replica.
A short consistency window (typically seconds) is acceptable.
See [ADR-003](adr/ADR-003-role-mirroring.md) for the full rationale.

### GraphQL API

The Envio indexer exposes a GraphQL endpoint consumed by the frontend:

- `documentAnchors(projectId, cursor, limit)` — paginated anchors ordered by timestamp
- `lifecycleEvents(projectId, cursor, limit)` — paginated timeline ordered by timestamp

Both queries use cursor-based pagination to support projects with large event histories.

---

## Key Design Decisions

- **Sensitive documents never on-chain** — only their `keccak256` hash is anchored.
  See [ADR-002](adr/ADR-002-documents-off-chain.md).
- **Client-side hashing** — `keccak256` is computed in the browser via `viem` on the file's
  `ArrayBuffer`; the raw file never transits through a backend for hashing purposes.
- **Role mirroring** — on-chain roles (`AccessControl`) are mirrored in Supabase RLS for
  efficient read-only queries without RPC calls. Sync is driven by Envio indexer events →
  Supabase Edge Function. See [ADR-003](adr/ADR-003-role-mirroring.md).
- **Compliance framing** — the chain layer is an audit trail only; KYC/KYB and investor
  registry stay with the licensed MiFID intermediary.
- **Privy for institutional UX** — stakeholders can authenticate via email (embedded wallet)
  without prior crypto experience; no blockchain knowledge required.
