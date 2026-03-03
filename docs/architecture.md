# Rebond MVP — Architecture Overview

## Stack Summary

| Layer | Technology |
|---|---|
| Smart Contracts | Solidity ^0.8.28, Foundry, OpenZeppelin 5.x |
| Frontend | Nuxt 3 (Vue 3, TypeScript) |
| UI | Nuxt UI v4 (Tailwind CSS v4, Reka UI) |
| Web3 | viem v2 (direct — no wagmi wrapper) |
| Auth | Privy (`@privy-io/js-sdk-core`) — see [ADR-004](adr/ADR-004-auth-provider.md) |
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

### Platform Contracts (deployed once)

Platform-level contracts are implemented in `packages/contracts/src/` with full test
coverage in `packages/contracts/test/`. Deploy script: `packages/contracts/script/Deploy.s.sol`.

#### `RoleManager.sol`
- Extends OpenZeppelin `AccessControl`
- Roles: `ISSUER_ROLE`, `VIEWER_ROLE` (stored as `keccak256` hashes)
- Deployer receives `DEFAULT_ADMIN_ROLE` — can grant/revoke all other roles
- Every role grant/revoke emits auditable `RoleGranted` / `RoleRevoked` events (from OZ)

#### `BondFactory.sol` *(new)*
- Deploys new `BondToken` instances on behalf of authorised issuers
- Enforces that the caller holds `ISSUER_ROLE` (via `RoleManager`)
- Requires `issuerEngagement == true` — the issuer must explicitly accept regulatory
  responsibility before deployment proceeds
- Stores a registry of all deployed bond token addresses
- Emits `BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)`

#### `ReportingAnchor.sol` *(adapted from DocumentAnchor)*
- Stores `keccak256` hash + metadata URI per `(tokenAddress, docHash)` pair
- `anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)` — restricted to token owner (issuer)
- Duplicate `(tokenAddress, docHash)` is rejected (`DuplicateAnchor` error)
- `getAnchor(address tokenAddress, bytes32 docHash)` → `(metadataURI, actor, timestamp)`
- **Publicly readable** — any address can call `getAnchor` and verify report integrity
- Emits `ReportAnchored(address indexed tokenAddress, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`

#### `LifecycleEventLog.sol` *(adapted)*
- Records typed lifecycle events via `recordEvent(address tokenAddress, EventType, bytes32 docHash, string details)` — restricted to token owner (issuer)
- `EventType` enum: `TOKEN_DEPLOYED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- `getEventCount(address tokenAddress)` / `getEvent(address tokenAddress, uint256 index)` for reads
- **Publicly readable** — event timeline is accessible to any address
- Emits `EventRecorded(address indexed tokenAddress, EventType, bytes32 docHash, address actor, uint256 timestamp)`

### Per-Bond Contracts (deployed per issuance)

#### `BondToken.sol` *(new)*
- ERC-20 security token with transfer restrictions
- Extends: `ERC20`, `Ownable`, `Pausable`
- **Whitelist**: `whitelistAddress(address)` / `removeFromWhitelist(address)` — owner only
- **Transfer restriction**: `_update()` override rejects transfers to non-whitelisted addresses
- **Mint**: `mint(address to, uint256 amount)` — owner only, enforces `maxSupply`
- **Pause**: `pause()` / `unpause()` — owner only, freezes all transfers
- **Bond metadata**: `nominalValue`, `couponRate`, `couponFrequency`, `issuanceDate`, `maturityDate` — stored on-chain, updatable by owner via `updateBondMetadata()`
- **Issuer engagement**: `issuerHasAcceptedTerms` flag set at construction, immutable
- Emits standard ERC-20 events + `AddressWhitelisted`, `AddressRemovedFromWhitelist`, `BondMetadataUpdated`

### Contract Dependency Graph

```
RoleManager (standalone — platform-level access control)
  └─ referenced by BondFactory (issuer role check)

BondFactory (deploys BondToken instances)
  └─ creates BondToken (per bond)

ReportingAnchor (standalone — report integrity)
  └─ keyed by token address (not projectId)

LifecycleEventLog (standalone — event timeline)
  └─ keyed by token address (not projectId)
```

Deploy order: RoleManager → BondFactory, ReportingAnchor, LifecycleEventLog.
`BondToken` instances are deployed dynamically by `BondFactory`.

---

## Frontend Architecture

The Nuxt 3 application in `apps/web/` follows a layered composable architecture.
All blockchain and auth interactions are wrapped in composables — components never
call Privy or viem directly.

### Authentication Layer

```
plugins/privy.client.ts        → initialises Privy SDK ($privy)
plugins/supabase.client.ts     → initialises Supabase client ($supabase)
composables/useAuth.ts         → reactive auth state, email OTP + wallet SIWE
```

- `useAuth()` exposes `isAuthenticated`, `walletAddress`, `user`, login/logout actions
- `onAuthSuccess()` / `onLogout()` hooks allow other composables to react to auth events
- Session is restored on mount via `checkSession()`

### Role & Permission Layer

```
composables/useUserRole.ts     → fetch current user's roles from Supabase
composables/useAllRoles.ts     → fetch all role assignments (admin page)
composables/usePermissions.ts  → semantic permission checks derived from roles
composables/useRoleManager.ts  → on-chain grantRole / revokeRole via viem
composables/useViemClients.ts  → publicClient (read) + walletClient (write)
```

- `usePermissions()` maps raw role booleans to domain actions (`canGrantRoles`,
  `canAnchorDocuments`, `canViewProjects`, etc.) — UI components reference permissions,
  not roles, for clean decoupling
- `useRoleManager()` provides reactive transaction state (pending → confirming → confirmed)
  with `txHash`, `txError` for UI feedback

### UI Guards

```
middleware/auth.ts             → named route middleware (redirect if not authenticated / wrong role)
components/RequireRole.vue     → conditional rendering wrapper by permission key
```

- Pages opt in with `definePageMeta({ middleware: "auth", auth: { requiredRole: "canAccessAdmin" } })`
- `<RequireRole permission="canAnchorDocuments">` hides content without a wrapper div
- Guards are client-side only — server-side protection is via Supabase RLS + contract access control

### Permission Matrix

| Permission              | Admin | Issuer | Viewer |
|-------------------------|:-----:|:------:|:------:|
| canGrantRoles           |   ✓   |        |        |
| canRevokeRoles          |   ✓   |        |        |
| canAccessAdmin          |   ✓   |        |        |
| canDeployBond           |   ✓   |   ✓    |        |
| canManageWhitelist      |   ✓   |   ✓    |        |
| canMintTokens           |   ✓   |   ✓    |        |
| canPublishReports       |   ✓   |   ✓    |        |
| canLogLifecycleEvents   |   ✓   |   ✓    |        |
| canViewBonds            |   ✓   |   ✓    |   ✓    |
| canViewReports          |   ✓   |   ✓    |   ✓    |

---

## Data Flow

```
User (browser)
  │
  ├─ Auth ──────────────────→ Privy (email OTP + embedded wallet)
  │
  ├─ Bond metadata / reports → Supabase (RLS enforced per role)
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
| Off-chain project metadata | **Authenticated** | Supabase (RLS) |
| Issuer actions (deploy, mint, whitelist) | **Issuer only** | On-chain (owner checks) |

---

## Indexing Layer (Envio)

Envio indexes on-chain events and exposes them via a GraphQL API, decoupling the frontend
from direct RPC calls for all read-heavy operations (event timeline, document anchor history,
role change history).

### Indexed Events

| Contract | Event | Consumed by |
|---|---|---|
| `BondFactory` | `BondTokenDeployed` | Bond listing, issuer dashboard |
| `BondToken` | `Transfer`, `AddressWhitelisted`, `AddressRemovedFromWhitelist` | Investor list, token activity feed |
| `ReportingAnchor` | `ReportAnchored` | Report list, public verification |
| `LifecycleEventLog` | `EventRecorded` | Lifecycle timeline |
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
- **Role mirroring** — on-chain roles (`AccessControl`) are mirrored in Supabase RLS for
  efficient read-only queries without RPC calls. Sync is driven by Envio indexer events →
  Supabase Edge Function. See [ADR-003](adr/ADR-003-role-mirroring.md).
- **Issuer responsibility model** — Rebond is a technical tool; the issuer explicitly accepts
  regulatory responsibility before deploying any bond token. The engagement is recorded
  immutably in the `BondToken` constructor (`issuerHasAcceptedTerms = true`).
- **Public reporting** — bond token metadata and published reports are publicly readable
  on-chain. This aligns with the transparency objective: anyone can verify the integrity
  of published reports without authentication.
- **Privy for institutional UX** — stakeholders can authenticate via email (embedded wallet)
  without prior crypto experience; no blockchain knowledge required.
  See [ADR-004](adr/ADR-004-auth-provider.md).
- **Semantic permissions layer** — UI components check `usePermissions()` (domain actions)
  rather than raw role hashes, making the permission model a single-file concern
  (`composables/usePermissions.ts`). Guards operate at three levels: navigation filtering,
  route middleware, and `<RequireRole>` component wrappers.
- **Factory pattern for bond deployment** — `BondFactory` creates `BondToken` instances,
  ensuring consistent configuration and providing a registry of all deployed bonds.
