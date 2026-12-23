import { useState } from 'react';
import { Upload, X, FileSpreadsheet } from 'lucide-react';
import { parseCsv } from '../engine/reconcile';
import { BEAST_NUTRITION_OCT, CLEAN_GLOW_NOV } from '../data/samples';
import type {
  MarketplaceChannel,
  OrderStatus,
  RateCardSku,
  ReconDataset,
  SettlementRow,
} from '../types/recon';

interface CsvUploadModalProps {
  isOpen: boolean;
  onClose: () => void;
  onLoadDataset: (dataset: ReconDataset) => void;
}

const SAMPLE_CSV = `orderId,channel,sku,orderDate,settlementDate,quantity,grossAmount,taxableValue,orderStatus,commissionCharged,shippingCharged,billedWeightGrams,tcsDeducted,rtoCreditReceived,netPayout,claimWindowDaysLeft
AMZ-901-1122334-01,Amazon,BN-WHEY-1KG,2026-11-02,2026-11-10,1,2999,2541.53,delivered,539.82,94,1240,25.42,0,2339.76,4
AMZ-901-1122334-02,Amazon,BN-CREAT-250,2026-11-04,2026-11-12,1,999,846.61,delivered,124.88,82,620,16.93,0,775.19,7
BLK-778812-03,Blinkit,BN-HYDR-500,2026-11-06,2026-11-14,1,799,677.12,rto,0,0,600,0,0,0,3
ZPT-551109-04,Zepto,BN-PRE-300,2026-11-08,2026-11-15,1,1499,1270.34,delivered,269.82,44,430,12.70,0,1172.48,14`;

const VALID_CHANNELS: MarketplaceChannel[] = [
  'Amazon',
  'Flipkart',
  'Blinkit',
  'Zepto',
  'Instamart',
];

const VALID_STATUSES: OrderStatus[] = [
  'delivered',
  'rto',
  'customer_return',
  'po_fulfilled',
];

function toNum(val: string | undefined, fallback = 0): number {
  if (!val) return fallback;
  const cleaned = val.replace(/[₹,\s]/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : fallback;
}

export function CsvUploadModal({
  isOpen,
  onClose,
  onLoadDataset,
}: CsvUploadModalProps) {
  const [csvText, setCsvText] = useState('');
  const [datasetName, setDatasetName] = useState('Custom CSV Audit');
  const [rateCardSource, setRateCardSource] = useState<
    'all' | 'beast' | 'cleanglow'
  >('all');
  const [error, setError] = useState<string | null>(null);

  if (!isOpen) return null;

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setDatasetName(file.name.replace(/\.csv$/i, ''));
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setCsvText(reader.result);
        setError(null);
      }
    };
    reader.readAsText(file);
  };

  const handleRunAudit = () => {
    setError(null);
    const records = parseCsv(csvText);
    if (records.length === 0) {
      setError(
        'Could not parse any data rows. Ensure the CSV includes a header row and at least one settlement row.'
      );
      return;
    }

    const settlements: SettlementRow[] = [];
    for (const rec of records) {
      const orderId = rec.orderId || rec.order_id || rec['Order ID'];
      const rawChannel = (rec.channel || rec.Channel || '').trim();
      const sku = rec.sku || rec.SKU;
      if (!orderId || !sku) continue;

      const channel =
        VALID_CHANNELS.find(
          (c) => c.toLowerCase() === rawChannel.toLowerCase()
        ) ?? 'Amazon';

      const rawStatus = (rec.orderStatus || rec.order_status || 'delivered')
        .trim()
        .toLowerCase() as OrderStatus;
      const orderStatus: OrderStatus = VALID_STATUSES.includes(rawStatus)
        ? rawStatus
        : 'delivered';

      settlements.push({
        orderId,
        channel,
        sku,
        skuName: rec.skuName || undefined,
        orderDate: rec.orderDate || '2026-11-01',
        settlementDate: rec.settlementDate || '2026-11-10',
        quantity: Math.max(1, toNum(rec.quantity, 1)),
        grossAmount: toNum(rec.grossAmount, 0),
        taxableValue: toNum(rec.taxableValue, 0),
        orderStatus,
        commissionCharged: toNum(rec.commissionCharged, 0),
        shippingCharged: toNum(rec.shippingCharged, 0),
        billedWeightGrams: toNum(rec.billedWeightGrams, 0),
        tcsDeducted: toNum(rec.tcsDeducted, 0),
        rtoCreditReceived: toNum(rec.rtoCreditReceived, 0),
        netPayout: toNum(rec.netPayout, 0),
        claimWindowDaysLeft: toNum(rec.claimWindowDaysLeft, 10),
      });
    }

    if (settlements.length === 0) {
      setError(
        'No valid settlement rows found. Required columns: orderId, channel, sku, grossAmount.'
      );
      return;
    }

    let rateCard: RateCardSku[] = [];
    if (rateCardSource === 'beast') {
      rateCard = BEAST_NUTRITION_OCT.rateCard;
    } else if (rateCardSource === 'cleanglow') {
      rateCard = CLEAN_GLOW_NOV.rateCard;
    } else {
      rateCard = [
        ...BEAST_NUTRITION_OCT.rateCard,
        ...CLEAN_GLOW_NOV.rateCard,
      ];
    }

    const channels = Array.from(
      new Set(settlements.map((s) => s.channel))
    ) as MarketplaceChannel[];

    const customDataset: ReconDataset = {
      id: `custom-csv-${Date.now()}`,
      name: datasetName.trim() || 'Custom CSV Audit',
      brand: datasetName.trim() || 'Custom Settlement Upload',
      period: `${settlements.length} uploaded row(s)`,
      channels,
      settlements,
      rateCard,
      grnLogs: [],
    };

    onLoadDataset(customDataset);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#18181B]/30"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="Upload custom settlement CSV"
    >
      <div
        className="w-full max-w-2xl bg-white border border-[#E7E5E4] rounded-[14px] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#E7E5E4] flex items-center justify-between">
          <div>
            <h2 className="text-[15px] font-medium text-[#18181B]">
              Upload or Paste Settlement CSV
            </h2>
            <p className="text-[12px] text-[#78716C] mt-0.5">
              Parsed with RFC-4180 CSV engine and audited against contracted SKU rate cards
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close CSV upload modal"
            className="p-1.5 rounded-[8px] text-[#78716C] hover:text-[#18181B] hover:bg-[#F5F2EC]"
          >
            <X className="w-4 h-4" strokeWidth={1.5} />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">
                Audit batch label
              </label>
              <input
                type="text"
                value={datasetName}
                onChange={(e) => setDatasetName(e.target.value)}
                className="w-full h-9 px-3 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] text-[13px] text-[#18181B] focus:outline-none focus:border-[#3730A3] focus:bg-white"
              />
            </div>

            <div>
              <label className="block text-[12px] font-medium text-[#57534E] mb-1">
                Contract rate card
              </label>
              <select
                value={rateCardSource}
                onChange={(e) =>
                  setRateCardSource(
                    e.target.value as 'all' | 'beast' | 'cleanglow'
                  )
                }
                className="w-full h-9 px-3 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] text-[13px] text-[#18181B] focus:outline-none focus:border-[#3730A3] focus:bg-white"
              >
                <option value="all">All SKUs (BeastNutrition + CleanGlow)</option>
                <option value="beast">BeastNutrition Rate Card</option>
                <option value="cleanglow">CleanGlow D2C Rate Card</option>
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2">
            <label className="inline-flex items-center gap-2 h-8 px-3 rounded-[8px] bg-[#FAF8F5] hover:bg-[#F5F2EC] border border-[#E7E5E4] text-[12px] font-medium text-[#18181B] cursor-pointer">
              <Upload className="w-3.5 h-3.5 text-[#57534E]" strokeWidth={1.5} />
              <span>Choose .csv file</span>
              <input
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileChange}
                className="hidden"
              />
            </label>

            <button
              type="button"
              onClick={() => {
                setCsvText(SAMPLE_CSV);
                setDatasetName('Sample Live CSV Batch');
                setError(null);
              }}
              className="inline-flex items-center gap-1.5 h-8 px-3 rounded-[8px] text-[12px] font-medium text-[#3730A3] hover:bg-[#EEF2FF] border border-[#3730A3]/25"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" strokeWidth={1.5} />
              Load sample CSV
            </button>
          </div>

          <div>
            <textarea
              value={csvText}
              onChange={(e) => setCsvText(e.target.value)}
              rows={8}
              placeholder="Paste settlement CSV rows here (orderId,channel,sku,orderDate,settlementDate,quantity,grossAmount,taxableValue,orderStatus,commissionCharged,shippingCharged,billedWeightGrams,tcsDeducted,rtoCreditReceived,netPayout,claimWindowDaysLeft)..."
              className="w-full p-3 rounded-[8px] border border-[#E7E5E4] bg-[#FAF8F5] font-mono text-[12px] text-[#18181B] placeholder:text-[#78716C] focus:outline-none focus:border-[#3730A3] focus:bg-white"
            />
          </div>

          {error && (
            <div className="px-3 py-2 rounded-[8px] bg-[#FFF1F2] border border-[#FECDD3] text-[12px] text-[#BE123C]">
              {error}
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#E7E5E4] bg-[#FAF8F5] flex items-center justify-end gap-2.5">
          <button
            type="button"
            onClick={onClose}
            className="h-9 px-3.5 rounded-[8px] bg-white border border-[#E7E5E4] text-[13px] font-medium text-[#57534E] hover:text-[#18181B]"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleRunAudit}
            className="h-9 px-4 rounded-[8px] bg-[#3730A3] hover:bg-[#4338CA] text-[13px] font-medium text-white transition-colors duration-150 ease-ledger"
          >
            Run reconciliation
          </button>
        </div>
      </div>
    </div>
  );
}
