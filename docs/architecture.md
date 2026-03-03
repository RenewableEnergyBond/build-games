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

All three contracts are implemented in `packages/contracts/src/` with full test coverage
in `packages/contracts/test/`. Deploy script: `packages/contracts/script/Deploy.s.sol`.

### `RoleManager.sol`
- Extends OpenZeppelin `AccessControl`
- Roles: `ISSUER_ROLE`, `OPERATOR_ROLE`, `VIEWER_ROLE` (stored as `keccak256` hashes)
- Deployer receives `DEFAULT_ADMIN_ROLE` — can grant/revoke all other roles
- Every role grant/revoke emits auditable `RoleGranted` / `RoleRevoked` events (from OZ)

### `DocumentAnchor.sol`
- Stores `keccak256` hash + metadata URI per `(projectId, docHash)` pair
- `anchorDocument(bytes32 projectId, bytes32 docHash, string metadataURI)` — restricted to `ISSUER_ROLE` or `OPERATOR_ROLE`
- Duplicate `(projectId, docHash)` is rejected (`DuplicateAnchor` error)
- `getAnchor(bytes32 projectId, bytes32 docHash)` → `(metadataURI, actor, timestamp)`
- Emits `DocumentAnchored(bytes32 indexed projectId, bytes32 docHash, string metadataURI, address actor, uint256 timestamp)`

### `LifecycleEventLog.sol`
- Records typed lifecycle events via `recordEvent(bytes32 projectId, EventType, bytes32 docHash, string details)` — restricted to `ISSUER_ROLE` or `OPERATOR_ROLE`
- `EventType` enum: `ISSUANCE_COMPLETED`, `PACKAGE_ANCHORED`, `REPORT_PUBLISHED`, `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- `anchorIssuancePackage(bytes32 projectId, bytes32[] docHashes, string issuanceRef)` — restricted to `ISSUER_ROLE` only; also records a `PACKAGE_ANCHORED` lifecycle event automatically
- `getEventCount(bytes32 projectId)` / `getEvent(bytes32 projectId, uint256 index)` for reads
- `getIssuancePackage(bytes32 projectId)` → `(docHashes[], issuanceRef, actor, timestamp)`
- Emits `EventRecorded(bytes32 indexed projectId, EventType, bytes32 docHash, address actor, uint256 timestamp)`
- Emits `IssuancePackageAnchored(bytes32 indexed projectId, bytes32[] docHashes, string issuanceRef, address actor, uint256 timestamp)`

### Contract Dependency Graph

```
RoleManager (standalone)
  └─ referenced by DocumentAnchor (role checks)
  └─ referenced by LifecycleEventLog (role checks)
                      └─ also references DocumentAnchor
```

Deploy order: RoleManager → DocumentAnchor → LifecycleEventLog.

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

| Permission              | Admin | Issuer | Operator | Viewer |
|-------------------------|:-----:|:------:|:--------:|:------:|
| canGrantRoles           |   ✓   |        |          |        |
| canRevokeRoles          |   ✓   |        |          |        |
| canAccessAdmin          |   ✓   |        |          |        |
| canCreateProject        |   ✓   |   ✓    |          |        |
| canAnchorDocuments      |   ✓   |   ✓    |          |        |
| canPublishReports       |   ✓   |   ✓    |    ✓     |        |
| canLogLifecycleEvents   |   ✓   |   ✓    |    ✓     |        |
| canViewProjects         |   ✓   |   ✓    |    ✓     |   ✓    |
| canViewDocuments        |   ✓   |   ✓    |    ✓     |   ✓    |

---

## Data Flow

```
User (browser)
  │
  ├─ Auth ──────────────────→ Privy
  │
  ├─ Project data / reports → Supabase (RLS enforced per role)
  │
  ├─ Document upload ───────→ Cloudflare R2 (private)
  │     └─ hash computed client-side (keccak256)
  │
  ├─ Metadata pointer ──────→ Pinata (IPFS CID stored off-chain)
  │
  └─ On-chain writes ───────→ viem → Avalanche C-Chain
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
  See [ADR-004](adr/ADR-004-auth-provider.md).
- **Semantic permissions layer** — UI components check `usePermissions()` (domain actions)
  rather than raw role hashes, making the permission model a single-file concern
  (`composables/usePermissions.ts`). Guards operate at three levels: navigation filtering,
  route middleware, and `<RequireRole>` component wrappers.
