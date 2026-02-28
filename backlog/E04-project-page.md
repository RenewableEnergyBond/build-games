# E04 — Project / SPV Page

## Goal
Provide a clean, institutional "single source of truth" page for each renewable energy project,
showing overview, documents, status, and timeline to authorised stakeholders.

## User Stories

### E04-01 · Project creation
**As an** Issuer
**I want** to create a new project with name, technology, location, and description
**So that** stakeholders have a central reference for this SPV.

**Acceptance criteria**
- [ ] Form: name, technology type (solar / wind / hydro / other), location, description
- [ ] Project stored in Supabase with a unique `projectId` (bytes32, derived)
- [ ] Project appears in the Issuer's dashboard after creation

---

### E04-02 · Project overview page
**As a** Viewer
**I want** to see a project's key information at a glance
**So that** I understand the SPV context before diving into documents.

**Acceptance criteria**
- [ ] Hero section: name, technology, location, lifecycle stage badge
- [ ] Summary card with description
- [ ] Key metrics (documents anchored, events recorded)
- [ ] Responsive layout (desktop-first, mobile acceptable)

---

### E04-03 · Documents list
**As a** Viewer
**I want** to see all published documents for a project
**So that** I can download and verify them.

**Acceptance criteria**
- [ ] Table/list: document name, type, anchor date, status (verified ✅ / pending ⏳)
- [ ] Download button (fetches from R2 via signed URL)
- [ ] Verify button (triggers client-side hash check, see E05)

---

### E04-04 · Lifecycle stage indicator
**As a** Viewer
**I want** to see where the project sits in its lifecycle
**So that** I know the current status at a glance.

**Acceptance criteria**
- [ ] Stage progression: Draft → Issuance → Active → Matured
- [ ] Stage derived from the latest lifecycle event on-chain
- [ ] Visual stepper or badge component

---

### E04-05 · Project listing / dashboard
**As a** stakeholder
**I want** a dashboard listing all projects I have access to
**So that** I can navigate between SPVs.

**Acceptance criteria**
- [ ] Card grid with project name, technology, stage, last activity date
- [ ] Filtered by user's role assignments (Supabase RLS)
- [ ] Search / filter by technology type or stage
