# Rebond — Architecture Overview

## Stack Summary

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity ^0.8.28, Foundry, OpenZeppelin 5.x |
| Frontend | Nuxt 3 (Vue 3, TypeScript) |
| UI | Nuxt UI v4 (Tailwind CSS v4, Reka UI) |
| Web3 | viem v2 (direct — no wagmi wrapper) |
| Auth | Privy (`@privy-io/js-sdk-core`) — see [ADR-003](adr/ADR-003-auth-provider.md) |
| File storage | Cloudflare R2 (private, documents never on-chain) |
| IPFS metadata | Pinata |
| Indexing | Envio (on-chain event indexer) |
| CI/CD | GitHub Actions + Cloudflare Pages |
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

### Platform Contracts (deployed once)

Platform-level contracts are implemented in `packages/contracts/src/` with full test
coverage in `packages/contracts/test/`. Deploy script: `packages/contracts/script/Deploy.s.sol`.

#### `BondFactory.sol`
- Deploys new `BondToken` instances on behalf of issuers
- Open access — any authenticated wallet can tokenize a security (issuer identity = `BondToken.owner()`)
- Requires `issuerEngagement == true` — the issuer must explicitly accept regulatory
  responsibility before deployment proceeds
- Stores a registry of all deployed bond token addresses
- Emits `BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)`

#### `ReportingAnchor.sol`
- Stores `keccak256` hash + metadata URI per `(tokenAddress, docHash)` pair
- `anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)` — restricted to token owner (issuer)
- Duplicate `(tokenAddress, docHash)` is rejected (`DuplicateAnchor` error)
- `getAnchor(address tokenAddress, bytes32 docHash)` → `(metadataURI, actor, timestamp)`
- **Publicly readable** — any address can call `getAnchor` and verify report integrity
- Emits `ReportAnchored(address indexed tokenAddress, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`

#### `LifecycleEventLog.sol`
- Records typed lifecycle events via `recordEvent(address tokenAddress, EventType, bytes32 docHash, string details)` — restricted to token owner (`BondToken.owner()`)
- `EventType` enum: `ISSUANCE_COMPLETED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- `getEventCount(address tokenAddress)` / `getEvent(address tokenAddress, uint256 index)` for reads
- **Publicly readable** — event timeline is accessible to any address
- Emits `EventRecorded(address indexed tokenAddress, EventType, bytes32 docHash, address actor, uint256 timestamp)`

### Per-Security Contracts (deployed per issuance)

#### `BondToken.sol` *(new)*
- ERC-20 security token with transfer restrictions
- Extends: `ERC20`, `Ownable`, `Pausable`
- **Whitelist**: `whitelistAddress(address)` / `removeFromWhitelist(address)` — owner only
- **Transfer restriction**: `_update()` override rejects transfers to non-whitelisted addresses
- **Mint**: `mint(address to, uint256 amount)` — owner only, enforces `maxSupply`
- **Pause**: `pause()` / `unpause()` — owner only, freezes all transfers
- **Bond metadata**: `nominalValue`, `couponRate`, `couponFrequency`, `issuanceDate`, `maturityDate` — RWA metadata stored on-chain, updatable by owner via `updateBondMetadata()`
- **Issuer engagement**: `issuerHasAcceptedTerms` flag set at construction, immutable
- Emits standard ERC-20 events + `AddressWhitelisted`, `AddressRemovedFromWhitelist`, `BondMetadataUpdated`

### Contract Dependency Graph

```
BondFactory (deploys BondToken instances)
  └─ creates BondToken (per security, owner = deployer)

ReportingAnchor (standalone — report integrity)
  └─ keyed by token address, auth via BondToken.owner()

LifecycleEventLog (standalone — event timeline)
  └─ keyed by token address, auth via BondToken.owner()
```

Deploy order: BondFactory, ReportingAnchor, LifecycleEventLog (no interdependencies).
`BondToken` instances are deployed dynamically by `BondFactory`.

---

## Frontend Architecture

The Nuxt 3 application in `apps/web/` follows a layered composable architecture.
All blockchain and auth interactions are wrapped in composables — components never
call Privy or viem directly.

### Authentication Layer

```
plugins/privy.client.ts        → initialises Privy SDK ($privy)
composables/useAuth.ts         → reactive auth state, email OTP + wallet SIWE
composables/useLoginModal.ts   → global login modal state + pending redirect
composables/useAuthGuard.ts    → guarded navigation (login-then-redirect)
```

- `useAuth()` exposes `isAuthenticated`, `walletAddress`, `user`, login/logout actions
- Session is restored on mount via `checkSession()`
- `useAuthGuard().guardedNavigateTo(route)` — if authenticated, navigates directly;
  if not, opens the login modal and redirects after successful authentication
- `useLoginModal()` — shared reactive state driving `LoginButton`'s modal from any component
- Auth middleware (`middleware/auth.ts`) acts as a safety net for direct URL access,
  showing a toast and redirecting to `/`

### Blockchain Layer

```
composables/useViemClients.ts  → publicClient (read) + walletClient (write)
```

- Public client for on-chain reads (token metadata, event timeline, report anchors)
- Wallet client for authenticated writes (deploy, whitelist, mint, anchor, record events)
- **Permission model**: all write operations are gated by `BondToken.owner() == msg.sender` on-chain — no off-chain role registry

---

## Data Flow

```
User (browser)
  │
  ├─ Auth ──────────────────→ Privy (email OTP + embedded wallet)
  │
  ├─ Report upload ─────────→ Cloudflare R2 (private)
  │     └─ hash computed client-side (keccak256)
  │
  ├─ Metadata pointer ──────→ Pinata (IPFS CID stored off-chain)
  │
  └─ On-chain writes ───────→ viem → Avalanche C-Chain
        │                        ├─ BondFactory (deploy)
        │                        ├─ BondToken (whitelist, mint, pause)
        │                        ├─ ReportingAnchor (report hashes)
        │                        └─ LifecycleEventLog (events)
        │
        │  On-chain reads ──→ viem → BondToken (public: name, supply, metadata, whitelist)
        │                        ├─ ReportingAnchor (public: report hashes)
        │                        └─ LifecycleEventLog (public: event timeline)
        │
        └─ Event indexing ──→ Envio Indexer → GraphQL API
```

### Public vs. Authenticated Access

| Data | Access | Source |
|---|---|---|
| Token metadata (name, symbol, supply, bond terms) | **Public** | On-chain (BondToken) |
| Whitelist status | **Public** | On-chain (BondToken) |
| Report anchors (hash + metadata URI) | **Public** | On-chain (ReportingAnchor) |
| Lifecycle event timeline | **Public** | On-chain (LifecycleEventLog) |
| Report documents (PDF files) | **Authenticated** | Cloudflare R2 (signed URL) |
| Issuer actions (deploy, mint, whitelist) | **Issuer only** | On-chain (BondToken.owner() checks) |

---

## Indexing Layer (Envio)

Envio indexes on-chain events and exposes them via a GraphQL API, decoupling the frontend
from direct RPC calls for all read-heavy operations (event timeline, report anchors, bond registry).

### Indexed Events

| Contract | Event | Consumed by |
|---|---|---|
| `BondFactory` | `BondTokenDeployed` | Security listing, issuer portfolio |
| `BondToken` | `Transfer`, `AddressWhitelisted`, `AddressRemovedFromWhitelist` | Investor list, token activity feed |
| `ReportingAnchor` | `ReportAnchored` | Report list, public verification |
| `LifecycleEventLog` | `EventRecorded` | Lifecycle timeline |

### GraphQL API

The Envio indexer exposes a GraphQL endpoint consumed by the frontend:

- `bondTokens(issuer, cursor, limit)` — paginated list of deployed bonds
- `reportAnchors(tokenAddress, cursor, limit)` — paginated report anchors ordered by timestamp
- `lifecycleEvents(tokenAddress, cursor, limit)` — paginated timeline ordered by timestamp
- `tokenTransfers(tokenAddress, cursor, limit)` — ERC-20 transfer history

Both queries use cursor-based pagination to support bonds with large event histories.

---

## Key Design Decisions

- **Sensitive documents never on-chain** — only their `keccak256` hash is anchored.
  See [ADR-002](adr/ADR-002-documents-off-chain.md).
- **Client-side hashing** — `keccak256` is computed in the browser via `viem` on the file's
  `ArrayBuffer`; the raw file never transits through a backend for hashing purposes.
- **Ownership-based permissions** — all write operations are gated by `BondToken.owner() == msg.sender`
  on-chain. No separate role registry. Any authenticated wallet can deploy a security token; the deployer
  becomes the owner and controls whitelist, minting, reporting, and lifecycle events.
- **Issuer responsibility model** — Rebond is RWA infrastructure; the issuer explicitly accepts
  regulatory responsibility before deploying any security token. The engagement is recorded
  immutably in the `BondToken` constructor (`issuerHasAcceptedTerms = true`).
- **Public reporting** — security token metadata and published reports are publicly readable
  on-chain. This aligns with the transparency objective: anyone can verify the integrity
  of published reports without authentication.
- **Privy for institutional UX** — stakeholders can authenticate via email (embedded wallet)
  without prior crypto experience; no blockchain knowledge required.
  See [ADR-003](adr/ADR-003-auth-provider.md).
- **Factory pattern for bond deployment** — `BondFactory` creates `BondToken` instances,
  ensuring consistent configuration and providing a registry of all deployed bonds.
