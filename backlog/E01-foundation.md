# E01 — Foundation & Monorepo Setup

## Goal
Scaffold the monorepo, configure tooling, CI/CD pipeline, and deployment targets
so the team can start developing with a clean, reproducible environment.

## User Stories

### E01-01 · Monorepo scaffold
**As a** developer
**I want** the monorepo initialised with `apps/web`, `packages/contracts`, `packages/shared`
**So that** every package has its own concern and can be built independently.

**Acceptance criteria**
- [ ] `pnpm install` succeeds from root
- [ ] Turborepo build pipeline resolves dependencies between packages
- [ ] Each package has its own `tsconfig.json` (or foundry config)

---

### E01-02 · Biome configuration
**As a** developer
**I want** a single Biome config at the root enforcing lint + format rules
**So that** code style is consistent across the entire repo.

**Acceptance criteria**
- [ ] `pnpm lint` and `pnpm format` work from root
- [ ] No ESLint or Prettier config exists anywhere in the repo
- [ ] CI fails on lint errors

---

### E01-03 · Foundry project setup
**As a** smart-contract developer
**I want** the Foundry project initialised in `packages/contracts`
**So that** I can compile, test, and deploy contracts.

**Acceptance criteria**
- [ ] `forge build` compiles with zero warnings
- [ ] `forge test` runs a placeholder test successfully
- [ ] OpenZeppelin dependencies installed via `forge install`

---

### E01-04 · Nuxt application setup
**As a** frontend developer
**I want** a Nuxt 3 app in `apps/web` with Nuxt UI, Tailwind, and TypeScript
**So that** I can start building pages immediately.

**Acceptance criteria**
- [ ] `pnpm dev` starts the dev server
- [ ] A placeholder index page renders with Nuxt UI components
- [ ] TypeScript strict mode enabled

---

### E01-05 · CI pipeline
**As a** developer
**I want** GitHub Actions running lint, contract tests, and frontend type-check on every PR
**So that** regressions are caught before merge.

**Acceptance criteria**
- [ ] Workflow triggers on `push` and `pull_request` to `main`
- [ ] Jobs: lint → contracts test → frontend type-check
- [ ] Badge in README

---

### E01-06 · Deployment targets
**As a** developer
**I want** Vercel configured for the frontend and a Foundry deploy script targeting Fuji testnet
**So that** we can demo at any time.

**Acceptance criteria**
- [ ] Vercel preview deploys on PR
- [ ] `forge script` deploys to Fuji with a documented `.env.example`
- [ ] Deployed contract addresses tracked in `packages/shared`
