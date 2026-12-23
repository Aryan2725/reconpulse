# ReconPulse — Unslop Direction & Design Spec

> Establishes the **Warm Paper & Royal Indigo Forensic Workbench** aesthetic for ReconPulse: a top-nav, split-pane audit workbench with zero sidebar, zero 4-card KPI row, and zero dark/teal/orange slop.

## 5-Line Unslop Direction

- **Product.** Automated order-to-payout forensic reconciliation workbench for Indian D2C finance and ops teams across Amazon, Flipkart, Blinkit, Zepto, and Instamart.
- **Character.** Exact, editorial, forensic.
- **World.** Warm cotton ledger sheets, fountain-pen Royal Indigo audit marks, and itemized bank-statement receipts under daylight.
- **Moments.** The 58/42 Settlement Margin Bridge + Forensic Recovery Statement receipt, and the live 55/45 split-pane Discrepancy Queue + always-visible 3-Way Match Inspector.
- **Signature.** Monospace `tabular-nums` INR (`₹`) receipt lines with `1px solid #E7E5E4` stone hairlines and a `2px` Royal Indigo (`#3730A3`) active selection rail.

---

## Color Tokens (Warm Paper & Royal Indigo)

| Role | Hex | CSS Variable | Usage |
|---|---|---|---|
| Page Background | `#FAF8F5` | `--rp-bg` | Warm paper workspace canvas |
| Sheet / Card Surface | `#FFFFFF` | `--rp-surface` | Crisp white audit sheets, statements, inspector panels |
| Raised / Subtle Fill | `#F5F2EC` | `--rp-surface-raised` | Hover states, segmented control track, subtle table headers |
| Stone Hairline | `#E7E5E4` | `--rp-border` | `1px` dividers, card outlines, receipt rules |
| Deep Carbon Ink | `#18181B` | `--rp-ink-primary` | Primary figures, headings, ledger IDs |
| Muted Stone | `#57534E` | `--rp-ink-secondary` | Labels, metadata, secondary copy |
| Subtle Stone | `#78716C` | `--rp-ink-muted` | Axis ticks, column headers, timestamps |
| Royal Indigo Primary | `#3730A3` | `--rp-accent` | Primary CTA fill, active switcher, active selection rail |
| Royal Indigo Hover | `#4338CA` | `--rp-accent-hover` | Button hover, interactive indigo highlights |
| Indigo Tint | `#EEF2FF` | `--rp-accent-tint` | Selected row tint, active channel pill tint |
| Crimson Audit Flag | `#BE123C` | `--rp-crimson` | Verified leakage, `<5d` claim expiry alerts, shortages |
| Forest Recovery Green | `#15803D` | `--rp-forest` | Healthy claim windows (`>12d`), copied confirmation |

**Forbidden:** Teal/emerald accents, dark-mode surfaces, orange hues, left-hand navigation sidebars, 4-card KPI rows, slide-over inspection drawers, hue gradients, colored glows, radial blobs, and emojis.

---

## Typography Tokens

- **Interface Font:** `IBM Plex Sans` (`400`, `500`, `600`) — sentence case everywhere.
- **Monospace Figures & IDs:** `IBM Plex Mono` (`400`, `500`) with `font-variant-numeric: tabular-nums` on all `₹` amounts, percentages, order/PO IDs, SKUs, and receipt lines.

---

## Layout & Component Spec

1. **Top Navigation Bar (`56px`, full-width, `max-w-[1380px]` centered):**
   - Left: Geometric ReconPulse brand mark (`#3730A3`) + `ReconPulse` wordmark.
   - Center: Segmented pill switcher: `Audit Workbench` | `Dispute Claim Packs`.
   - Right: Dataset selector dropdown (`BeastNutrition — Oct Payout` / `CleanGlow D2C — Nov Payout`), `Upload CSV` secondary button, and primary Royal Indigo `Export Claim Pack` button.
2. **Audit Workbench — Top Band (`58%` Left / `42%` Right):**
   - **Left (`58%`) — Settlement Margin Bridge:** Recharts horizontal/stacked channel breakdown comparing Gross Order Value, Net Payout, and Verified Leakage across channels, with clickable channel filter pills (`All`, `Amazon`, `Blinkit`, `Zepto`, `Flipkart`, `Instamart`) and an inline `<5d Claim Expiry` alert strip.
   - **Right (`42%`) — Forensic Recovery Statement:** Itemized receipt card in `IBM Plex Mono` (`Gross -> Net -> Recoverable ₹ & %`), clickable discrepancy category breakdown lines that filter the queue below, and an `Open Claim Pack ->` action button.
3. **Audit Workbench — Bottom Band (`55%` Left / `45%` Right Live Split-Pane):**
   - **Left (`55%`) — Discrepancy Queue:** Search input, category filter, and compact clickable rows showing `Order/PO ID`, `Channel` badge, `Category`, `Recoverable ₹`, and `Expiry days`.
   - **Right (`45%`) — Live 3-Way Match Inspector:** Always-visible panel showing the selected finding's side-by-side `Contract Rate Card` vs. `Marketplace Settlement` vs. `WMS / GRN Evidence`, plus `Open Channel Claim Pack` button.
4. **Dispute Claim Packs & CSV Upload Modal:**
   - Styled in the same Warm Paper (`#FAF8F5`), Crisp White (`#FFFFFF`), Stone hairline (`#E7E5E4`), and Royal Indigo (`#3730A3`) system.
