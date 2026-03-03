# Contributing to Rebond

## Prerequisites

| Tool | Version |
|---|---|
| Node.js | ≥ 20 |
| pnpm | ≥ 9 |
| Foundry | latest (`foundryup`) |

## Local Setup

```bash
git clone https://github.com/RenewableEnergyBond/build-games.git && cd build-games
pnpm install
cp .env.example .env   # fill in required values before running any script
```

---

## Branch Strategy

| Branch | Purpose |
|---|---|
| `main` | Protected — always deployable, CI must be green |
| `feat/<scope>/<description>` | New features |
| `fix/<scope>/<description>` | Bug fixes |
| `chore/<scope>/<description>` | Tooling, dependencies, CI, docs |

**Examples**: `feat/contracts/document-anchor`, `fix/web/verify-hash-display`, `chore/ci/add-lint-job`

Pull requests must target `main`. **Squash-merge** is the default strategy — keep history clean.

---

## Commit Convention

Follow [Conventional Commits](https://www.conventionalcommits.org/):

```
<type>(<scope>): <short imperative summary>
```

| Type | When to use |
|---|---|
| `feat` | New feature or capability |
| `fix` | Bug fix |
| `test` | Adding or updating tests |
| `docs` | Documentation only |
| `chore` | Build, tooling, CI, dependencies (no production code change) |
| `refactor` | Code restructuring without behaviour change |

**Scope** maps to the monorepo package: `contracts`, `web`, `shared`, `ci`, `docs`.

**Examples**:
- `feat(contracts): add BondToken with whitelist and bond metadata`
- `test(contracts): ownership-based access control on LifecycleEventLog`
- `fix(web): display correct actor address in event timeline`
- `chore(ci): add Foundry test job to GitHub Actions`

---

## Pull Request Process

1. Branch from `main` with a descriptive name (see Branch Strategy above)
2. Implement the feature with accompanying tests
3. Ensure all checks pass locally (see below)
4. Open a PR with a clear description referencing the backlog story (e.g. `Closes E02-02`)
5. At least **one approval** required before merge
6. Squash-merge into `main` — the squashed commit message must follow Conventional Commits

---

## Running Checks Locally

```bash
# Lint (Biome)
pnpm lint

# Format check — does not write files
pnpm format --check

# Smart contract build + tests
pnpm --filter contracts build
pnpm --filter contracts test

# Frontend TypeScript type-check
pnpm --filter web typecheck
```

CI runs the exact same checks on every push. A failing CI **blocks merge**.

---

## Code Quality Rules

- **TypeScript strict mode** — no `any`; use explicit types or `unknown`
- **Biome** for all linting and formatting — no ESLint, no Prettier anywhere in the repo
- **One concern per file** — one component, composable, or contract per file
- **Descriptive names** — no abbreviations, no single-letter variables outside loops
- **All code and comments in English**
- **Every new contract function gets a Foundry test**
- **Every new composable gets a Vitest spec**

Refer to [docs/architecture.md](docs/architecture.md) for technology choices
and [docs/domain.md](docs/domain.md) for business rules.
When in doubt about a technical decision, check the [ADRs](docs/adr/).

---

## Security

Never commit private keys, seed phrases, or API secrets.
Report vulnerabilities as described in [SECURITY.md](SECURITY.md).
