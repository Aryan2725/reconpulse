import { Download, Upload } from 'lucide-react';
import type { ReconDataset } from '../types/recon';

export type WorkbenchTab = 'workbench' | 'claims';

interface TopNavProps {
  datasets: ReconDataset[];
  activeDatasetId: string;
  onSelectDataset: (id: string) => void;
  activeTab: WorkbenchTab;
  onSelectTab: (tab: WorkbenchTab) => void;
  onOpenCsvModal: () => void;
  onExportClaimPack: () => void;
  findingsCount: number;
  claimPacksCount: number;
}

export function TopNav({
  datasets,
  activeDatasetId,
  onSelectDataset,
  activeTab,
  onSelectTab,
  onOpenCsvModal,
  onExportClaimPack,
  findingsCount,
  claimPacksCount,
}: TopNavProps) {
  return (
    <header className="h-14 w-full bg-white border-b border-[#E7E5E4] sticky top-0 z-30">
      <div className="max-w-[1380px] mx-auto px-4 sm:px-6 h-full flex items-center justify-between gap-3">
        {/* Left: Brand Mark + ReconPulse */}
        <div className="flex items-center gap-2.5 shrink-0">
          <div
            className="w-7 h-7 rounded-[7px] bg-[#3730A3] flex items-center justify-center shrink-0"
            aria-hidden="true"
          >
            <svg
              width="15"
              height="15"
              viewBox="0 0 16 16"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
            >
              <rect x="2" y="3" width="12" height="2" rx="1" fill="#FFFFFF" />
              <rect x="2" y="7" width="8" height="2" rx="1" fill="#FFFFFF" />
              <rect x="2" y="11" width="10" height="2" rx="1" fill="#C7D2FE" />
            </svg>
          </div>
          <span className="text-[15px] font-semibold tracking-[-0.01em] text-[#18181B]">
            ReconPulse
          </span>
        </div>

        {/* Center: Segmented Pill Switcher */}
        <nav
          aria-label="Primary views"
          className="inline-flex items-center p-0.5 rounded-[8px] bg-[#F5F2EC] border border-[#E7E5E4]"
        >
          <button
            type="button"
            onClick={() => onSelectTab('workbench')}
            className={`h-8 px-3 rounded-[6px] text-[13px] transition-colors duration-150 ease-ledger flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'workbench'
                ? 'bg-white text-[#18181B] font-medium shadow-sm'
                : 'text-[#57534E] hover:text-[#18181B]'
            }`}
          >
            <span>Audit Workbench</span>
            <span
              className={`font-mono tabular-nums text-[11px] px-1.5 py-0.2 rounded-[4px] ${
                activeTab === 'workbench'
                  ? 'bg-[#EEF2FF] text-[#3730A3]'
                  : 'bg-[#E7E5E4]/60 text-[#57534E]'
              }`}
            >
              {findingsCount}
            </span>
          </button>

          <button
            type="button"
            onClick={() => onSelectTab('claims')}
            className={`h-8 px-3 rounded-[6px] text-[13px] transition-colors duration-150 ease-ledger flex items-center gap-2 whitespace-nowrap ${
              activeTab === 'claims'
                ? 'bg-white text-[#18181B] font-medium shadow-sm'
                : 'text-[#57534E] hover:text-[#18181B]'
            }`}
          >
            <span>Dispute Claim Packs</span>
            <span
              className={`font-mono tabular-nums text-[11px] px-1.5 py-0.2 rounded-[4px] ${
                activeTab === 'claims'
                  ? 'bg-[#EEF2FF] text-[#3730A3]'
                  : 'bg-[#E7E5E4]/60 text-[#57534E]'
              }`}
            >
              {claimPacksCount}
            </span>
          </button>
        </nav>

        {/* Right: Dataset Selector + Upload CSV + Export Claim Pack */}
        <div className="flex items-center gap-2 shrink-0">
          <select
            value={activeDatasetId}
            onChange={(e) => onSelectDataset(e.target.value)}
            aria-label="Select payout dataset"
            className="h-8 pl-2.5 pr-7 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] text-[12px] font-medium text-[#18181B] focus:outline-none focus:border-[#3730A3] focus:bg-white transition-colors duration-150 ease-ledger"
          >
            {datasets.map((ds) => (
              <option key={ds.id} value={ds.id}>
                {ds.name}
              </option>
            ))}
          </select>

          <button
            type="button"
            onClick={onOpenCsvModal}
            className="h-8 px-3 rounded-[8px] bg-[#FAF8F5] hover:bg-[#F5F2EC] border border-[#E7E5E4] text-[12px] font-medium text-[#18181B] flex items-center gap-1.5 transition-colors duration-150 ease-ledger whitespace-nowrap"
          >
            <Upload className="w-3.5 h-3.5 text-[#57534E]" strokeWidth={1.5} />
            <span className="hidden md:inline">Upload CSV</span>
          </button>

          <button
            type="button"
            onClick={onExportClaimPack}
            className="h-8 px-3.5 rounded-[8px] bg-[#3730A3] hover:bg-[#4338CA] text-[12px] font-medium text-white flex items-center gap-1.5 transition-colors duration-150 ease-ledger whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5 text-white" strokeWidth={1.5} />
            <span>Export Claim Pack</span>
          </button>
        </div>
      </div>
    </header>
  );
}
