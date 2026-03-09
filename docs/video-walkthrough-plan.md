# Rebond — Product Walkthrough Video Plan

**Target duration**: 4 min 30 – 5 min 00  
**Format**: screencast + voiceover (English narration)  
**Resolution**: 1920×1080, 30 fps  
**Music**: lo-fi ambient (very low, fintech/corporate tone) — fade in at start and out at end  

---

## Pre-Recording Technical Checklist

- [ ] Clean browser (incognito or dedicated profile), dark mode disabled
- [ ] Fuji testnet connected, wallet funded (test AVAX)
- [ ] Seed data deployed (2 existing securities via `Seed.s.sol`)
- [ ] At least 1 real PDF report ready to upload live
- [ ] Demo URL accessible (Cloudflare Pages)
- [ ] Screen resolution 1920×1080, browser zoom at 110% for readability
- [ ] OS notifications disabled
- [ ] Recording tool ready (OBS / Loom / ScreenStudio)

---

## Sequence Plan

### Sequence 0 — Hook (0:00 → 0:25) · 25s

**Screen**: Rebond landing page — Hero section with animated "verify. / trust." text

**Narration**:
> Debt securities issuance is structurally opaque. Investors receive PDF reports — when they receive anything at all — and have no way to independently verify data integrity.
>
> Rebond is RWA infrastructure for tokenized securities with verifiable reporting — built on Avalanche.
>
> Let me show you how it works.

**Action**: Stay static on the landing page hero. Let the "verify./trust." animation cycle. Slow scroll toward the "capabilities" section to show the bento grid, then scroll back.

---

### Sequence 1 — Wallet Connection & Onboarding (0:25 → 0:55) · 30s

**Screen**: Landing page → "Connect" button → Privy login modal → dashboard

**Narration**:
> Rebond targets mid-market issuers — corporates, project finance vehicles, renewable energy operators — who want to tokenize debt securities.
>
> Authentication is handled by Privy. That means issuers can connect with any Ethereum-compatible wallet — MetaMask, WalletConnect, Coinbase Wallet — but also sign up with just an email address. Privy automatically creates an embedded wallet behind the scenes, so non-crypto-native users never have to manage keys or install browser extensions.
>
> I'll connect now with my issuer wallet on Avalanche Fuji testnet.

**On-screen actions**:
1. Click the "Get Started" or "Connect Wallet" button in the header
2. Privy modal opens → show both options (wallet **and** email) — hover the cursor over each
3. Select wallet → approve in MetaMask
4. Connection successful → header displays UserMenu with truncated address
5. Navigate to `/bonds` (Securities page)

**Transition**: Arrive on the Securities page with the 2 seeded bonds visible in the card grid.

> *Quick note — this demo runs in a French-locale browser, so some native UI elements like date pickers or number formats may appear in French. The application itself is fully in English.*

---

### Sequence 2 — Security Tokenization (0:55 → 2:10) · 75s

**Screen**: `/bonds` → click "Tokenize a Security" → `/bonds/create` (multi-step form)

**Narration**:
> Let's tokenize a new security. Rebond provides a guided four-step form.
>
> **Step one** — I define the token parameters: name, symbol, and maximum supply. This will be an ERC-20 security token deployed on Avalanche C-Chain.
>
> **Step two** — the bond terms: nominal value, coupon rate, payment frequency, issuance and maturity dates. All metadata is stored on-chain for public verifiability.
>
> **Step three** — and this is critical — the regulatory engagement. The issuer must explicitly accept that they bear full regulatory responsibility. This checkbox is enforced at the smart contract level — the BondFactory will reject deployment if engagement is not accepted. Rebond is infrastructure, not a regulated entity.
>
> **Step four** — a summary for review. One click deploys the security token via the BondFactory contract.
>
> The transaction is now submitted to Avalanche C-Chain. The BondFactory contract verifies the engagement flag, deploys a new BondToken instance, and registers it in the on-chain registry. This typically confirms within a couple of seconds on Avalanche.
>
> And there it is — our security token is live. We have a unique contract address on C-Chain, verified and publicly accessible.

**On-screen actions**:
1. Click "Tokenize a Security" on `/bonds`
2. Step 1: fill Name = "Rebond Solar Impact 2029", Symbol = "RSOL29", Max Supply = 500,000
3. Step 2: Nominal = €100, Coupon = 5.25%, Frequency = Semi-annual, Dates
4. Step 3: Read the disclaimer text, check the checkbox ✅
5. Step 4: Review → click "Deploy Security Token"
6. Transaction pending *(narrate the BondFactory process while waiting)* → confirmation → contract address displayed
7. Click to navigate to the new bond's page

**⚠️ Recording note**: If the transaction takes too long, cut and resume at the confirmation (clean jump cut). Allow 10–15s buffer.

---

### Sequence 3 — Investor Whitelist Management (2:10 → 2:55) · 45s

**Screen**: `/bonds/[address]` → "Investors" tab (visible only to the owner)

**Narration**:
> Now I manage who can hold this security. The investor whitelist is an on-chain registry — it reflects KYC decisions made off-chain by the issuer.
>
> I'll add three investor addresses. Each addition is an on-chain transaction.
>
> Only whitelisted addresses can receive tokens — transfers to non-whitelisted addresses are rejected at the smart contract level.

**On-screen actions**:
1. "Investors" tab visible (because we are the owner)
2. Address input field → paste an address → click "Whitelist" → transaction confirmed
3. Repeat for 1–2 more addresses (show the list building up)
4. *(Optional)* Show removal of an address to illustrate revocation

**⚠️ Recording note**: For the video, the 3 addresses can be pre-whitelisted via the seed. Show the addition of **one** address live to keep the pace, then show the full list.

---

### Sequence 4 — Token Minting (2:55 → 3:25) · 30s

**Screen**: Still on the "Investors" tab → minting section

**Narration**:
> With investors whitelisted, I can mint tokens. The maximum supply is enforced on-chain — no over-issuance is possible.
>
> I'll mint 100,000 tokens to Institutional Fund Alpha. The supply counter updates in real time.

**On-screen actions**:
1. In the investor list, click "Mint" on a whitelisted investor
2. Enter the amount → confirm → transaction validated
3. The investor's balance and total supply update

---

### Sequence 5 — Report Publishing with On-Chain Anchoring (3:25 → 4:15) · 50s

**Screen**: `/bonds/[address]` → "Reports" tab

**Narration**:
> This is where Rebond's core value proposition lives — verifiable reporting.
>
> I upload a report — say, an ESG impact report. The client computes a keccak256 hash locally, before anything leaves the browser. The file is stored off-chain in Cloudflare R2 — documents are never on-chain.
>
> The hash and a metadata URI are then anchored on-chain via the ReportingAnchor contract. This creates an immutable integrity proof.
>
> Now, any third party — an investor, auditor, or regulator — can download this report and independently verify that the file has not been tampered with. The hash matches, or it doesn't. No trust required.

**On-screen actions**:
1. "Reports" tab → click "Publish Report"
2. Upload a PDF file → the keccak256 hash appears
3. Fill in metadata (report type, period)
4. Click "Anchor on-chain" → transaction confirmed
5. The report appears in the list with a "Verified ✓" badge
6. *(Optional)* Click "Verify integrity" on an existing report → show the verification result

---

### Sequence 6 — Public Page Without Authentication (4:15 → 4:50) · 35s

**Screen**: Disconnect → navigate to `/bonds/[address]` (public page)

**Narration**:
> Everything we've done is publicly readable. Let me disconnect my wallet.
>
> I can still access the full security page — token info, bond terms, published reports with integrity verification, and the complete lifecycle timeline. No wallet required. No authentication. This is the transparency guarantee.
>
> All data lives on Avalanche C-Chain — it exists as long as the network exists, independent of Rebond as a company.

**On-screen actions**:
1. Disconnect via UserMenu → return to unauthenticated state
2. Navigate to `/bonds` → securities are still visible
3. Click on a bond → full detail page
4. "Overview" tab: name, symbol, supply, terms, contract address, Snowtrace link
5. "Reports" tab: report list, integrity verification accessible
6. "Timeline" tab: lifecycle events in chronological order
7. *(Show)* The "Investors" tab is **not** visible (reserved for the owner)

---

### Sequence 7 — Closing (4:50 → 5:00) · 10s

**Screen**: Return to landing page or freeze frame on the bond's public page

**Narration**:
> Rebond — tokenized securities anyone can verify. Built on Avalanche.

**Action**: Rebond logo + "Built on Avalanche" text + GitHub repo URL.

---

## Timing Summary

| # | Sequence | Duration | Cumulative |
|---|---|---|---|
| 0 | Hook — problem & vision | 25s | 0:25 |
| 1 | Wallet connection & onboarding | 30s | 0:55 |
| 2 | Security tokenization | 75s | 2:10 |
| 3 | Investor whitelist | 45s | 2:55 |
| 4 | Token minting | 30s | 3:25 |
| 5 | Report publishing | 50s | 4:15 |
| 6 | Public page (no auth) | 35s | 4:50 |
| 7 | Closing | 10s | 5:00 |

**Total: 5 min 00** (with 30s margin if some sequences run shorter)

---

## Production Tips

1. **Pacing** — No dead silence. If a transaction takes >5s, cut and resume at the confirmation (clean jump cut).
2. **Cursor** — Slow, deliberate movements. Circle important elements with the cursor before clicking.
3. **Zoom** — Zoom in (Cmd+) on small elements (hashes, addresses) while narrating about them.
4. **Narration** — Calm, professional, factual tone. No superlatives. Let the product speak.
5. **Engagement checkbox** — This is THE moment to highlight. Pause 2–3s on it. It's what sets Rebond apart.
6. **Report verification** — Second key moment. Show the hash match visually.
