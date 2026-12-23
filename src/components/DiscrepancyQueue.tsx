import { Search, X } from 'lucide-react';
import type {
  AuditFinding,
  DiscrepancyCategory,
  MarketplaceChannel,
} from '../types/recon';
import { CATEGORY_LABELS, CATEGORY_ORDER, formatInr } from '../utils/format';

interface DiscrepancyQueueProps {
  findings: AuditFinding[];
  selectedChannel: MarketplaceChannel | 'all';
  onSelectChannel: (channel: MarketplaceChannel | 'all') => void;
  selectedCategory: DiscrepancyCategory | 'all';
  onSelectCategory: (category: DiscrepancyCategory | 'all') => void;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  selectedFindingId: string | null;
  onSelectFinding: (finding: AuditFinding) => void;
}

function ExpiryBadge({ daysLeft }: { daysLeft: number }) {
  if (daysLeft <= 5) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#FFF1F2] border border-[#FECDD3] text-[#BE123C] font-mono tabular-nums text-[11px] font-medium">
        {daysLeft}d
      </span>
    );
  }
  if (daysLeft <= 12) {
    return (
      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#F5F2EC] border border-[#E7E5E4] text-[#57534E] font-mono tabular-nums text-[11px] font-medium">
        {daysLeft}d
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-[5px] bg-[#F0FDF4] border border-[#BBF7D0] text-[#15803D] font-mono tabular-nums text-[11px] font-medium">
      {daysLeft}d
    </span>
  );
}

export function DiscrepancyQueue({
  findings,
  selectedChannel,
  onSelectChannel,
  selectedCategory,
  onSelectCategory,
  searchQuery,
  onSearchChange,
  selectedFindingId,
  onSelectFinding,
}: DiscrepancyQueueProps) {
  const hasFilters =
    selectedChannel !== 'all' ||
    selectedCategory !== 'all' ||
    searchQuery.trim() !== '';

  const totalFilteredRecoverable = findings.reduce(
    (sum, f) => sum + f.recoverableAmount,
    0
  );

  return (
    <section
      aria-label="Discrepancy Queue"
      className="bg-white border border-[#E7E5E4] rounded-[12px] flex flex-col overflow-hidden"
    >
      {/* Queue Header & Filter Controls */}
      <div className="p-4 border-b border-[#E7E5E4] space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <h2 className="text-[15px] font-medium text-[#18181B]">
              Discrepancy Queue
            </h2>
            <span className="px-2 py-0.5 rounded-[6px] bg-[#F5F2EC] border border-[#E7E5E4] text-[#57534E] font-mono tabular-nums text-[11px]">
              {findings.length} {findings.length === 1 ? 'case' : 'cases'}
            </span>
          </div>
          <div className="font-mono tabular-nums text-[12px] text-[#BE123C] font-medium">
            {formatInr(totalFilteredRecoverable, 2)} queued
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative flex-1 min-w-[180px]">
            <Search
              className="w-3.5 h-3.5 text-[#78716C] absolute left-2.5 top-1/2 -translate-y-1/2 pointer-events-none"
              strokeWidth={1.5}
            />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search Order / PO ID or SKU..."
              aria-label="Search order ID or SKU"
              className="w-full h-8 pl-8 pr-3 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] text-[12px] text-[#18181B] placeholder:text-[#78716C] focus:outline-none focus:border-[#3730A3] focus:bg-white transition-colors duration-150 ease-ledger"
            />
          </div>

          <select
            value={selectedCategory}
            onChange={(e) =>
              onSelectCategory(e.target.value as DiscrepancyCategory | 'all')
            }
            aria-label="Filter by discrepancy category"
            className="h-8 px-2.5 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] text-[12px] text-[#18181B] focus:outline-none focus:border-[#3730A3] focus:bg-white"
          >
            <option value="all">All categories</option>
            {CATEGORY_ORDER.map((cat) => (
              <option key={cat} value={cat}>
                {CATEGORY_LABELS[cat]}
              </option>
            ))}
          </select>

          {hasFilters && (
            <button
              type="button"
              onClick={() => {
                onSelectChannel('all');
                onSelectCategory('all');
                onSearchChange('');
              }}
              className="h-8 px-2.5 rounded-[8px] bg-[#F5F2EC] hover:bg-[#E7E5E4]/70 border border-[#E7E5E4] text-[12px] text-[#57534E] flex items-center gap-1 transition-colors duration-150 ease-ledger"
            >
              <X className="w-3.5 h-3.5" strokeWidth={1.5} />
              Clear
            </button>
          )}
        </div>
      </div>

      {/* Compact Scrollable Queue Rows */}
      <div className="overflow-x-auto max-h-[460px] overflow-y-auto">
        <table className="w-full border-collapse text-left">
          <thead className="sticky top-0 z-10 bg-[#FAF8F5] border-b border-[#E7E5E4]">
            <tr>
              <th className="py-2 pl-4 pr-2 text-[11px] font-medium text-[#78716C] whitespace-nowrap">
                Order / PO ID
              </th>
              <th className="py-2 px-2 text-[11px] font-medium text-[#78716C] whitespace-nowrap">
                Channel
              </th>
              <th className="py-2 px-2 text-[11px] font-medium text-[#78716C] whitespace-nowrap">
                Category
              </th>
              <th className="py-2 px-2 text-[11px] font-medium text-[#78716C] text-right whitespace-nowrap">
                Recoverable
              </th>
              <th className="py-2 pl-2 pr-4 text-[11px] font-medium text-[#78716C] text-right whitespace-nowrap">
                Expiry
              </th>
            </tr>
          </thead>
          <tbody>
            {findings.length === 0 ? (
              <tr>
                <td
                  colSpan={5}
                  className="py-12 px-4 text-center text-[13px] text-[#78716C]"
                >
                  No discrepancy cases match the active filters.
                </td>
              </tr>
            ) : (
              findings.map((finding) => {
                const isSelected = finding.id === selectedFindingId;
                return (
                  <tr
                    key={finding.id}
                    onClick={() => onSelectFinding(finding)}
                    className={`border-b border-[#E7E5E4] last:border-b-0 cursor-pointer transition-colors duration-150 ease-ledger ${
                      isSelected
                        ? 'bg-[#EEF2FF]/70 shadow-[inset_2px_0_0_0_#3730A3]'
                        : 'hover:bg-[#FAF8F5]'
                    }`}
                  >
                    <td className="py-2.5 pl-4 pr-2 whitespace-nowrap">
                      <div className="font-mono tabular-nums text-[12px] font-medium text-[#18181B]">
                        {finding.orderId}
                      </div>
                      <div className="font-mono tabular-nums text-[11px] text-[#78716C] truncate max-w-[165px]">
                        {finding.sku}
                      </div>
                    </td>
                    <td className="py-2.5 px-2 whitespace-nowrap">
                      <span className="inline-block px-2 py-0.5 rounded-[5px] bg-[#F5F2EC] border border-[#E7E5E4] text-[11px] font-medium text-[#57534E]">
                        {finding.channel}
                      </span>
                    </td>
                    <td className="py-2.5 px-2 text-[12px] text-[#18181B] max-w-[175px] truncate">
                      {CATEGORY_LABELS[finding.category]}
                    </td>
                    <td className="py-2.5 px-2 font-mono tabular-nums text-[12px] font-medium text-[#BE123C] text-right whitespace-nowrap">
                      {formatInr(finding.recoverableAmount, 2)}
                    </td>
                    <td className="py-2.5 pl-2 pr-4 text-right whitespace-nowrap">
                      <ExpiryBadge daysLeft={finding.claimWindowDaysLeft} />
                    </td>
                  </tr>
                );
              })
            )}
          </tbody>
        </table>
      </div>
    </section>
  );
}
