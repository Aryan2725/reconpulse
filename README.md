# ReconPulse — D2C Marketplace & Quick-Commerce Payout Auditor

[![Live Demo](https://img.shields.io/badge/LIVE_DEMO-GITHUB_PAGES-f59e0b?style=flat-square&logo=github&logoColor=09090b&labelColor=18181b)](https://aryan2725.github.io/reconpulse/)
[![License: MIT](https://img.shields.io/badge/LICENSE-MIT-10b981?style=flat-square&labelColor=18181b)](./LICENSE)

> **Forensic 3-way reconciliation workbench** for Indian D2C brands selling across **Amazon, Flipkart, Blinkit, Zepto, and Swiggy Instamart**. Audits every Order ID, PO, and SKU against contracted rate cards and WMS/GRN logs to catch silent margin leakage before marketplace claim windows expire.

---

## Why ReconPulse?

D2C finance and ops teams often reconcile marketplace payouts at the **summary level** (*"Did the net bank payout arrive?"*), which hides **2%–5% silent margin leakage** inside 20,000+ settlement rows:

1. **Commission Slab Overcharges:** Contracted category slab vs. billed marketplace commission %.
2. **Uncredited RTO / Ghost Returns:** Orders marked `RTO` or `Return` with reverse shipping deducted, but no warehouse inward scan and no reimbursement.
3. **Courier Volumetric Weight Disputes:** Billed weight slab exceeding contracted SKU dead/volumetric weight.
4. **Quick-Commerce GRN Shortages:** Dispatched PO units vs. dark-store Goods Receipt Note (GRN) accepted units on Blinkit, Zepto, and Instamart.
5. **1% GST TCS Mismatches:** Excess or unaligned Sec 52 TCS deductions against net taxable value.

---

## How It Works (3-Way Reconciliation Pipeline)

```mermaid
flowchart TD
    A["1. Ingest<br/>Pick sample D2C payout or upload/paste CSV"] --> B["2. RFC-4180 CSV Parser &amp; Schema Normalizer<br/>Key by Order / PO ID + SKU + Channel"]
    B --> C["3. Deterministic Rupee-Exact Audit Engine<br/>Contract Rate Card vs. Settlement vs. WMS / GRN"]
    C --> D["4. Audit Workbench<br/>Settlement Margin Bridge + Recovery Statement + 3-Way Match Inspector"]
    D --> E{"Claim Window Urgency<br/>&lt; 5 Days Left?"}
    E -- "Urgent &amp; Standard" --> F["5. 1-Click Dispute Claim Pack<br/>Channel-grouped Evidence CSV + KAM Escalation Email"]
```

---

## UI Snapshots

### 1. Audit Workbench (Margin Bridge, Recovery Statement & Live 3-Way Match Inspector)
![Audit Workbench](./docs/screenshots/v2_1_workbench.png)

### 2. Dispute Claim Packs (Auto-Drafted KAM Email & Evidence CSV)
![Dispute Claim Packs](./docs/screenshots/v2_2_claim_packs.png)

### 3. Custom Settlement CSV Upload & Live Reconciliation
![Upload CSV Modal](./docs/screenshots/v2_3_csv_modal.png)

---

## Tech Stack & Local Setup

- **Frontend:** React 18, TypeScript, Vite, Tailwind CSS, Recharts, Lucide React
- **Engine & Tests:** Pure TypeScript deterministic audit engine (`src/engine/reconcile.ts`) verified with Vitest (`src/engine/reconcile.test.ts`)

```bash
# Install dependencies
npm install

# Run reconciliation engine unit tests (9/9)
npm test

# Start local dev server
npm run dev

# Typecheck and build for production
npm run build
```
