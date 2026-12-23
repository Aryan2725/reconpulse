export type MarketplaceChannel =
  | 'Amazon'
  | 'Flipkart'
  | 'Blinkit'
  | 'Zepto'
  | 'Instamart';

export type DiscrepancyCategory =
  | 'commission_overcharge'
  | 'uncredited_rto'
  | 'weight_dispute'
  | 'grn_shortage'
  | 'tcs_mismatch';

export type OrderStatus = 'delivered' | 'rto' | 'customer_return' | 'po_fulfilled';

export interface SettlementRow {
  orderId: string;
  channel: MarketplaceChannel;
  sku: string;
  skuName?: string;
  orderDate: string;
  settlementDate: string;
  quantity: number;
  grossAmount: number;
  taxableValue: number;
  orderStatus: OrderStatus;
  commissionCharged: number;
  shippingCharged: number;
  billedWeightGrams: number;
  tcsDeducted: number;
  rtoCreditReceived: number;
  netPayout: number;
  claimWindowDaysLeft: number;
}

export interface RateCardSku {
  sku: string;
  skuName: string;
  channel: MarketplaceChannel;
  category: string;
  mrp: number;
  contractedCommissionPct: number;
  deadWeightGrams: number;
  volumetricWeightGrams: number;
  expectedShippingFee: number;
  rtoExpectedCredit: number;
  expectedTcsPct: number;
}

export interface GrnRow {
  poNumber: string;
  channel: MarketplaceChannel;
  sku: string;
  skuName?: string;
  darkStore: string;
  dispatchedQty: number;
  grnAcceptedQty: number;
  unitLandingCost: number;
  grnDate: string;
  claimWindowDaysLeft: number;
}

export interface AuditFinding {
  id: string;
  orderId: string;
  channel: MarketplaceChannel;
  sku: string;
  skuName: string;
  category: DiscrepancyCategory;
  categoryLabel: string;
  expectedAmount: number;
  chargedOrActualAmount: number;
  recoverableAmount: number;
  claimWindowDaysLeft: number;
  urgency: 'critical' | 'high' | 'normal';
  evidence: string;
  orderDate: string;
}

export interface CategorySummary {
  count: number;
  amount: number;
}

export interface ChannelBreakdown {
  channel: MarketplaceChannel;
  totalOrders: number;
  grossSales: number;
  netPayout: number;
  leakageAmount: number;
  leakagePct: number;
  findingCount: number;
}

export interface AuditSummary {
  totalOrders: number;
  totalGrossSales: number;
  totalNetPayout: number;
  totalRecoverable: number;
  leakageRatePct: number;
  findingsCount: number;
  expiringSoonCount: number;
  expiringSoonAmount: number;
  byCategory: Record<DiscrepancyCategory, CategorySummary>;
}

export interface DisputeClaimPack {
  channel: MarketplaceChannel;
  findingCount: number;
  totalClaimAmount: number;
  earliestExpiryDays: number;
  findings: AuditFinding[];
  disputeCsv: string;
  disputeEmail: string;
}

export interface AuditResult {
  findings: AuditFinding[];
  summary: AuditSummary;
  channelBreakdown: ChannelBreakdown[];
  claimPacks: DisputeClaimPack[];
}

export interface ReconDataset {
  id: string;
  name: string;
  brand: string;
  period: string;
  channels: MarketplaceChannel[];
  settlements: SettlementRow[];
  rateCard: RateCardSku[];
  grnLogs: GrnRow[];
}
