# E03 — Roles & Permissions

## Goal
Implement end-to-end role management: authentication, on-chain role checks,
off-chain mirroring in Supabase RLS, and a UI for role administration.

## User Stories

### E03-01 · Authentication flow
**As a** stakeholder (Issuer, Operator, or Viewer)
**I want** to sign in via email or wallet
**So that** I can access the platform without prior crypto experience.

**Acceptance criteria**
- [ ] Auth provider integrated (Privy or Dynamic)
- [ ] Wallet auto-created for email-only users (embedded wallet)
- [ ] Session persisted across page reloads
- [ ] Logout clears session and wallet connection

---

### E03-02 · Off-chain role mirroring
**As a** developer
**I want** on-chain roles mirrored in Supabase with RLS policies
**So that** read-only queries do not require RPC calls.

**Acceptance criteria**
- [ ] Supabase `user_roles` table with `address`, `role`, `project_id`
- [ ] RLS policies enforce Viewer read-only, Operator read-write on reports, Issuer full access
- [ ] A sync mechanism updates Supabase when on-chain roles change (indexer event or webhook)

---

### E03-03 · Role administration UI
**As an** Issuer
**I want** to grant or revoke roles for a project from the web app
**So that** I control who can publish and who can view.

**Acceptance criteria**
- [ ] Admin page listing current roles per project
- [ ] Grant role form: address + role → on-chain tx → Supabase sync
- [ ] Revoke role → on-chain tx → Supabase sync
- [ ] Every change visible in the lifecycle event timeline

---

### E03-04 · Role-based UI guards
**As a** Viewer
**I want** to only see actions I am allowed to perform
**So that** the interface is clean and I cannot trigger unauthorized transactions.

**Acceptance criteria**
- [ ] Navigation and action buttons adapt to the connected user's role
- [ ] Unauthorized contract calls are blocked client-side before tx submission
- [ ] Fallback: contract reverts with clear error if a restricted function is called
