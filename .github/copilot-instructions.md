# Copilot Instructions — Rebond MVP

## Project Context
Rebond is a compliance-first renewable bond financing platform.
The blockchain layer provides **auditability only** — it does not replace regulated intermediaries.

## Reference Documents
- **Architecture & Stack** → `docs/architecture.md`
- **Domain Model & Workflows** → `docs/domain.md`

Always consult these before generating code. They are the source of truth for technology choices and business logic.

## Monorepo Layout
- `apps/web` — frontend application
- `packages/contracts` — smart contracts
- `packages/shared` — shared ABIs, types, constants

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
- **Sensitive documents are never stored on-chain** — only their hash
- **Role checks must exist at both layers** — on-chain (contracts) and off-chain (database)
- **Never log or expose** private keys, seeds, or API secrets in code or terminal output
- **No regulated logic on-chain** — issuance, KYC, investor registry stay off-chain with the licensed intermediary

## When in Doubt
- If a decision involves **tech stack** → check `docs/architecture.md`
- If a decision involves **business rules** → check `docs/domain.md`
- If a decision involves **compliance** → flag it and ask — do not assume
