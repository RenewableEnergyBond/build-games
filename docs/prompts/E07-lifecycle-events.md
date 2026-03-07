# Agent Prompt — E07: Lifecycle Events (Bond Timeline)

## Context

You are working on **Rebond**, a bond tokenisation and reporting platform on Avalanche C-Chain. The monorepo lives at `/home/bertrand/Work/rebond/avax`.

**Read these files first** (in this order):
1. `.github/copilot-instructions.md` — project rules, tech stack, commit convention
2. `docs/architecture.md` — full architecture overview
3. `docs/domain.md` — business rules and entities
4. `backlog/E07-lifecycle-events.md` — acceptance criteria for this epic

**Epics E01–E06 are complete.** Contracts are deployed on Fuji. Auth (Privy SIWE) works. Bond creation, investor whitelist, token minting, and report anchoring are all live.

---

## What is already built

### Smart contracts (deployed on Fuji)
- **BondFactory**: `0x41B847aa6018c08146C9370C06ce6fA66d49bddE`
- **ReportingAnchor**: `0x8b0f9e53f8C5934494d37Db886E944456bD1288C`
- **LifecycleEventLog**: `0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032`

The contracts already have all the on-chain functions needed:

#### LifecycleEventLog
- `recordEvent(address tokenAddress, uint8 eventType, bytes32 docHash, string details)` — owner only, emits `EventRecorded`
- `getEventCount(address tokenAddress)` → `uint256`
- `getEvent(address tokenAddress, uint256 index)` → `(eventType, docHash, details, actor, timestamp)`
- EventType enum: `0=ISSUANCE_COMPLETED, 1=REPORT_PUBLISHED, 2=COUPON_SCHEDULED, 3=PAYMENT_CONFIRMED, 4=MATURITY_REACHED`
- **Publicly readable** — any address can read any bond's event timeline

#### BondFactory
- `getBondsByIssuer(address issuer)` → `address[]`
- `getBondCount()` → `uint256` / `getBondAtIndex(uint256 index)` → `address`
- Emits `BondTokenDeployed(address indexed tokenAddress, address indexed issuer, string name, string symbol, uint256 timestamp)`

All ABIs are in `packages/shared/src/abis.ts`:
- `LIFECYCLE_EVENT_LOG_ABI` — recordEvent, getEvent, getEventCount, EventRecorded event
- `BOND_FACTORY_ABI` — deployBond, getBondCount, getBondAtIndex, getBondsByIssuer, BondTokenDeployed event
- `BOND_TOKEN_ABI` — full ERC-20 + whitelist + mint + metadata
- `REPORTING_ANCHOR_ABI` — anchorReport, getAnchor, getAnchorCount, ReportAnchored event

### Frontend (Nuxt 3, apps/web/)
| File | What it does |
|---|---|
| `composables/useAuth.ts` | Privy auth, wallet address, SIWE login with chain switching |
| `composables/useViemClients.ts` | publicClient / walletClient / chain for viem |
| `composables/useBondFactory.ts` | deployBond, fetchBondSummary, fetchIssuerBonds |
| `composables/useBondToken.ts` | whitelist, remove, mint, fetchInvestors, fetchSupplyInfo |
| `composables/useReportingAnchor.ts` | upload, pin, anchor, fetchReports, verify |
| `composables/useInvestorLabels.ts` | localStorage-backed investor address labels |
| `composables/useSharedAddresses.ts` | resolve contract addresses per chain |
| `middleware/auth.ts` | redirect unauthenticated users |
| `pages/bonds/[address].vue` | bond management page with tabs: Overview, Investors (**done**), Reports (**done**), Timeline (**placeholder — "Coming in E07"**) |
| `server/api/reports/` | upload-url, download-url, pin-metadata server routes |

**Key**: The `pages/bonds/[address].vue` file has a **placeholder "Timeline" tab** (shows "Coming in E07"). Your job is to replace that placeholder with the real implementation.

### Events already recorded automatically
- **`ISSUANCE_COMPLETED`** — not yet wired (no automatic recording on bond deployment)
- **`REPORT_PUBLISHED`** — recorded automatically by `useReportingAnchor.anchorReport()` after each report anchor

### Shared package (packages/shared/)
- `src/abis.ts` — LIFECYCLE_EVENT_LOG_ABI, BOND_TOKEN_ABI, BOND_FACTORY_ABI, REPORTING_ANCHOR_ABI
- `src/types.ts` — BondMetadata, BondSummary, InvestorInfo, TransactionStatus, ReportAnchor, VerificationResult, ReportMetadata
- `src/addresses.ts` — DEPLOYED_ADDRESSES, DEPLOYMENT_BLOCK per network
- `src/chains.ts` — CHAIN_CONFIG with RPC URLs, explorer URLs
- `src/constants.ts` — CHAIN_ID, LIFECYCLE_EVENT_TYPE, LIFECYCLE_EVENT_LABELS

### Technical constraints already in place
- **Paginated `eth_getLogs`**: Avalanche RPCs limit `eth_getLogs` to 2048 blocks per request. Use `DEPLOYMENT_BLOCK` from `@rebond/shared` as the scan starting point (see `useBondToken.ts` and `useReportingAnchor.ts` for the pattern with `getPaginatedLogs`).
- **viem v2 direct** — no wagmi.
- **Nuxt UI v4** components — no Vuetify, no custom CSS frameworks.
- **No Envio indexer yet** — read on-chain directly for now (same approach as E05/E06). E07-04 (Envio setup) is **deferred** — do NOT implement it in this epic.

---

## Your task: implement E07

### Scope decisions

**E07-04 (Envio indexer setup) is OUT OF SCOPE.** The backlog mentions Envio but the indexer is not set up yet. Use **direct on-chain reads** (same as E05/E06) for all data:
- Use `LifecycleEventLog.getEventCount()` + `getEvent()` via multicall to load events
- Use paginated `getLogs` for `EventRecorded` events as an alternative approach
- Mark E07-04 as deferred in the backlog

**E07-02 specifies "Events loaded from the Envio indexer" — override this**: use direct on-chain reads instead. Update the acceptance criteria accordingly.

### E07-01 · Record a lifecycle event (issuer only)
- Form in the Timeline tab: select event type dropdown, optional document hash, optional free-text details
- Available event types for manual recording: `COUPON_SCHEDULED` (2), `PAYMENT_CONFIRMED` (3), `MATURITY_REACHED` (4)
- Note: `ISSUANCE_COMPLETED` (0) and `REPORT_PUBLISHED` (1) are recorded automatically — don't offer them in the form
- Transaction: `LifecycleEventLog.recordEvent(tokenAddress, eventType, docHash, details)` via viem
- UI shows tx status: pending → confirmed
- On confirmation, reload the timeline

### E07-02 · Event timeline UI
- Vertical timeline component: each event shows type icon, human-readable label, date, actor address, details text
- Events loaded from on-chain via `getEventCount` + `getEvent` (multicall) — NOT Envio
- If event has a non-zero `docHash`, display it as a clickable hash that could link to the report
- Publicly readable (the contract allows any address to call `getEvent`)
- Sort chronologically (newest first or oldest first — choose the most natural UX)

### E07-03 · Event detail view
- Click an event → expand inline or open a modal with full details:
  - Event type + human-readable label
  - Timestamp (formatted)
  - Actor address (with truncation + Snowtrace link)
  - Document hash (if present, with truncation)
  - Details text
  - Link to Snowtrace for the transaction (if available from event log)

---

## Implementation plan

### 1. Add types to `packages/shared/src/types.ts`

```typescript
/** Lifecycle event entry — read from LifecycleEventLog on-chain. */
export interface LifecycleEvent {
  /** Event index in the contract's storage array. */
  readonly index: number;
  /** Event type (uint8 matching LifecycleEventLog.EventType enum). */
  readonly eventType: number;
  /** Human-readable event type label. */
  readonly eventLabel: string;
  /** Optional linked document hash (bytes32, 0x0 if none). */
  readonly docHash: `0x${string}`;
  /** Free-text details. */
  readonly details: string;
  /** Address that recorded the event. */
  readonly actor: `0x${string}`;
  /** Timestamp as UNIX seconds (bigint). */
  readonly timestamp: bigint;
}
```

### 2. Create `composables/useLifecycleEvents.ts`

New composable for all lifecycle event operations:
- `recordEvent(tokenAddress, eventType, docHash, details)` — write to LifecycleEventLog
- `fetchEvents(tokenAddress)` — read all events via `getEventCount` + `getEvent` with multicall
- Reactive state: `transactionStatus`, `transactionError`, `transactionHash` (same pattern as `useBondToken.ts` and `useReportingAnchor.ts`)
- Use `LIFECYCLE_EVENT_LABELS` from `@rebond/shared` to map uint8 → human-readable label

**Reading strategy** (choose the best approach):
- **Option A — multicall**: Call `getEventCount(tokenAddress)` to get the count, then batch `getEvent(tokenAddress, 0)` through `getEvent(tokenAddress, count-1)` via `publicClient.multicall()`. This avoids paginated log scanning and is simpler.
- **Option B — paginated getLogs**: Scan `EventRecorded` events via `getPaginatedLogs` (same pattern as E05/E06). More complex but captures the transaction hash in the log.
- Recommendation: use **Option A (multicall)** for simplicity — the `getEvent` view function returns all the data we need, and event counts are expected to be low (< 100 per bond).

### 3. Replace the Timeline tab placeholder in `pages/bonds/[address].vue`

Replace "Coming in E07" placeholder with:

#### Record event form (owner only)
- `USelect` for event type: `COUPON_SCHEDULED`, `PAYMENT_CONFIRMED`, `MATURITY_REACHED`
- Optional `UInput` for document hash (bytes32 hex string, can be left empty → passes `0x0000...`)
- `UInput` or `UTextarea` for details text (free-form, e.g. "Q1 2026 coupon paid")
- Submit button → calls `recordEvent()` → shows tx status → reloads timeline

#### Event timeline (all users)
- Vertical timeline with alternating left/right or single-column layout
- Each event card:
  - Icon based on event type (use lucide icons: `i-lucide-check-circle` for issuance, `i-lucide-file-text` for report, `i-lucide-calendar` for coupon, `i-lucide-credit-card` for payment, `i-lucide-flag` for maturity)
  - Event type badge (colored by type)
  - Formatted timestamp
  - Actor address (truncated, linked to Snowtrace)
  - Details text (if present)
  - Document hash (if non-zero, truncated, potentially clickable)
- Empty state: "No lifecycle events recorded yet"
- Loading state with spinner

#### Event detail (click to expand)
- Inline expansion or modal showing full event details
- All fields displayed with labels
- Snowtrace link for the actor address

### 4. Wire lazy-loading on tab switch

Same pattern as the Reports tab:
```typescript
watch(activeTab, (tab) => {
  if (tab === "timeline" && events.value.length === 0 && !isLoadingEvents.value) {
    loadEvents();
  }
});
```

---

## Code patterns to follow

- **viem `writeContract`** with explicit `chain` and `account` params (see `useBondToken.ts`, `useReportingAnchor.ts`)
- **`parseAbi(LIFECYCLE_EVENT_LOG_ABI)`** for typed contract interaction
- **`TransactionStatus`** type for reactive tx tracking (idle → pending → confirming → confirmed → error)
- **`useSharedAddresses()`** to resolve LifecycleEventLog address per network
- **`LIFECYCLE_EVENT_TYPE`** and **`LIFECYCLE_EVENT_LABELS`** from `@rebond/shared` for event type mapping
- **`publicClient.multicall()`** for batched read calls (multiple `getEvent` calls in one RPC request)
- **Nuxt UI v4** components: `UCard`, `UButton`, `UBadge`, `UAlert`, `USelect`, `UInput`, `UTextarea`, `UModal`, `UIcon`, `UFormField`
- **No `any`** — TypeScript strict mode
- **Biome** for lint/format
- **One composable per file** — `useLifecycleEvents.ts`
- Human-readable formatting: timestamps as locale dates, addresses truncated `${addr.slice(0,6)}…${addr.slice(-4)}`, hashes truncated `${hash.slice(0,10)}…${hash.slice(-8)}`
- **Explorer links**: `${CHAIN_CONFIG[network].blockExplorerUrl}/address/${address}` for addresses, `/tx/${txHash}` for transactions

---

## Detailed workflow

### Record Event Flow (issuer)
```
1. Issuer selects event type from dropdown (COUPON_SCHEDULED | PAYMENT_CONFIRMED | MATURITY_REACHED)
2. Optionally enters document hash (bytes32) and free-text details
3. Clicks "Record Event"
4. Client calls LifecycleEventLog.recordEvent(tokenAddress, eventType, docHash, details)
5. UI shows pending → confirming → confirmed
6. On confirmation, timeline reloads and new event appears at the top
```

### Timeline Display Flow (all users)
```
1. User navigates to Timeline tab
2. Client calls getEventCount(tokenAddress) → count
3. Client multicalls getEvent(tokenAddress, 0..count-1) → array of events
4. Events displayed in vertical timeline, sorted newest first
5. Each event shows: type icon + label, date, actor, details, docHash (if any)
6. Click event → expand to show full details + Snowtrace link
```

---

## Icon & color mapping for event types

| EventType | Icon | Color | Label |
|---|---|---|---|
| `ISSUANCE_COMPLETED` (0) | `i-lucide-rocket` | `success` (green) | Issuance Completed |
| `REPORT_PUBLISHED` (1) | `i-lucide-file-text` | `info` (blue) | Report Published |
| `COUPON_SCHEDULED` (2) | `i-lucide-calendar` | `warning` (amber) | Coupon Scheduled |
| `PAYMENT_CONFIRMED` (3) | `i-lucide-circle-check` | `success` (green) | Payment Confirmed |
| `MATURITY_REACHED` (4) | `i-lucide-flag` | `primary` (teal) | Maturity Reached |

---

## Testing

- **Composable**: create `composables/useLifecycleEvents.spec.ts` with Vitest
  - Mock viem clients (same pattern as `useReportingAnchor.spec.ts` and `useBondToken.spec.ts`)
  - Test `recordEvent`: success, revert, wallet error
  - Test `fetchEvents`: empty, single event, multiple events, multicall batching
  - Test `resetTransactionState`
  - Stub Vue auto-imports (`ref`, `readonly`, `computed`) with `vi.stubGlobal` (same pattern as existing specs)

---

## Commit convention

```
feat(web): implement E07 — lifecycle events timeline
```

After implementation, mark E07-01, E07-02, E07-03 acceptance criteria as `[x]` in `backlog/E07-lifecycle-events.md`.
Mark E07-04 as deferred with a note: `Deferred — using direct on-chain reads (no Envio indexer yet)`.
Update `docs/deliverables.md` if any relevant checkbox applies.

---

## What NOT to do
- Do NOT modify smart contracts — all needed functions already exist
- Do NOT implement Envio indexer (E07-04) — use direct on-chain reads for now
- Do NOT use wagmi — we use viem directly
- Do NOT use ESLint/Prettier — we use Biome
- Do NOT use `any` — TypeScript strict mode
- Do NOT duplicate the `getPaginatedLogs` utility — if using multicall approach, no log scanning is needed
- Do NOT add server API routes — all data is read directly from the public blockchain
- Do NOT break existing Reports tab functionality
