import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import type {
  AuditSummary,
  ChannelBreakdown,
  MarketplaceChannel,
} from '../types/recon';
import { formatInr, formatInrCompact, formatPct } from '../utils/format';

interface MarginBridgeCardProps {
  channelBreakdown: ChannelBreakdown[];
  channels: MarketplaceChannel[];
  selectedChannel: MarketplaceChannel | 'all';
  onSelectChannel: (channel: MarketplaceChannel | 'all') => void;
  summary: AuditSummary;
}

interface BridgeDatum {
  channel: string;
  'Net Payout': number;
  'Verified Leakage': number;
  'Contracted Fees': number;
  grossSales: number;
  leakagePct: number;
}

interface BridgeTooltipProps {
  active?: boolean;
  payload?: Array<{
    payload: BridgeDatum;
  }>;
  label?: string;
}

function BridgeTooltip({ active, payload, label }: BridgeTooltipProps) {
  if (!active || !payload || payload.length === 0) return null;
  const row = payload[0].payload;

  return (
    <div className="bg-white border border-[#E7E5E4] rounded-[8px] px-3.5 py-2.5 shadow-sm min-w-[220px]">
      <div className="flex items-center justify-between gap-4 pb-1.5 mb-1.5 border-b border-[#E7E5E4]">
        <span className="text-[12px] font-medium text-[#18181B]">{label}</span>
        <span className="font-mono tabular-nums text-[11px] text-[#BE123C] font-medium">
          {formatPct(row.leakagePct)} leakage
        </span>
      </div>
      <div className="space-y-1 text-[12px]">
        <div className="flex items-center justify-between gap-4">
          <span className="text-[#57534E]">Gross Order Value</span>
          <span className="font-mono tabular-nums font-medium text-[#18181B]">
            {formatInr(row.grossSales, 2)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#57534E]">
            <span className="w-2 h-2 rounded-[2px] bg-[#3730A3]" />
            Net Payout
          </span>
          <span className="font-mono tabular-nums text-[#3730A3] font-medium">
            {formatInr(row['Net Payout'], 2)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#57534E]">
            <span className="w-2 h-2 rounded-[2px] bg-[#D6D3D1]" />
            Contracted Fees
          </span>
          <span className="font-mono tabular-nums text-[#57534E]">
            {formatInr(row['Contracted Fees'], 2)}
          </span>
        </div>
        <div className="flex items-center justify-between gap-4">
          <span className="flex items-center gap-1.5 text-[#57534E]">
            <span className="w-2 h-2 rounded-[2px] bg-[#BE123C]" />
            Verified Leakage
          </span>
          <span className="font-mono tabular-nums text-[#BE123C] font-medium">
            {formatInr(row['Verified Leakage'], 2)}
          </span>
        </div>
      </div>
    </div>
  );
}

export function MarginBridgeCard({
  channelBreakdown,
  channels,
  selectedChannel,
  onSelectChannel,
  summary,
}: MarginBridgeCardProps) {
  const visibleChannels =
    selectedChannel === 'all'
      ? channelBreakdown
      : channelBreakdown.filter((cb) => cb.channel === selectedChannel);

  const chartData: BridgeDatum[] = visibleChannels.map((cb) => {
    const net = Math.max(0, Math.round(cb.netPayout * 100) / 100);
    const leakage = Math.max(0, Math.round(cb.leakageAmount * 100) / 100);
    const fees = Math.max(
      0,
      Math.round((cb.grossSales - net - leakage) * 100) / 100
    );
    return {
      channel: cb.channel,
      'Net Payout': net,
      'Verified Leakage': leakage,
      'Contracted Fees': fees,
      grossSales: cb.grossSales,
      leakagePct: cb.leakagePct,
    };
  });

  return (
    <section
      aria-label="Settlement Margin Bridge"
      className="bg-white border border-[#E7E5E4] rounded-[12px] p-5 flex flex-col justify-between gap-4"
    >
      {/* Header + Channel Pills */}
      <div className="flex flex-col gap-3">
        <div className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <h2 className="text-[15px] font-medium text-[#18181B]">
              Settlement Margin Bridge
            </h2>
            <p className="text-[12px] text-[#57534E] mt-0.5">
              Gross order value bridged to net payout and verified recoverable leakage
            </p>
          </div>

          <div className="flex items-center gap-3 text-[11px] text-[#57534E]">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#3730A3]" />
              Net Payout
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#D6D3D1]" />
              Fees
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-2.5 h-2.5 rounded-[2px] bg-[#BE123C]" />
              Leakage
            </span>
          </div>
        </div>

        {/* Clickable Channel Filter Pills */}
        <div className="flex flex-wrap items-center gap-1.5" role="group" aria-label="Filter by channel">
          <button
            type="button"
            onClick={() => onSelectChannel('all')}
            className={`h-7 px-2.5 rounded-[6px] text-[12px] border transition-colors duration-150 ease-ledger ${
              selectedChannel === 'all'
                ? 'bg-[#EEF2FF] border-[#3730A3] text-[#3730A3] font-medium'
                : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F2EC]'
            }`}
          >
            All Channels
          </button>
          {channels.map((ch) => {
            const isSelected = selectedChannel === ch;
            return (
              <button
                key={ch}
                type="button"
                onClick={() => onSelectChannel(isSelected ? 'all' : ch)}
                className={`h-7 px-2.5 rounded-[6px] text-[12px] border transition-colors duration-150 ease-ledger ${
                  isSelected
                    ? 'bg-[#EEF2FF] border-[#3730A3] text-[#3730A3] font-medium'
                    : 'bg-[#FAF8F5] border-[#E7E5E4] text-[#57534E] hover:text-[#18181B] hover:bg-[#F5F2EC]'
                }`}
              >
                {ch}
              </button>
            );
          })}
        </div>
      </div>

      {/* Horizontal Stacked Bridge Chart */}
      <div className="h-[210px] w-full">
        <ResponsiveContainer width="100%" height="100%">
          <BarChart
            data={chartData}
            layout="vertical"
            margin={{ top: 4, right: 16, left: 4, bottom: 0 }}
            barSize={22}
          >
            <CartesianGrid
              horizontal={false}
              stroke="#E7E5E4"
              strokeDasharray="3 3"
            />
            <XAxis
              type="number"
              axisLine={{ stroke: '#E7E5E4' }}
              tickLine={false}
              tick={{ fill: '#78716C', fontSize: 11 }}
              tickFormatter={(v: number) => formatInrCompact(v)}
            />
            <YAxis
              type="category"
              dataKey="channel"
              axisLine={false}
              tickLine={false}
              tick={{ fill: '#18181B', fontSize: 12, fontWeight: 500 }}
              width={78}
            />
            <Tooltip
              cursor={{ fill: '#F5F2EC', opacity: 0.7 }}
              content={<BridgeTooltip />}
            />
            <Bar
              dataKey="Net Payout"
              stackId="bridge"
              fill="#3730A3"
              radius={[3, 0, 0, 3]}
            />
            <Bar
              dataKey="Contracted Fees"
              stackId="bridge"
              fill="#D6D3D1"
            />
            <Bar
              dataKey="Verified Leakage"
              stackId="bridge"
              fill="#BE123C"
              radius={[0, 3, 3, 0]}
            />
          </BarChart>
        </ResponsiveContainer>
      </div>

      {/* Inline <5d Claim Expiry Alert Strip */}
      {summary.expiringSoonCount > 0 ? (
        <div className="rounded-[8px] bg-[#FFF1F2] border border-[#FECDD3] px-3.5 py-2 flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2 text-[12px] text-[#BE123C]">
            <AlertTriangle className="w-4 h-4 shrink-0" strokeWidth={1.5} />
            <span className="font-medium">&lt;5d Claim Expiry:</span>
            <span className="font-mono tabular-nums">
              {summary.expiringSoonCount}{' '}
              {summary.expiringSoonCount === 1 ? 'claim' : 'claims'} expiring
              within 5 days
            </span>
          </div>
          <div className="font-mono tabular-nums text-[12px] font-medium text-[#BE123C]">
            {formatInr(summary.expiringSoonAmount, 2)} at risk
          </div>
        </div>
      ) : (
        <div className="rounded-[8px] bg-[#F0FDF4] border border-[#BBF7D0] px-3.5 py-2 flex items-center gap-2 text-[12px] text-[#15803D]">
          <CheckCircle2 className="w-4 h-4 shrink-0" strokeWidth={1.5} />
          <span>No claims expiring within 5 days in active cycle.</span>
        </div>
      )}
    </section>
  );
}
