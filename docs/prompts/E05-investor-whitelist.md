# Agent Prompt — E05: Investor Whitelist & Token Distribution

## Context

You are working on **Rebond**, a bond tokenisation and reporting platform on Avalanche C-Chain. The monorepo lives at `/home/bertrand/Work/rebond/avax`.

**Read these files first** (in this order):
1. `.github/copilot-instructions.md` — project rules, tech stack, commit convention
2. `docs/architecture.md` — full architecture overview
3. `docs/domain.md` — business rules and entities
4. `backlog/E05-investor-whitelist.md` — acceptance criteria for this epic

**Epics E01–E04 are complete.** Contracts are deployed on Fuji. Auth (Privy SIWE) works. Bond creation wizard, issuer dashboard, and bond management page are all live.

---

## What is already built

### Smart contracts (deployed on Fuji)
- **BondFactory**: `0x41B847aa6018c08146C9370C06ce6fA66d49bddE`
- **ReportingAnchor**: `0x8b0f9e53f8C5934494d37Db886E944456bD1288C`
- **LifecycleEventLog**: `0x5dBB20Cbf5AD4AEA90976E4e04F33EdD59C0c032`

The `BondToken` contract already has all the on-chain functions needed:
- `whitelistAddress(address)` — owner only, emits `AddressWhitelisted`
- `removeFromWhitelist(address)` — owner only, emits `AddressRemovedFromWhitelist`
- `isWhitelisted(address)` — view function
- `mint(address, uint256)` — owner only, enforces maxSupply, recipient must be whitelisted via `_update()` hook
- `balanceOf(address)` — standard ERC-20
- `totalSupply()` / `maxSupply()` — supply tracking

All ABIs are already in `packages/shared/src/abis.ts` (`BOND_TOKEN_ABI` constant).

### Frontend (Nuxt 3, apps/web/)
| File | What it does |
|---|---|
| `composables/useAuth.ts` | Privy auth, wallet address, SIWE login with chain switching |
| `composables/useViemClients.ts` | publicClient / walletClient / chain for viem |
| `composables/useBondFactory.ts` | deployBond, fetchBondSummary, fetchIssuerBonds |
| `composables/useSharedAddresses.ts` | resolve contract addresses per chain |
| `middleware/auth.ts` | redirect unauthenticated users |
| `pages/bonds/index.vue` | issuer bond dashboard (card grid) |
| `pages/bonds/create.vue` | 4-step bond creation wizard |
| `pages/bonds/[address].vue` | bond management page with **tabs: Overview, Investors, Reports, Timeline** |

**Key**: The `pages/bonds/[address].vue` file already has a **placeholder "Investors" tab** (shows an empty state card saying "Coming in E05"). Your job is to replace that placeholder with the real implementation.

### Shared package (packages/shared/)
- `src/abis.ts` — all contract ABIs (BOND_TOKEN_ABI has whitelist + mint functions)
- `src/types.ts` — BondMetadata, BondSummary, TransactionStatus, etc.
- `src/addresses.ts` — deployed addresses per network
- `src/chains.ts` — CHAIN_CONFIG with RPC URLs, explorer URLs
- `src/constants.ts` — CHAIN_ID enum

---

## Your task: implement E05

### E05-01 · Add investor to whitelist
- Input field for Ethereum address with EIP-55 checksum validation
- Optional label/name for the address (stored locally in `localStorage`, not on-chain)
- Transaction: `BondToken.whitelistAddress(address)` via viem `writeContract`
- UI shows tx status: pending → confirmed
- `AddressWhitelisted` event emitted and visible in investor list

### E05-02 · Remove investor from whitelist
- "Remove" action on each whitelisted address row
- Confirmation dialog before sending the transaction
- Transaction: `BondToken.removeFromWhitelist(address)` via viem `writeContract`
- `AddressRemovedFromWhitelist` event emitted

### E05-03 · Investor list view
- Table: address, label (if any), whitelist status, token balance
- Balances read from `BondToken.balanceOf(address)` on-chain
- Count of whitelisted addresses displayed
- (CSV export optional for MVP)

### E05-04 · Mint tokens to investor
- Mint form: select investor address (from whitelist), enter amount
- Client-side check: amount does not exceed remaining supply (maxSupply - totalSupply)
- Transaction: `BondToken.mint(address, amount)` via viem `writeContract`
- UI shows tx status: pending → confirmed
- Updated balance displayed immediately after confirmation

### E05-05 · Supply overview
- Display: `totalSupply` / `maxSupply` with progress bar
- Number of unique token holders
- All data read from on-chain (BondToken contract)

---

## Implementation plan

### 1. Create `composables/useBondToken.ts`
New composable for all BondToken read/write operations:
- `whitelistAddress(tokenAddress, investorAddress)` — write
- `removeFromWhitelist(tokenAddress, investorAddress)` — write
- `mintTokens(tokenAddress, to, amount)` — write
- `isWhitelisted(tokenAddress, account)` — read
- `getBalance(tokenAddress, account)` — read
- `fetchWhitelistEvents(tokenAddress)` — read past `AddressWhitelisted` / `AddressRemovedFromWhitelist` events via `getLogs` to build the investor list
- Reactive state: `transactionStatus`, `transactionError`

**Important**: To build the investor list, you'll need to fetch historical events since there's no on-chain array of whitelisted addresses. Use viem's `getLogs` with the event signatures from `BOND_TOKEN_ABI`. Cross-reference `AddressWhitelisted` and `AddressRemovedFromWhitelist` events to determine current whitelist state. Then batch-read `balanceOf` for each address via `multicall`.

### 2. Replace the Investors tab placeholder in `pages/bonds/[address].vue`
Replace the current "Coming in E05" placeholder with:
- **Supply overview** (E05-05): progress bar for totalSupply/maxSupply, holder count
- **Add investor form** (E05-01): address input + optional label + add button
- **Investor table** (E05-03): address, label, whitelist status badge, balance, actions (remove, mint)
- **Mint modal/drawer** (E05-04): select investor, enter amount, submit
- **Remove confirmation dialog** (E05-02)

### 3. Add types to `packages/shared/src/types.ts` if needed
For example: `InvestorInfo { address, label?, isWhitelisted, balance }`.

### 4. Local label storage
Store investor labels in `localStorage` keyed by `rebond:labels:${tokenAddress}`. This keeps labels issuer-local (not on-chain). Provide a simple `useInvestorLabels(tokenAddress)` composable or integrate into `useBondToken`.

---

## Code patterns to follow

- **viem `writeContract`** with explicit `chain` and `account` params (as done in `useBondFactory.ts`)
- **`parseAbi(BOND_TOKEN_ABI)`** for typed contract interaction
- **`TransactionStatus`** type for reactive tx tracking (idle → pending → confirming → confirmed → error)
- **Nuxt UI v4** components: `UTable`, `UInput`, `UButton`, `UBadge`, `UAlert`, `UModal`, `UCard`, `UProgress`
- **auth middleware** on protected pages
- Design tokens: primary = `rebond` (teal), secondary = `green-rebond`, accent = `gold`
- **No `any`** — TypeScript strict mode
- **Biome** for lint/format (not ESLint/Prettier)
- Human-readable formatting: show token amounts with `formatUnits(value, 18)`, addresses truncated with `${addr.slice(0,6)}…${addr.slice(-4)}`
- EIP-55 checksum validation via viem's `getAddress()` (wrap in try/catch to validate user input)

---

## Testing

- **Composable**: create `composables/useBondToken.spec.ts` with Vitest (mock viem clients)
- **Contract**: whitelist + mint functions already have Foundry tests in `packages/contracts/test/BondToken.t.sol` — no new Solidity tests needed unless you add contract code

---

## Commit convention

```
feat(web): implement E05 — investor whitelist & token distribution
```

After implementation, mark all E05 acceptance criteria as `[x]` in `backlog/E05-investor-whitelist.md` and update `docs/deliverables.md`.

---

## What NOT to do
- Do NOT modify smart contracts — all needed functions already exist
- Do NOT use wagmi — we use viem directly
- Do NOT use ESLint/Prettier — we use Biome
- Do NOT store investor labels on-chain — use localStorage
- Do NOT add KYC logic — Rebond is a technical tool only (see copilot-instructions)
