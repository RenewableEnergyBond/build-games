# Copilot Instructions — Rebond RWA

## What is Rebond
RWA infrastructure for tokenized securities on Avalanche C-Chain.
Issuers tokenize ERC-20 securities, manage investor whitelists, and publish hash-verified reporting with on-chain integrity anchoring.

**Regulatory model**: Rebond is RWA infrastructure. The issuer bears full regulatory responsibility (enforced via mandatory on-chain engagement acceptance). Rebond does not handle KYC, distribution, settlement, or custody.

## Reference Documents (read before generating code)

| Question | Read |
|---|---|
| Technology choices, data flow, contract design | `docs/architecture.md` |
| Business rules, entities, workflows | `docs/domain.md` |
| Product vision, MVP scope | `docs/vision.md` |
| Past decisions | `docs/adr/` |
| Specific epic requirements | `backlog/E01–E08` |

## Monorepo Layout

| Path | What | Stack |
|---|---|---|
| `apps/web/` | Frontend | Nuxt 3, Vue 3, TypeScript strict, Nuxt UI v4 (Tailwind v4, Reka UI) |
| `packages/contracts/` | Smart contracts | Solidity ^0.8.28, Foundry, OpenZeppelin 5.x |
| `packages/shared/` | Shared code | ABIs, types, constants, deployment addresses |

## Smart Contracts

### Platform contracts (deployed once)
- **`BondFactory`** — tokenizes security tokens, requires `issuerEngagement == true`, maintains registry
- **`ReportingAnchor`** — stores `keccak256` hash + metadata URI per `(tokenAddress, docHash)`, auth via `BondToken.owner()`
- **`LifecycleEventLog`** — typed lifecycle events keyed by token address, auth via `BondToken.owner()`

### Per-security contract (deployed per tokenization)
- **`BondToken`** — ERC-20 + `Ownable` + `Pausable` + whitelist + `maxSupply` + RWA metadata + `issuerHasAcceptedTerms`

### Permission model
`BondToken.owner() == msg.sender` — no role registry, no admin keys.

## Frontend

- **Auth**: Privy headless JS SDK (`@privy-io/js-sdk-core`) → `plugins/privy.client.ts` → `composables/useAuth.ts`
- **Auth guard**: `useAuthGuard().guardedNavigateTo(route)` — opens login modal when unauthenticated, then redirects after login. Backed by `useLoginModal` (global modal state + pending redirect).
- **Blockchain**: viem v2 direct (no wagmi) → `composables/useViemClients.ts`
- **UI**: Nuxt UI v4 components. Components never call Privy or viem directly — always through composables.
- **Design system**: primary = `rebond` (teal #236476), secondary = `green-rebond` (#4a9f6d), accent = `gold` (#FDC500). Fonts: Space Grotesk (sans) + Roboto Slab (serif).

## Code Rules

- All code and comments in **English**
- **TypeScript strict** — no `any`, prefer explicit types or `unknown`
- **Biome** for lint + format (no ESLint, no Prettier)
- One component / composable / contract per file
- Descriptive names — no abbreviations, no single-letter variables (except loop index)
- Every new contract function → Foundry test
- Every new composable → Vitest spec

## Commit Convention

`<type>(<scope>): <description>` — Conventional Commits.
Types: `feat`, `fix`, `test`, `docs`, `chore`, `refactor`.
Scopes: `contracts`, `web`, `shared`, `ci`, `docs`.

## Security Guardrails

- Documents never on-chain — only `keccak256` hash
- Write ops gated on-chain via `BondToken.owner()`
- Never log/expose private keys, seeds, or API secrets
- Issuer engagement mandatory — no deployment without acceptance
- All on-chain data is publicly readable by design

## Workflow

1. Read relevant docs and existing code first
2. Plan before writing — break tasks into small testable steps
3. One concern per change — don't mix refactors with features
4. Test alongside — every new function gets a test
5. Commit atomically — each commit self-contained and deployable

## When in Doubt
- **Tech stack** → check `docs/architecture.md`
- **Business rules** → check `docs/domain.md`
- **Compliance** → flag it and ask — do not assume
