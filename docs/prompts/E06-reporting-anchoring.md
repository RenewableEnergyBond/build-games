# Agent Prompt — E06: Reporting & Document Anchoring

## Context

You are working on **Rebond**, a bond tokenisation and reporting platform on Avalanche C-Chain. The monorepo lives at `/home/bertrand/Work/rebond/avax`.

**Read these files first** (in this order):
1. `.github/copilot-instructions.md` — project rules, tech stack, commit convention
2. `docs/architecture.md` — full architecture overview
3. `docs/domain.md` — business rules and entities
4. `backlog/E06-reporting-anchoring.md` — acceptance criteria for this epic

**Epics E01–E05 are complete.** Contracts are deployed on Fuji. Auth (Privy SIWE) works. Bond creation, investor whitelist, and token minting are all live.

---

## What is already built

### Smart contracts (deployed on Fuji)
- **BondFactory**: `0x41B847aa6018c08146C9370C06ce6fA66d49bddE`
- **ReportingAnchor**: `0x8b0f9e53f8C5934494d37Db886E944456bD1288C`
- **LifecycleEventLog**: `0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032`

The contracts already have all the on-chain functions needed:

#### ReportingAnchor
- `anchorReport(address tokenAddress, bytes32 docHash, string metadataURI)` — owner only, emits `ReportAnchored`
- `getAnchor(address tokenAddress, bytes32 docHash)` → `(metadataURI, actor, timestamp)`
- `getAnchorCount(address tokenAddress)` → `uint256`
- Rejects duplicates (`DuplicateAnchor` error)
- **Publicly readable** — any address can call `getAnchor` to verify

#### LifecycleEventLog
- `recordEvent(address tokenAddress, uint8 eventType, bytes32 docHash, string details)` — owner only
- `getEventCount(address tokenAddress)` / `getEvent(address tokenAddress, uint256 index)` for reads
- EventType enum: `0=ISSUANCE_COMPLETED, 1=REPORT_PUBLISHED, 2=COUPON_SCHEDULED, 3=PAYMENT_CONFIRMED, 4=MATURITY_REACHED`
- Emits `EventRecorded` event

All ABIs are in `packages/shared/src/abis.ts`:
- `REPORTING_ANCHOR_ABI` — anchorReport, getAnchor, getAnchorCount, ReportAnchored event
- `LIFECYCLE_EVENT_LOG_ABI` — recordEvent, getEvent, getEventCount, EventRecorded event

### Frontend (Nuxt 3, apps/web/)
| File | What it does |
|---|---|
| `composables/useAuth.ts` | Privy auth, wallet address, SIWE login with chain switching |
| `composables/useViemClients.ts` | publicClient / walletClient / chain for viem |
| `composables/useBondFactory.ts` | deployBond, fetchBondSummary, fetchIssuerBonds |
| `composables/useBondToken.ts` | whitelist, remove, mint, fetchInvestors, fetchSupplyInfo |
| `composables/useInvestorLabels.ts` | localStorage-backed investor address labels |
| `composables/useSharedAddresses.ts` | resolve contract addresses per chain |
| `middleware/auth.ts` | redirect unauthenticated users |
| `pages/bonds/[address].vue` | bond management page with tabs: Overview, Investors (**done**), Reports (**placeholder**), Timeline (**placeholder**) |

**Key**: The `pages/bonds/[address].vue` file has a **placeholder "Reports" tab** (shows "Coming in E06"). Your job is to replace that placeholder with the real implementation.

There is **no `server/` directory yet** — you will need to create Nuxt server API routes for file upload and IPFS pinning.

### Shared package (packages/shared/)
- `src/abis.ts` — REPORTING_ANCHOR_ABI, LIFECYCLE_EVENT_LOG_ABI, BOND_TOKEN_ABI
- `src/types.ts` — BondMetadata, BondSummary, InvestorInfo, TransactionStatus
- `src/addresses.ts` — DEPLOYED_ADDRESSES, DEPLOYMENT_BLOCK per network
- `src/chains.ts` — CHAIN_CONFIG with RPC URLs, explorer URLs
- `src/constants.ts` — CHAIN_ID, LIFECYCLE_EVENT_TYPE, LIFECYCLE_EVENT_LABELS

### Technical constraints already in place
- **Paginated `eth_getLogs`**: Avalanche RPCs limit `eth_getLogs` to 2048 blocks per request. Use `DEPLOYMENT_BLOCK` from `@rebond/shared` as the scan starting point (see `useBondToken.ts` for the pattern with `getPaginatedLogs`).
- **viem v2 direct** — no wagmi.
- **Nuxt UI v4** components — no Vuetify, no custom CSS frameworks.

---

## Your task: implement E06

### E06-01 · Report upload & hash computation
- File picker with drag-and-drop (accept PDF primarily, also allow common document formats)
- **Client-side `keccak256` hash** computed via viem's `keccak256` on the file's `ArrayBuffer`
- Hash displayed to the issuer before on-chain submission
- File metadata: name, type, size, reporting period (user input)
- File uploaded to **Cloudflare R2** via a Nuxt server API route that generates a signed upload URL

### E06-02 · On-chain report anchoring
- Transaction: `ReportingAnchor.anchorReport(tokenAddress, docHash, metadataURI)` via viem `writeContract`
- `metadataURI` points to **Pinata IPFS CID** (JSON: name, type, tokenAddress, reportingPeriod, anchorDate)
- UI shows tx status: pending → confirmed → anchored
- On confirmation, automatically record a `REPORT_PUBLISHED` lifecycle event via `LifecycleEventLog.recordEvent()`
- Display anchor tx hash and timestamp in the report list

### E06-03 · Report verification
- "Verify" button on each report in the list
- Download file → compute `keccak256` client-side → read on-chain anchor via `getAnchor()`
- Display: ✅ "Integrity verified" or ⚠️ "Hash mismatch"
- Show anchor details: tx hash, block number, timestamp, actor address

### E06-04 · Report list view
- Table/list: report name, type, reporting period, anchor date, verification status
- Download button (fetch from R2)
- Verify button (triggers client-side hash check against on-chain anchor)
- Data read from on-chain via `getAnchorCount()` + `getAnchor()` for each docHash

### E06-05 · IPFS metadata pinning
- JSON metadata: `{ name, type, tokenAddress, reportingPeriod, anchorDate }`
- Pinned to **Pinata** via a Nuxt server API route → CID returned
- CID used as `metadataURI` in the on-chain anchor (format: `ipfs://<CID>`)

---

## Implementation plan

### 1. Server API routes (`apps/web/server/api/`)

Create Nuxt server routes for operations that require server-side secrets:

#### `POST /api/reports/upload-url`
- Generates a **signed upload URL** for Cloudflare R2
- Input: `{ fileName, contentType, tokenAddress }`
- Output: `{ uploadUrl, fileKey }` (presigned PUT URL)
- Environment variables: `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET_NAME`

#### `POST /api/reports/pin-metadata`
- Pins report metadata JSON to **Pinata IPFS**
- Input: `{ name, type, tokenAddress, reportingPeriod, anchorDate, docHash }`
- Output: `{ cid, metadataURI }` (e.g. `ipfs://Qm...`)
- Environment variables: `PINATA_JWT`

#### `GET /api/reports/download-url`
- Generates a **signed download URL** for a report stored in R2
- Input: `?fileKey=...`
- Output: `{ downloadUrl }`

### 2. Create `composables/useReportingAnchor.ts`
New composable for all reporting read/write operations:
- `anchorReport(tokenAddress, docHash, metadataURI)` — write to ReportingAnchor + LifecycleEventLog
- `fetchReports(tokenAddress)` — read anchored reports by iterating `getAnchorCount` + `getAnchor` via multicall
- `verifyReport(tokenAddress, docHash, fileArrayBuffer)` — compare client-side hash to on-chain anchor
- `computeFileHash(file: File)` — compute `keccak256` from file ArrayBuffer
- `uploadFile(file, tokenAddress)` — call server API for signed URL, then PUT to R2
- `pinMetadata(metadata)` — call server API for Pinata pin
- Reactive state: `transactionStatus`, `transactionError` (same pattern as `useBondToken.ts`)

### 3. Replace the Reports tab placeholder in `pages/bonds/[address].vue`
Replace "Coming in E06" placeholder with:
- **Report upload form** (E06-01): file picker + metadata fields + hash preview + upload button
- **Report list** (E06-04): table of anchored reports with download & verify actions
- **Verification result** (E06-03): inline verification status after clicking Verify

### 4. Add types to `packages/shared/src/types.ts`
```typescript
/** Anchored report entry — combines on-chain anchor data with metadata. */
export interface ReportAnchor {
  readonly docHash: `0x${string}`;
  readonly metadataURI: string;
  readonly actor: `0x${string}`;
  readonly timestamp: bigint;
  readonly name?: string;
  readonly reportType?: string;
  readonly reportingPeriod?: string;
}

/** Report verification result. */
export interface VerificationResult {
  readonly verified: boolean;
  readonly onChainHash: `0x${string}` | null;
  readonly computedHash: `0x${string}`;
  readonly anchorTimestamp?: bigint;
  readonly anchorActor?: `0x${string}`;
}
```

### 5. Environment variables
Add to `.env.example` and `nuxt.config.ts` runtime config:
```
# Cloudflare R2
R2_ACCOUNT_ID=
R2_ACCESS_KEY_ID=
R2_SECRET_ACCESS_KEY=
R2_BUCKET_NAME=rebond-reports

# Pinata IPFS
PINATA_JWT=
```

These are **server-side only** (private runtime config in Nuxt) — never exposed to the browser.

---

## Code patterns to follow

- **viem `writeContract`** with explicit `chain` and `account` params (see `useBondToken.ts`)
- **`parseAbi(REPORTING_ANCHOR_ABI)`** and **`parseAbi(LIFECYCLE_EVENT_LOG_ABI)`** for typed interaction
- **`TransactionStatus`** type for reactive tx tracking (idle → pending → confirming → confirmed → error)
- **`useSharedAddresses()`** to resolve ReportingAnchor and LifecycleEventLog addresses per network
- **`DEPLOYMENT_BLOCK`** as the starting block for `getLogs` event scanning
- **keccak256 via viem**: `import { keccak256 } from "viem"` — compute hash on `Uint8Array` from file ArrayBuffer
- **Nuxt UI v4** components: `UCard`, `UInput`, `UButton`, `UBadge`, `UAlert`, `UModal`, `UProgress`, `UFormField`, `UDropZone` (if available, otherwise custom drag-and-drop)
- **Nuxt server routes**: use `defineEventHandler`, `readBody`, `getQuery` from `h3`
- **No `any`** — TypeScript strict mode
- **Biome** for lint/format
- **Two-step anchor flow**: (1) upload file to R2 + pin metadata to IPFS → (2) anchor on-chain with docHash + metadataURI
- Human-readable formatting: file sizes in KB/MB, timestamps as locale dates, hashes truncated `${hash.slice(0,10)}…${hash.slice(-8)}`

---

## Detailed workflow

### Upload & Anchor Flow
```
1. Issuer selects file + fills metadata (name, type, period)
2. Client computes keccak256(file) → docHash
3. Client calls POST /api/reports/upload-url → gets presigned R2 URL
4. Client PUTs file to R2 via presigned URL
5. Client calls POST /api/reports/pin-metadata → gets IPFS CID
6. Client calls ReportingAnchor.anchorReport(tokenAddress, docHash, metadataURI)
7. Client calls LifecycleEventLog.recordEvent(tokenAddress, REPORT_PUBLISHED, docHash, details)
8. Report appears in the list with anchor date and verification badge
```

### Verification Flow
```
1. User clicks "Verify" on a report
2. Client fetches file from R2 (via GET /api/reports/download-url)
3. Client computes keccak256(downloaded file) → computedHash
4. Client reads ReportingAnchor.getAnchor(tokenAddress, docHash) → on-chain data
5. Compare computedHash === docHash from anchor
6. Display ✅ verified or ⚠️ mismatch
```

---

## Testing

- **Composable**: create `composables/useReportingAnchor.spec.ts` with Vitest (mock viem clients, mock fetch for API routes)
- **Server routes**: test with Vitest using `$fetch` or mock h3 handlers
- **Contract**: ReportingAnchor and LifecycleEventLog already have Foundry tests in `packages/contracts/test/` — no new Solidity tests needed unless you add contract code

---

## Commit convention

```
feat(web): implement E06 — reporting & document anchoring
```

After implementation, mark all E06 acceptance criteria as `[x]` in `backlog/E06-reporting-anchoring.md` and update `docs/deliverables.md`.

---

## What NOT to do
- Do NOT modify smart contracts — all needed functions already exist
- Do NOT use wagmi — we use viem directly
- Do NOT use ESLint/Prettier — we use Biome
- Do NOT store documents on-chain — only their keccak256 hash
- Do NOT expose R2/Pinata secrets to the client — use server API routes
- Do NOT add KYC logic — Rebond is a technical tool only
- Do NOT implement Envio indexer yet — read on-chain directly for now (like E05 does)
