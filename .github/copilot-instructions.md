# Copilot Instructions — Rebond MVP

## Project Context
Rebond is a **bond tokenisation and reporting platform on Avalanche**.
Issuers deploy ERC-20 security tokens via a guided web interface, manage an investor whitelist,
and publish structured reporting with on-chain integrity anchoring.

> **Regulatory model**: Rebond is a technical tool. The issuer bears full regulatory responsibility
> and explicitly accepts this obligation before deploying any token contract.
> Rebond does not handle distribution, secondary trading, settlement, or custody.

## Reference Documents
- **Product Vision** → `docs/vision.md`
- **Architecture & Stack** → `docs/architecture.md`
- **Domain Model & Workflows** → `docs/domain.md`

Always consult these before generating code. They are the source of truth for technology choices and business logic.

## Monorepo Layout
- `apps/web` — frontend application (Nuxt 3)
- `packages/contracts` — smart contracts (Foundry)
- `packages/shared` — shared ABIs, types, constants

## Smart Contract Architecture
- **Platform contracts** (deployed once): `BondFactory`, `ReportingAnchor`, `LifecycleEventLog`
- **Per-bond contracts** (deployed per issuance): `BondToken` (ERC-20 + whitelist + pausable + bond metadata)
- `BondFactory` deploys `BondToken` instances and requires issuer engagement acceptance
- `ReportingAnchor` and `LifecycleEventLog` are keyed by **token address**
- **Permission model**: `BondToken.owner() == msg.sender` — no separate role registry

## Code Quality
- All code and comments in **English**
- **TypeScript strict mode** — no `any`, prefer explicit types or `unknown`
- Use **Biome** for linting and formatting (no ESLint, no Prettier)
- Prefer small, focused files — one component / composable / contract per file
- Name files and symbols descriptively — no abbreviations, no single-letter variables outside loops

## Workflow
1. **Understand first** — read relevant docs and existing code before generating
2. **Plan before writing** — break complex tasks into small, testable steps
3. **One concern per change** — avoid mixing refactors with new features
4. **Test alongside** — every new contract function gets a test; every new composable gets a spec
5. **Commit atomically** — each commit should be self-contained and deployable

## Commit Convention
Follow **Conventional Commits**: `feat:`, `fix:`, `chore:`, `docs:`, `test:`
Scope by package when relevant: `feat(contracts):`, `fix(web):`, `chore(shared):`

## Security & Compliance Guardrails
- **Report documents are never stored on-chain** — only their `keccak256` hash
- **Write operations are gated on-chain** — `BondToken.owner()` check for all issuer actions
- **Never log or expose** private keys, seeds, or API secrets in code or terminal output
- **Issuer engagement is mandatory** — no contract deployment without explicit acceptance
- **Public data by design** — token metadata and report anchors are publicly readable on-chain

## When in Doubt
- If a decision involves **tech stack** → check `docs/architecture.md`
- If a decision involves **business rules** → check `docs/domain.md`
- If a decision involves **compliance** → flag it and ask — do not assume
