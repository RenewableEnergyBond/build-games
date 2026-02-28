# E08 — Reporting Dashboard (ESG & Performance)

## Goal
Provide a reporting page where Operators can publish ESG and performance reports,
and Viewers can track progress with verified, anchored disclosures.

## User Stories

### E08-01 · Report creation form
**As an** Operator
**I want** to fill a structured report form with key ESG and performance indicators
**So that** reporting is consistent and machine-readable.

**Acceptance criteria**
- [ ] Form fields: reporting period, energy produced (MWh), CO₂ avoided (tCO₂), revenue, operational notes
- [ ] Draft saved in Supabase (not yet published or anchored)
- [ ] Editable until explicitly published

---

### E08-02 · Report publishing workflow
**As an** Operator
**I want** to publish a report, anchor its hash on-chain, and record a lifecycle event
**So that** the disclosure is verifiable and timestamped.

**Acceptance criteria**
- [ ] "Publish" action: generates PDF → uploads to R2 → hashes → anchors on-chain
- [ ] `REPORT_PUBLISHED` lifecycle event recorded automatically
- [ ] Published report is immutable (no further edits)
- [ ] Status changes from Draft → Published in the UI

---

### E08-03 · Reporting dashboard view
**As a** Viewer
**I want** to see a dashboard with the latest ESG and performance metrics
**So that** I can track the project's progress over time.

**Acceptance criteria**
- [ ] Summary cards: total energy produced, total CO₂ avoided, latest revenue
- [ ] Chart: metrics over time (per reporting period)
- [ ] List of all published reports with anchoring status and verify button

---

### E08-04 · Report download with integrity check
**As a** Viewer
**I want** to download a report PDF and verify its integrity
**So that** I can trust the document I received.

**Acceptance criteria**
- [ ] Download button fetches PDF from R2
- [ ] Optional: automatic integrity check on download (hash comparison)
- [ ] Verification result displayed inline (✅ / ⚠️)
