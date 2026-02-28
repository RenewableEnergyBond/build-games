# Security Policy

## Scope

This policy covers the Rebond monorepo, including:

- **Smart contracts** (`packages/contracts`) — reentrancy, access control bypass, hash collision,
  storage manipulation, upgrade risks
- **Frontend** (`apps/web`) — XSS, authentication bypass, unauthorized transaction signing,
  wallet session leakage
- **Infrastructure configuration** — exposed secrets, misconfigured storage access policies,
  misconfigured Supabase RLS rules

**Out of scope**: social engineering, issues in upstream dependencies not specific to this
integration, UI styling inconsistencies.

---

## Supported Versions

| Component | Branch in scope |
|---|---|
| Smart contracts | `main` |
| Frontend | `main` |

---

## Reporting a Vulnerability

**Do not open a public GitHub issue for security vulnerabilities.**

Report security issues by email to: **security@rebond.eco**

Include in your report:

- A clear description of the vulnerability
- Steps to reproduce or a proof-of-concept
- Potential impact and affected components
- Suggested remediation (optional but appreciated)

---

## Response Timeline

| Step | Target |
|---|---|
| Acknowledgement | Within 48 hours |
| Triage and severity assessment | Within 7 days |
| Patch or mitigation (critical) | Within 14 days |
| Coordinated public disclosure | After patch is deployed |

---

## Critical Severity by Definition

The following are treated as **critical** regardless of exploitability assessment:

- Any path allowing **unauthorised on-chain role escalation** (bypassing `RoleManager`)
- Any path allowing **document hash substitution** without detection
- **Exposure of private keys, wallet seeds, or API secrets** in code, logs, or environment output
- **Unintended on-chain storage of personal or regulated data** (KYC documents, investor identity,
  subscription details) — this would breach both MiFID confidentiality obligations and GDPR
