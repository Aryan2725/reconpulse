import type { DiscrepancyCategory } from '../types/recon';

export function formatInr(amount: number, decimals = 2): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${safe.toLocaleString('en-IN', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}`;
}

export function formatInrCompact(amount: number): string {
  const safe = Number.isFinite(amount) ? amount : 0;
  return `₹${Math.round(safe).toLocaleString('en-IN')}`;
}

export function formatPct(pct: number): string {
  const safe = Number.isFinite(pct) ? pct : 0;
  return `${safe.toFixed(2)}%`;
}

export const CATEGORY_LABELS: Record<DiscrepancyCategory, string> = {
  commission_overcharge: 'Commission slab overcharge',
  uncredited_rto: 'Uncredited RTO / return',
  weight_dispute: 'Volumetric weight dispute',
  grn_shortage: 'Q-comm GRN shortage',
  tcs_mismatch: '1% GST TCS mismatch',
};

export const CATEGORY_ORDER: DiscrepancyCategory[] = [
  'commission_overcharge',
  'uncredited_rto',
  'weight_dispute',
  'grn_shortage',
  'tcs_mismatch',
];
