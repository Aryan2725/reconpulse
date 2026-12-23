import { describe, expect, it } from 'vitest';
import {
  auditSettlements,
  generateDisputeCsv,
  generateDisputeEmail,
  parseCsv,
} from './reconcile';
import { BEAST_NUTRITION_OCT, CLEAN_GLOW_NOV } from '../data/samples';
import type { GrnRow, RateCardSku, SettlementRow } from '../types/recon';

describe('parseCsv', () => {
  it('parses quoted commas, escaped quotes, and CRLF line endings cleanly', () => {
    const csv = [
      'orderId,channel,notes,amount',
      '"AMZ-1001",Amazon,"Whey 1kg, Chocolate",2999.00',
      '"BLK-2002",Blinkit,"GRN short ""3 units"", Koramangala",6450.50',
    ].join('\r\n');

    const parsed = parseCsv(csv);
    expect(parsed).toHaveLength(2);
    expect(parsed[0]).toEqual({
      orderId: 'AMZ-1001',
      channel: 'Amazon',
      notes: 'Whey 1kg, Chocolate',
      amount: '2999.00',
    });
    expect(parsed[1]).toEqual({
      orderId: 'BLK-2002',
      channel: 'Blinkit',
      notes: 'GRN short "3 units", Koramangala',
      amount: '6450.50',
    });
  });

  it('returns empty array for empty or header-only CSV', () => {
    expect(parseCsv('')).toEqual([]);
    expect(parseCsv('orderId,channel,amount\n')).toEqual([]);
  });
});

describe('auditSettlements — all 5 discrepancy categories', () => {
  const rateCard: RateCardSku[] = [
    {
      sku: 'SKU-1',
      skuName: 'Test Whey 1kg',
      channel: 'Amazon',
      category: 'Nutrition',
      mrp: 3000,
      contractedCommissionPct: 14,
      deadWeightGrams: 1100,
      volumetricWeightGrams: 1200,
      expectedShippingFee: 90,
      rtoExpectedCredit: 2500,
      expectedTcsPct: 1,
    },
  ];

  it('detects commission_overcharge', () => {
    const rows: SettlementRow[] = [
      {
        orderId: 'ORD-COMM-1',
        channel: 'Amazon',
        sku: 'SKU-1',
        orderDate: '2026-10-01',
        settlementDate: '2026-10-10',
        quantity: 1,
        grossAmount: 2000,
        taxableValue: 1694.92,
        orderStatus: 'delivered',
        commissionCharged: 360, // 18% instead of 14% (280) -> +80
        shippingCharged: 90,
        billedWeightGrams: 1200,
        tcsDeducted: 16.95,
        rtoCreditReceived: 0,
        netPayout: 1533.05,
        claimWindowDaysLeft: 10,
      },
    ];

    const res = auditSettlements(rows, rateCard, []);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('commission_overcharge');
    expect(res.findings[0].recoverableAmount).toBe(80);
  });

  it('detects uncredited_rto', () => {
    const rows: SettlementRow[] = [
      {
        orderId: 'ORD-RTO-1',
        channel: 'Amazon',
        sku: 'SKU-1',
        orderDate: '2026-10-02',
        settlementDate: '2026-10-11',
        quantity: 1,
        grossAmount: 2000,
        taxableValue: 1694.92,
        orderStatus: 'rto',
        commissionCharged: 0,
        shippingCharged: 90,
        billedWeightGrams: 1200,
        tcsDeducted: 0,
        rtoCreditReceived: 1000, // Expected 2500 -> shortfall 1500
        netPayout: 910,
        claimWindowDaysLeft: 4,
      },
    ];

    const res = auditSettlements(rows, rateCard, []);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('uncredited_rto');
    expect(res.findings[0].recoverableAmount).toBe(1500);
    expect(res.findings[0].urgency).toBe('critical');
  });

  it('detects weight_dispute', () => {
    const rows: SettlementRow[] = [
      {
        orderId: 'ORD-WT-1',
        channel: 'Amazon',
        sku: 'SKU-1',
        orderDate: '2026-10-03',
        settlementDate: '2026-10-12',
        quantity: 1,
        grossAmount: 2000,
        taxableValue: 1694.92,
        orderStatus: 'delivered',
        commissionCharged: 280,
        shippingCharged: 165, // Expected 90 -> +75
        billedWeightGrams: 1850, // > 1200g contracted
        tcsDeducted: 16.95,
        rtoCreditReceived: 0,
        netPayout: 1538.05,
        claimWindowDaysLeft: 8,
      },
    ];

    const res = auditSettlements(rows, rateCard, []);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('weight_dispute');
    expect(res.findings[0].recoverableAmount).toBe(75);
  });

  it('detects grn_shortage from Q-Comm GRN logs', () => {
    const grns: GrnRow[] = [
      {
        poNumber: 'BLK-PO-991',
        channel: 'Blinkit',
        sku: 'SKU-1',
        skuName: 'Test Whey 1kg',
        darkStore: 'BLR-Koramangala-DS04',
        dispatchedQty: 20,
        grnAcceptedQty: 17,
        unitLandingCost: 1500,
        grnDate: '2026-10-05',
        claimWindowDaysLeft: 3,
      },
    ];

    const res = auditSettlements([], rateCard, grns);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('grn_shortage');
    expect(res.findings[0].recoverableAmount).toBe(4500);
    expect(res.findings[0].orderId).toBe('BLK-PO-991');
  });

  it('detects tcs_mismatch on 1% GST TCS', () => {
    const rows: SettlementRow[] = [
      {
        orderId: 'ORD-TCS-1',
        channel: 'Amazon',
        sku: 'SKU-1',
        orderDate: '2026-10-04',
        settlementDate: '2026-10-13',
        quantity: 1,
        grossAmount: 2360,
        taxableValue: 2000,
        orderStatus: 'delivered',
        commissionCharged: 330.4,
        shippingCharged: 90,
        billedWeightGrams: 1200,
        tcsDeducted: 40, // 2% instead of 1% (20) -> +20
        rtoCreditReceived: 0,
        netPayout: 1899.6,
        claimWindowDaysLeft: 14,
      },
    ];

    const res = auditSettlements(rows, rateCard, []);
    expect(res.findings).toHaveLength(1);
    expect(res.findings[0].category).toBe('tcs_mismatch');
    expect(res.findings[0].recoverableAmount).toBe(20);
  });
});

describe('Sample datasets & dispute claim pack generation', () => {
  it('audits BeastNutrition Oct dataset with all 5 discrepancy types and valid claim packs', () => {
    const result = auditSettlements(
      BEAST_NUTRITION_OCT.settlements,
      BEAST_NUTRITION_OCT.rateCard,
      BEAST_NUTRITION_OCT.grnLogs
    );

    expect(result.summary.totalOrders).toBe(20);
    expect(result.summary.totalRecoverable).toBeGreaterThan(0);
    expect(result.summary.byCategory.commission_overcharge.count).toBeGreaterThan(0);
    expect(result.summary.byCategory.uncredited_rto.count).toBeGreaterThan(0);
    expect(result.summary.byCategory.weight_dispute.count).toBeGreaterThan(0);
    expect(result.summary.byCategory.grn_shortage.count).toBeGreaterThan(0);
    expect(result.summary.byCategory.tcs_mismatch.count).toBeGreaterThan(0);

    expect(result.claimPacks.length).toBe(3); // Amazon, Blinkit, Zepto
    const amazonPack = result.claimPacks.find((p) => p.channel === 'Amazon');
    expect(amazonPack).toBeDefined();
    expect(amazonPack!.disputeEmail).toContain('Amazon');
    expect(amazonPack!.disputeEmail).toContain('INR');

    const csv = generateDisputeCsv(result.findings);
    const parsedCsv = parseCsv(csv);
    expect(parsedCsv).toHaveLength(result.findings.length);
  });

  it('audits CleanGlow Nov dataset across Flipkart and Instamart', () => {
    const result = auditSettlements(
      CLEAN_GLOW_NOV.settlements,
      CLEAN_GLOW_NOV.rateCard,
      CLEAN_GLOW_NOV.grnLogs
    );

    expect(result.summary.totalOrders).toBe(19);
    expect(result.claimPacks.length).toBe(2); // Flipkart, Instamart
    const email = generateDisputeEmail('Instamart', result.findings);
    expect(email).toContain('[Dispute Claim] Instamart Payout Reconciliation');
    expect(email).toContain('Sec 52 GST TCS');
  });
});
