import { ArrowRight, FileText } from 'lucide-react';
import type {
  AuditFinding,
  MarketplaceChannel,
  ReconDataset,
} from '../types/recon';
import { CATEGORY_LABELS, formatInr } from '../utils/format';

interface MatchInspectorProps {
  finding: AuditFinding | null;
  dataset: ReconDataset;
  onOpenClaimPack: (channel: MarketplaceChannel) => void;
}

export function MatchInspector({
  finding,
  dataset,
  onOpenClaimPack,
}: MatchInspectorProps) {
  if (!finding) {
    return (
      <aside
        aria-label="3-Way Match Inspector"
        className="bg-white border border-[#E7E5E4] rounded-[12px] p-6 flex flex-col items-center justify-center text-center min-h-[340px]"
      >
        <div className="text-[14px] font-medium text-[#18181B]">
          3-Way Match Inspector
        </div>
        <p className="text-[12px] text-[#78716C] mt-1 max-w-xs">
          Select a discrepancy case from the queue to inspect its Contract Rate
          Card, Marketplace Settlement, and WMS/GRN evidence side-by-side.
        </p>
      </aside>
    );
  }

  const rateCard = dataset.rateCard.find(
    (r) => r.channel === finding.channel && r.sku === finding.sku
  );
  const settlement = dataset.settlements.find(
    (s) => s.orderId === finding.orderId && s.channel === finding.channel
  );
  const grn = dataset.grnLogs.find(
    (g) => g.poNumber === finding.orderId && g.channel === finding.channel
  );

  return (
    <aside
      aria-label={`3-Way Match Inspector for ${finding.orderId}`}
      className="bg-white border border-[#E7E5E4] rounded-[12px] flex flex-col justify-between overflow-hidden"
    >
      {/* Inspector Header */}
      <div className="px-5 py-4 border-b border-[#E7E5E4] flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-2">
            <span className="font-mono tabular-nums text-[11px] px-2 py-0.5 rounded-[5px] bg-[#EEF2FF] text-[#3730A3] border border-[#3730A3]/20 font-medium">
              {finding.id}
            </span>
            <span className="text-[12px] font-medium text-[#57534E]">
              {finding.channel}
            </span>
            <span className="text-[#E7E5E4]">·</span>
            <span
              className={`font-mono tabular-nums text-[11px] font-medium ${
                finding.claimWindowDaysLeft <= 5
                  ? 'text-[#BE123C]'
                  : 'text-[#57534E]'
              }`}
            >
              {finding.claimWindowDaysLeft}d claim window
            </span>
          </div>
          <h2 className="mt-1.5 font-mono tabular-nums text-[15px] font-medium text-[#18181B] truncate">
            {finding.orderId}
          </h2>
          <p className="text-[12px] text-[#57534E] truncate mt-0.5">
            {finding.sku} — {finding.skuName}
          </p>
        </div>

        <div className="text-right shrink-0">
          <div className="text-[11px] text-[#78716C]">Recoverable</div>
          <div className="font-mono tabular-nums text-[16px] font-medium text-[#BE123C]">
            {formatInr(finding.recoverableAmount, 2)}
          </div>
        </div>
      </div>

      {/* Inspector Body */}
      <div className="p-5 space-y-4">
        {/* Variance Banner */}
        <div className="rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] p-3.5">
          <div className="flex items-center justify-between gap-2">
            <span className="text-[12px] font-medium text-[#18181B]">
              {CATEGORY_LABELS[finding.category]}
            </span>
            <div className="flex items-center gap-3 font-mono tabular-nums text-[12px]">
              <span className="text-[#57534E]">
                Exp {formatInr(finding.expectedAmount, 2)}
              </span>
              <span className="text-[#E7E5E4]">|</span>
              <span className="text-[#18181B] font-medium">
                Billed {formatInr(finding.chargedOrActualAmount, 2)}
              </span>
            </div>
          </div>
          <p className="mt-2 pt-2 border-t border-[#E7E5E4] text-[12px] text-[#57534E] leading-relaxed">
            {finding.evidence}
          </p>
        </div>

        {/* Side-by-Side 3-Way Match Legs */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {/* Leg 1: Contract Rate Card */}
          <div className="rounded-[8px] border border-[#E7E5E4] bg-white p-3.5">
            <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-[#E7E5E4]">
              <h3 className="text-[12px] font-medium text-[#18181B]">
                1. Contract Rate Card
              </h3>
              <span className="font-mono text-[10px] text-[#78716C]">
                {finding.sku}
              </span>
            </div>
            {rateCard ? (
              <dl className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Commission slab</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {rateCard.contractedCommissionPct.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Shipping fee</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(rateCard.expectedShippingFee, 2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Dead / Vol wt</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {rateCard.deadWeightGrams}g / {rateCard.volumetricWeightGrams}g
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Expected TCS</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {rateCard.expectedTcsPct.toFixed(2)}%
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">RTO credit</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(rateCard.rtoExpectedCredit, 2)}
                  </dd>
                </div>
              </dl>
            ) : (
              <p className="text-[11px] text-[#78716C]">
                Standard SKU rate-card baseline applied.
              </p>
            )}
          </div>

          {/* Leg 2: Marketplace Settlement */}
          <div className="rounded-[8px] border border-[#E7E5E4] bg-white p-3.5">
            <div className="flex items-center justify-between mb-2.5 pb-1.5 border-b border-[#E7E5E4]">
              <h3 className="text-[12px] font-medium text-[#18181B]">
                2. Marketplace Settlement
              </h3>
              <span className="font-mono tabular-nums text-[10px] text-[#78716C]">
                {settlement ? settlement.settlementDate : finding.orderDate}
              </span>
            </div>
            {settlement ? (
              <dl className="space-y-1.5 text-[11px]">
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Gross amount</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(settlement.grossAmount, 2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Commission billed</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(settlement.commissionCharged, 2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Shipping / Wt</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(settlement.shippingCharged, 2)} ·{' '}
                    {settlement.billedWeightGrams}g
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">TCS / RTO recvd</dt>
                  <dd className="font-mono tabular-nums text-[#18181B]">
                    {formatInr(settlement.tcsDeducted, 2)} /{' '}
                    {formatInr(settlement.rtoCreditReceived, 2)}
                  </dd>
                </div>
                <div className="flex justify-between">
                  <dt className="text-[#78716C]">Net payout</dt>
                  <dd className="font-mono tabular-nums font-medium text-[#3730A3]">
                    {formatInr(settlement.netPayout, 2)}
                  </dd>
                </div>
              </dl>
            ) : grn ? (
              <p className="text-[11px] text-[#57534E] leading-relaxed">
                PO billed against GRN accepted qty ({grn.grnAcceptedQty} of{' '}
                {grn.dispatchedQty} units @{' '}
                {formatInr(grn.unitLandingCost, 2)}/unit).
              </p>
            ) : (
              <p className="text-[11px] text-[#78716C]">
                No matching settlement row found.
              </p>
            )}
          </div>
        </div>

        {/* Leg 3: WMS / GRN Evidence */}
        <div className="rounded-[8px] border border-[#E7E5E4] bg-white p-3.5">
          <div className="flex items-center justify-between mb-2 pb-1.5 border-b border-[#E7E5E4]">
            <h3 className="text-[12px] font-medium text-[#18181B]">
              3. WMS / Dark-Store GRN Evidence
            </h3>
            <span className="font-mono tabular-nums text-[10px] text-[#78716C]">
              {grn ? grn.grnDate : finding.orderDate}
            </span>
          </div>
          {grn ? (
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <dt className="text-[#78716C]">Dark store</dt>
                <dd className="font-mono text-[#18181B] mt-0.5 truncate">
                  {grn.darkStore}
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">Dispatched</dt>
                <dd className="font-mono tabular-nums text-[#18181B] mt-0.5">
                  {grn.dispatchedQty} units
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">GRN accepted</dt>
                <dd className="font-mono tabular-nums text-[#18181B] mt-0.5">
                  {grn.grnAcceptedQty} units
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">Shortage</dt>
                <dd className="font-mono tabular-nums font-medium text-[#BE123C] mt-0.5">
                  {grn.dispatchedQty - grn.grnAcceptedQty} units
                </dd>
              </div>
            </dl>
          ) : settlement ? (
            <dl className="grid grid-cols-2 sm:grid-cols-4 gap-2 text-[11px]">
              <div>
                <dt className="text-[#78716C]">Order status</dt>
                <dd className="font-mono text-[#18181B] mt-0.5">
                  {settlement.orderStatus}
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">Dispatched</dt>
                <dd className="font-mono tabular-nums text-[#18181B] mt-0.5">
                  {settlement.quantity} unit(s)
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">Order date</dt>
                <dd className="font-mono tabular-nums text-[#18181B] mt-0.5">
                  {settlement.orderDate}
                </dd>
              </div>
              <div>
                <dt className="text-[#78716C]">Claim expiry</dt>
                <dd className="font-mono tabular-nums text-[#18181B] mt-0.5">
                  {settlement.claimWindowDaysLeft} days left
                </dd>
              </div>
            </dl>
          ) : null}
        </div>
      </div>

      {/* Footer Action */}
      <div className="px-5 py-3.5 border-t border-[#E7E5E4] bg-[#FAF8F5] flex items-center justify-between gap-3">
        <span className="text-[12px] text-[#57534E]">
          Escalate via {finding.channel} dispute pack
        </span>
        <button
          type="button"
          onClick={() => onOpenClaimPack(finding.channel)}
          className="h-8 px-3.5 rounded-[8px] bg-[#3730A3] hover:bg-[#4338CA] text-[12px] font-medium text-white flex items-center gap-1.5 transition-colors duration-150 ease-ledger"
        >
          <FileText className="w-3.5 h-3.5 text-white" strokeWidth={1.5} />
          <span>Open {finding.channel} Claim Pack</span>
          <ArrowRight className="w-3.5 h-3.5 text-white" strokeWidth={1.5} />
        </button>
      </div>
    </aside>
  );
}
