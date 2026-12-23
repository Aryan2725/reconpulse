import { ArrowRight } from 'lucide-react';
import type { AuditSummary, DiscrepancyCategory } from '../types/recon';
import {
  CATEGORY_LABELS,
  CATEGORY_ORDER,
  formatInr,
  formatPct,
} from '../utils/format';

interface RecoveryStatementCardProps {
  period: string;
  summary: AuditSummary;
  selectedCategory: DiscrepancyCategory | 'all';
  onSelectCategory: (category: DiscrepancyCategory | 'all') => void;
  onOpenClaimPack: () => void;
}

export function RecoveryStatementCard({
  period,
  summary,
  selectedCategory,
  onSelectCategory,
  onOpenClaimPack,
}: RecoveryStatementCardProps) {
  const deductions = Math.max(
    0,
    summary.totalGrossSales - summary.totalNetPayout
  );

  return (
    <section
      aria-label="Forensic Recovery Statement"
      className="bg-white border border-[#E7E5E4] rounded-[12px] p-5 flex flex-col justify-between gap-4"
    >
      {/* Header */}
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-[15px] font-medium text-[#18181B]">
            Forensic Recovery Statement
          </h2>
          <p className="text-[12px] text-[#57534E] mt-0.5">
            Itemized payout reconciliation &amp; claimable variance
          </p>
        </div>
        <span className="px-2 py-0.5 rounded-[6px] bg-[#F5F2EC] border border-[#E7E5E4] font-mono tabular-nums text-[11px] text-[#57534E] whitespace-nowrap">
          {period}
        </span>
      </div>

      {/* Receipt Ledger Lines */}
      <div className="rounded-[8px] bg-[#FAF8F5] border border-[#E7E5E4] p-3.5 font-mono tabular-nums text-[12px] space-y-1.5">
        <div className="flex items-center justify-between text-[#18181B]">
          <span>Gross Order Value ({summary.totalOrders} orders)</span>
          <span className="font-medium">
            {formatInr(summary.totalGrossSales, 2)}
          </span>
        </div>
        <div className="flex items-center justify-between text-[#57534E]">
          <span>(-) Marketplace Deductions</span>
          <span>{formatInr(deductions, 2)}</span>
        </div>
        <div className="flex items-center justify-between text-[#18181B]">
          <span>(=) Net Payout Received</span>
          <span className="font-medium">
            {formatInr(summary.totalNetPayout, 2)}
          </span>
        </div>

        <div className="border-t border-dashed border-[#E7E5E4] my-2" />

        <div className="flex items-center justify-between pt-0.5">
          <span className="text-[#BE123C] font-medium">
            Verified Recoverable ({formatPct(summary.leakageRatePct)})
          </span>
          <span className="text-[14px] font-medium text-[#BE123C]">
            {formatInr(summary.totalRecoverable, 2)}
          </span>
        </div>
      </div>

      {/* Clickable Category Breakdown Lines */}
      <div className="space-y-1">
        <div className="flex items-center justify-between text-[11px] text-[#78716C] px-1 pb-1">
          <span>Category breakdown (click to filter queue)</span>
          {selectedCategory !== 'all' && (
            <button
              type="button"
              onClick={() => onSelectCategory('all')}
              className="text-[#3730A3] hover:underline font-medium"
            >
              Reset
            </button>
          )}
        </div>
        {CATEGORY_ORDER.map((cat) => {
          const item = summary.byCategory[cat];
          const count = item?.count ?? 0;
          const amount = item?.amount ?? 0;
          const isSelected = selectedCategory === cat;

          return (
            <button
              key={cat}
              type="button"
              onClick={() => onSelectCategory(isSelected ? 'all' : cat)}
              disabled={count === 0}
              className={`w-full px-2.5 py-1.5 rounded-[6px] flex items-center justify-between gap-2 text-left transition-colors duration-150 ease-ledger ${
                count === 0
                  ? 'opacity-45 cursor-not-allowed'
                  : isSelected
                    ? 'bg-[#EEF2FF] shadow-[inset_2px_0_0_0_#3730A3] text-[#3730A3]'
                    : 'hover:bg-[#F5F2EC] text-[#18181B]'
              }`}
            >
              <span className="text-[12px] truncate">
                {CATEGORY_LABELS[cat]}
              </span>
              <span className="flex items-center gap-2.5 font-mono tabular-nums text-[12px] shrink-0">
                <span className="text-[11px] text-[#78716C]">{count}x</span>
                <span
                  className={
                    count > 0
                      ? isSelected
                        ? 'font-medium text-[#3730A3]'
                        : 'font-medium text-[#18181B]'
                      : 'text-[#78716C]'
                  }
                >
                  {formatInr(amount, 2)}
                </span>
              </span>
            </button>
          );
        })}
      </div>

      {/* Footer CTA */}
      <button
        type="button"
        onClick={onOpenClaimPack}
        className="w-full h-9 px-4 rounded-[8px] bg-[#3730A3] hover:bg-[#4338CA] text-white text-[13px] font-medium flex items-center justify-center gap-2 transition-colors duration-150 ease-ledger"
      >
        <span>Open Claim Pack</span>
        <ArrowRight className="w-4 h-4" strokeWidth={1.5} />
      </button>
    </section>
  );
}
