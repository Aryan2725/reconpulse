import { useState, useEffect } from 'react';
import { Check, Copy, Download, X } from 'lucide-react';
import {
  generateDisputeCsv,
  generateDisputeEmail,
} from '../engine/reconcile';
import type { DisputeClaimPack, MarketplaceChannel } from '../types/recon';
import { formatInr } from '../utils/format';

interface ClaimPackContentProps {
  claimPacks: DisputeClaimPack[];
  initialChannel?: MarketplaceChannel | null;
}

export function ClaimPackContent({
  claimPacks,
  initialChannel,
}: ClaimPackContentProps) {
  const [selectedChannel, setSelectedChannel] =
    useState<MarketplaceChannel | null>(
      initialChannel ?? claimPacks[0]?.channel ?? null
    );
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    if (
      initialChannel &&
      claimPacks.some((cp) => cp.channel === initialChannel)
    ) {
      setSelectedChannel(initialChannel);
    } else if (
      claimPacks.length > 0 &&
      !claimPacks.some((cp) => cp.channel === selectedChannel)
    ) {
      setSelectedChannel(claimPacks[0].channel);
    }
  }, [claimPacks, initialChannel, selectedChannel]);

  if (claimPacks.length === 0) {
    return (
      <div className="bg-white border border-[#E7E5E4] rounded-[12px] p-10 text-center text-[13px] text-[#78716C]">
        No dispute claim packs available for the active dataset.
      </div>
    );
  }

  const activePack =
    claimPacks.find((cp) => cp.channel === selectedChannel) ?? claimPacks[0];

  const emailText = generateDisputeEmail(activePack.channel, activePack.findings);
  const csvText = generateDisputeCsv(activePack.findings);

  const handleCopyEmail = async () => {
    try {
      await navigator.clipboard.writeText(emailText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      const textarea = document.createElement('textarea');
      textarea.value = emailText;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand('copy');
      document.body.removeChild(textarea);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownloadCsv = () => {
    const blob = new Blob([csvText], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `reconpulse-${activePack.channel.toLowerCase()}-dispute-pack.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-4">
      {/* Channel Selector Tabs */}
      <div className="flex flex-wrap items-center gap-2">
        {claimPacks.map((pack) => {
          const isSelected = pack.channel === activePack.channel;
          return (
            <button
              key={pack.channel}
              type="button"
              onClick={() => {
                setSelectedChannel(pack.channel);
                setCopied(false);
              }}
              className={`px-3.5 py-2 rounded-[8px] border text-left transition-colors duration-150 ease-ledger ${
                isSelected
                  ? 'bg-[#EEF2FF] border-[#3730A3] text-[#3730A3]'
                  : 'bg-white border-[#E7E5E4] text-[#57534E] hover:bg-[#FAF8F5]'
              }`}
            >
              <div className="text-[13px] font-medium">{pack.channel}</div>
              <div className="text-[11px] font-mono tabular-nums mt-0.5 text-[#78716C]">
                {pack.findingCount} cases · {formatInr(pack.totalClaimAmount, 2)}
              </div>
            </button>
          );
        })}
      </div>

      {/* Summary & Action Bar */}
      <div className="bg-white border border-[#E7E5E4] rounded-[12px] p-5 flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-6">
          <div>
            <div className="text-[12px] text-[#78716C]">Total claim value</div>
            <div className="font-mono tabular-nums text-[20px] font-medium text-[#3730A3]">
              {formatInr(activePack.totalClaimAmount, 2)}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#78716C]">Disputed items</div>
            <div className="font-mono tabular-nums text-[20px] font-medium text-[#18181B]">
              {activePack.findingCount}
            </div>
          </div>
          <div>
            <div className="text-[12px] text-[#78716C]">Earliest expiry</div>
            <div
              className={`font-mono tabular-nums text-[20px] font-medium ${
                activePack.earliestExpiryDays <= 5
                  ? 'text-[#BE123C]'
                  : 'text-[#15803D]'
              }`}
            >
              {activePack.earliestExpiryDays}d left
            </div>
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={handleCopyEmail}
            className="h-9 px-3.5 rounded-[8px] bg-[#FAF8F5] hover:bg-[#F5F2EC] border border-[#E7E5E4] text-[13px] font-medium text-[#18181B] flex items-center gap-1.5 transition-colors duration-150 ease-ledger"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4 text-[#15803D]" strokeWidth={1.5} />
                <span>Copied Email</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4 text-[#57534E]" strokeWidth={1.5} />
                <span>Copy Email</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleDownloadCsv}
            className="h-9 px-3.5 rounded-[8px] bg-[#3730A3] hover:bg-[#4338CA] text-[13px] font-medium text-white flex items-center gap-1.5 transition-colors duration-150 ease-ledger"
          >
            <Download className="w-4 h-4 text-white" strokeWidth={1.5} />
            <span>Download CSV</span>
          </button>
        </div>
      </div>

      {/* Email Preview */}
      <div className="bg-white border border-[#E7E5E4] rounded-[12px] overflow-hidden">
        <div className="px-5 py-3 border-b border-[#E7E5E4] bg-[#FAF8F5] flex items-center justify-between">
          <span className="text-[13px] font-medium text-[#18181B]">
            KAM / Seller Support Escalation Email
          </span>
          <span className="text-[12px] text-[#78716C]">
            Ready to paste into mail client
          </span>
        </div>
        <pre className="p-5 text-[12px] leading-relaxed font-mono text-[#18181B] whitespace-pre-wrap overflow-x-auto bg-white">
          {emailText}
        </pre>
      </div>
    </div>
  );
}

interface ClaimPackModalProps {
  isOpen: boolean;
  onClose: () => void;
  claimPacks: DisputeClaimPack[];
  initialChannel?: MarketplaceChannel | null;
}

export function ClaimPackModal({
  isOpen,
  onClose,
  claimPacks,
  initialChannel,
}: ClaimPackModalProps) {
  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/30"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Export dispute claim pack"
    >
      <div
        className="w-full max-w-3xl max-h-[88vh] bg-[#FAF8F5] border border-[#E7E5E4] rounded-[14px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="px-6 py-4 bg-white border-b border-[#E7E5E4] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#18181B]">
              Export Dispute Claim Pack
            </h2>
            <p className="text-[12px] text-[#78716C]">
              Download marketplace-ready dispute CSV and copy KAM escalation email
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close claim pack modal"
            className="p-1.5 rounded-[8px] text-[#78716C] hover:text-[#18181B] hover:bg-[#F5F2EC]"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        <div className="p-6 overflow-y-auto">
          <ClaimPackContent
            claimPacks={claimPacks}
            initialChannel={initialChannel}
          />
        </div>
      </div>
    </div>
  );
}
