# Rebond — Product Walkthrough Video Plan

**Durée cible** : 4 min 30 – 5 min 00  
**Format** : screencast + voix off (narration en anglais)  
**Résolution** : 1920×1080, 30 fps  
**Musique** : lo-fi ambiante (très basse, fintech/corporate) — cut au début et à la fin  

---

## Checklist technique pré-tournage

- [ ] Navigateur propre (incognito ou profil dédié), dark mode désactivé
- [ ] Fuji testnet connecté, wallet funded (AVAX de test)
- [ ] Seed data déployé (2 securities existantes via `Seed.s.sol`)
- [ ] Au moins 1 vrai PDF de rapport prêt à uploader en live
- [ ] URL de démo accessible (Cloudflare Pages)
- [ ] Résolution écran 1920×1080, zoom navigateur à 110% pour lisibilité
- [ ] Notifications OS désactivées
- [ ] Extension d'enregistrement prête (OBS / Loom / ScreenStudio)

---

## Plan de séquences

### Séquence 0 — Accroche (0:00 → 0:25) · 25s

**Écran** : Landing page Rebond — Hero section avec le texte animé "verify. / trust."

**Narration** :
> Debt securities issuance is structurally opaque. Investors receive PDF reports — when they receive anything at all — and have no way to independently verify data integrity.
>
> Rebond is RWA infrastructure for tokenized securities with verifiable reporting — built on Avalanche.
>
> Let me show you how it works.

**Action** : Rester statique sur la landing page hero. Laisser l'animation "verify./trust." tourner. Scroll lent vers la section "capabilities" pour montrer le bento grid, puis retour.

---

### Séquence 1 — Connexion wallet & Onboarding (0:25 → 0:55) · 30s

**Écran** : Landing page → bouton "Connect" → Privy login modal → dashboard

**Narration** :
> Rebond targets mid-market issuers — corporates, project finance vehicles, renewable energy operators — who want to tokenize debt securities.
>
> Authentication is handled by Privy. That means issuers can connect with any Ethereum-compatible wallet — MetaMask, WalletConnect, Coinbase Wallet — but also sign up with just an email address. Privy automatically creates an embedded wallet behind the scenes, so non-crypto-native users never have to manage keys or install browser extensions.
>
> I'll connect now with my issuer wallet on Avalanche Fuji testnet.

**Actions à l'écran** :
1. Clic sur le bouton "Get Started" ou "Connect Wallet" dans le header
2. Privy modal s'ouvre → montrer les options (wallet **et** email) — pointer les deux avec le curseur
3. Sélection wallet → approbation dans MetaMask
4. Connexion réussie → le header affiche le UserMenu avec l'adresse tronquée
5. Navigation vers `/bonds` (Securities page)

**Transition** : Arrivée sur la page Securities avec les 2 bonds déjà seedées visibles dans le card grid.

> *Quick note — this demo runs in a French-locale browser, so some native UI elements like date pickers or number formats may appear in French. The application itself is fully in English.*

---

### Séquence 2 — Tokenisation d'une security (0:55 → 2:10) · 75s

**Écran** : `/bonds` → clic "Tokenize a Security" → `/bonds/create` (formulaire multi-step)

**Narration** :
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

**Actions à l'écran** :
1. Clic "Tokenize a Security" sur `/bonds`
2. Step 1 : remplir Name = "Rebond Solar Impact 2029", Symbol = "RSOL29", Max Supply = 500,000
3. Step 2 : Nominal = €100, Coupon = 5.25%, Frequency = Semi-annual, Dates
4. Step 3 : Lire le texte du disclaimer, cocher la checkbox ✅
5. Step 4 : Review → clic "Deploy Security Token"
6. Transaction pending *(narration sur le process BondFactory pendant l'attente)* → confirmation → adresse du contrat affichée
7. Clic pour naviguer vers la page du nouveau bond

**⚠️ Note tournage** : Si la transaction prend trop de temps, couper et reprendre au moment de la confirmation (jump cut acceptable). Prévoir 10-15s de buffer.

---

### Séquence 3 — Gestion du whitelist investisseurs (2:10 → 2:55) · 45s

**Écran** : `/bonds/[address]` → onglet "Investors" (visible uniquement pour l'owner)

**Narration** :
> Now I manage who can hold this security. The investor whitelist is an on-chain registry — it reflects KYC decisions made off-chain by the issuer.
>
> I'll add three investor addresses. Each addition is an on-chain transaction.
>
> Only whitelisted addresses can receive tokens — transfers to non-whitelisted addresses are rejected at the smart contract level.

**Actions à l'écran** :
1. Onglet "Investors" visible (car on est l'owner)
2. Champ d'ajout d'adresse → coller une adresse → clic "Whitelist" → transaction confirmée
3. Répéter pour 1-2 autres adresses (montrer la liste qui se construit)
4. *(Optionnel)* Montrer le retrait d'une adresse pour illustrer la révocation

**⚠️ Note tournage** : Pour la vidéo, les 3 adresses peuvent être pré-whitelistées via le seed. Montrer l'ajout d'**une seule** adresse en live pour garder le rythme, puis montrer la liste complète.

---

### Séquence 4 — Minting de tokens (2:55 → 3:25) · 30s

**Écran** : Toujours sur l'onglet "Investors" → section minting

**Narration** :
> With investors whitelisted, I can mint tokens. The maximum supply is enforced on-chain — no over-issuance is possible.
>
> I'll mint 100,000 tokens to Institutional Fund Alpha. The supply counter updates in real time.

**Actions à l'écran** :
1. Sur la liste des investisseurs, clic "Mint" sur un investisseur whitelisté
2. Saisir le montant → confirmer → transaction validée
3. Le solde de l'investisseur et le total supply se mettent à jour

---

### Séquence 5 — Publication de rapport avec ancrage on-chain (3:25 → 4:15) · 50s

**Écran** : `/bonds/[address]` → onglet "Reports"

**Narration** :
> This is where Rebond's core value proposition lives — verifiable reporting.
>
> I upload a report — say, an ESG impact report. The client computes a keccak256 hash locally, before anything leaves the browser. The file is stored off-chain in Cloudflare R2 — documents are never on-chain.
>
> The hash and a metadata URI are then anchored on-chain via the ReportingAnchor contract. This creates an immutable integrity proof.
>
> Now, any third party — an investor, auditor, or regulator — can download this report and independently verify that the file has not been tampered with. The hash matches, or it doesn't. No trust required.

**Actions à l'écran** :
1. Onglet "Reports" → clic "Publish Report"
2. Upload d'un fichier PDF → le hash keccak256 apparaît
3. Remplir les métadonnées (type de rapport, période)
4. Clic "Anchor on-chain" → transaction confirmée
5. Le rapport apparaît dans la liste avec un badge "Verified ✓"
6. *(Optionnel)* Clic "Verify integrity" sur un rapport existant → montrer le résultat de vérification

---

### Séquence 6 — Page publique sans authentification (4:15 → 4:50) · 35s

**Écran** : Déconnexion → navigation vers `/bonds/[address]` (page publique)

**Narration** :
> Everything we've done is publicly readable. Let me disconnect my wallet.
>
> I can still access the full security page — token info, bond terms, published reports with integrity verification, and the complete lifecycle timeline. No wallet required. No authentication. This is the transparency guarantee.
>
> All data lives on Avalanche C-Chain — it exists as long as the network exists, independent of Rebond as a company.

**Actions à l'écran** :
1. Déconnexion via UserMenu → retour à l'état non-authentifié
2. Navigation vers `/bonds` → les securities sont toujours visibles
3. Clic sur un bond → page de détail complète
4. Onglet "Overview" : nom, symbole, supply, terms, adresse du contrat, lien Snowtrace
5. Onglet "Reports" : liste des rapports, vérification d'intégrité accessible
6. Onglet "Timeline" : événements lifecycle en chronologie
7. *(Montrer)* L'onglet "Investors" n'est **pas** visible (réservé à l'owner)

---

### Séquence 7 — Closing (4:50 → 5:00) · 10s

**Écran** : Retour landing page ou freeze frame sur la page publique du bond

**Narration** :
> Rebond — tokenized securities anyone can verify. Built on Avalanche.

**Action** : Logo Rebond + texte "Built on Avalanche" + URL du repo GitHub.

---

## Résumé timing

| # | Séquence | Durée | Cumul |
|---|---|---|---|
| 0 | Accroche — problème & vision | 25s | 0:25 |
| 1 | Connexion wallet & onboarding | 30s | 0:55 |
| 2 | Tokenisation d'une security | 75s | 2:10 |
| 3 | Whitelist investisseurs | 45s | 2:55 |
| 4 | Minting de tokens | 30s | 3:25 |
| 5 | Publication de rapport | 50s | 4:15 |
| 6 | Page publique (sans auth) | 35s | 4:50 |
| 7 | Closing | 10s | 5:00 |

**Total : 5 min 00** (avec marge de 30s si certaines séquences sont plus rapides)

---

## Conseils de production

1. **Rythme** — Pas de silence mort. Si une transaction prend >5s, couper et reprendre à la confirmation (jump cut propre).
2. **Curseur** — Mouvements lents et délibérés. Encercler les éléments importants avec le curseur avant de cliquer.
3. **Zoom** — Zoomer (Cmd+) sur les éléments petits (hash, adresses) pendant qu'on en parle.
4. **Narration** — Ton calme, professionnel, factuel. Pas de superlatifs. Laisser le produit parler.
5. **Engagement checkbox** — C'est LE moment à mettre en valeur. Pause de 2-3s dessus. C'est ce qui différencie Rebond.
6. **Vérification de rapport** — Deuxième moment clé. Montrer le hash match visuellement.
