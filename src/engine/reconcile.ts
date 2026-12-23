import type {
  AuditFinding,
  AuditResult,
  AuditSummary,
  ChannelBreakdown,
  DiscrepancyCategory,
  DisputeClaimPack,
  GrnRow,
  MarketplaceChannel,
  RateCardSku,
  SettlementRow,
} from '../types/recon';

const RUPEE_TOLERANCE = 1;

const CATEGORY_LABELS: Record<DiscrepancyCategory, string> = {
  commission_overcharge: 'Commission Slab Overcharge',
  uncredited_rto: 'Uncredited RTO / Return',
  weight_dispute: 'Volumetric Weight Dispute',
  grn_shortage: 'Q-Comm GRN Shortage',
  tcs_mismatch: '1% GST TCS Mismatch',
};

function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function formatInr(amount: number): string {
  return `INR ${round2(amount).toLocaleString('en-IN', {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  })}`;
}

function getUrgency(daysLeft: number): 'critical' | 'high' | 'normal' {
  if (daysLeft <= 5) return 'critical';
  if (daysLeft <= 12) return 'high';
  return 'normal';
}

function escapeCsvCell(value: string | number): string {
  const str = String(value);
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

/**
 * Parses RFC-4180 style CSV text into an array of header-keyed string records.
 * Handles quoted fields containing commas, escaped double quotes (""), and CRLF/LF.
 */
export function parseCsv(text: string): Record<string, string>[] {
  const clean = text.replace(/^\uFEFF/, '').trim();
  if (!clean) return [];

  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < clean.length; i++) {
    const ch = clean[i];
    const next = clean[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      currentRow.push(currentField.trim());
      currentField = '';
    } else if (ch === '\r' && next === '\n') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
      i++;
    } else if (ch === '\n' || ch === '\r') {
      currentRow.push(currentField.trim());
      rows.push(currentRow);
      currentRow = [];
      currentField = '';
    } else {
      currentField += ch;
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField.trim());
    rows.push(currentRow);
  }

  const nonEmptyRows = rows.filter((r) => r.some((cell) => cell !== ''));
  if (nonEmptyRows.length < 2) return [];

  const headers = nonEmptyRows[0].map((h) => h.trim());
  return nonEmptyRows.slice(1).map((cells) => {
    const record: Record<string, string> = {};
    headers.forEach((header, idx) => {
      record[header] = (cells[idx] ?? '').trim();
    });
    return record;
  });
}

function buildRateMap(rateCard: RateCardSku[]): Map<string, RateCardSku> {
  const map = new Map<string, RateCardSku>();
  for (const item of rateCard) {
    map.set(`${item.channel}::${item.sku}`, item);
  }
  return map;
}

/**
 * Generates a marketplace-ready CSV dispute upload pack from audit findings.
 */
export function generateDisputeCsv(findings: AuditFinding[]): string {
  const headers = [
    'Finding ID',
    'Channel',
    'Order / PO ID',
    'Order Date',
    'SKU',
    'SKU Name',
    'Discrepancy Category',
    'Expected (INR)',
    'Charged / Actual (INR)',
    'Recoverable Claim (INR)',
    'Claim Window (Days Left)',
    'Urgency',
    'Audit Evidence',
  ];

  const lines = [headers.map(escapeCsvCell).join(',')];
  for (const f of findings) {
    lines.push(
      [
        f.id,
        f.channel,
        f.orderId,
        f.orderDate,
        f.sku,
        f.skuName,
        f.categoryLabel,
        round2(f.expectedAmount).toFixed(2),
        round2(f.chargedOrActualAmount).toFixed(2),
        round2(f.recoverableAmount).toFixed(2),
        f.claimWindowDaysLeft,
        f.urgency.toUpperCase(),
        f.evidence,
      ]
        .map(escapeCsvCell)
        .join(',')
    );
  }

  return lines.join('\n');
}

/**
 * Generates a concise, formal Indian D2C seller-support / KAM dispute escalation email.
 */
export function generateDisputeEmail(
  channel: MarketplaceChannel,
  findings: AuditFinding[]
): string {
  const channelFindings = findings.filter((f) => f.channel === channel);
  if (channelFindings.length === 0) {
    return `Subject: ${channel} Settlement Reconciliation — No Open Discrepancies\n\nNo recoverable discrepancies were detected for ${channel} in this audit cycle.`;
  }

  const totalRecoverable = round2(
    channelFindings.reduce((sum, f) => sum + f.recoverableAmount, 0)
  );
  const minDays = Math.min(...channelFindings.map((f) => f.claimWindowDaysLeft));

  const categoryTotals = new Map<DiscrepancyCategory, { count: number; amount: number }>();
  for (const f of channelFindings) {
    const prev = categoryTotals.get(f.category) ?? { count: 0, amount: 0 };
    categoryTotals.set(f.category, {
      count: prev.count + 1,
      amount: round2(prev.amount + f.recoverableAmount),
    });
  }

  const breakdownLines = Array.from(categoryTotals.entries()).map(
    ([cat, stats]) =>
      `- ${CATEGORY_LABELS[cat]}: ${stats.count} case(s) | ${formatInr(stats.amount)}`
  );

  const sampleRefs = channelFindings
    .slice(0, 6)
    .map(
      (f) =>
        `  * ${f.orderId} (${f.sku}) — ${f.categoryLabel}: ${formatInr(f.recoverableAmount)} [${f.evidence}]`
    );

  const extraCount = channelFindings.length - sampleRefs.length;
  if (extraCount > 0) {
    sampleRefs.push(`  * ...and ${extraCount} additional line item(s) in the attached CSV.`);
  }

  return [
    `Subject: [Dispute Claim] ${channel} Payout Reconciliation — ${channelFindings.length} Discrepancies (${formatInr(totalRecoverable)})`,
    '',
    `Dear ${channel} Seller Support / Category KAM Team,`,
    '',
    `During our automated settlement and rate-card audit, we identified ${channelFindings.length} billing/settlement discrepancies totaling ${formatInr(totalRecoverable)} due for credit. The earliest claim window expires in ${minDays} day(s).`,
    '',
    'Discrepancy Summary:',
    ...breakdownLines,
    '',
    'Line-Item Evidence (Top References):',
    ...sampleRefs,
    '',
    'Requested Action:',
    `Please verify the attached line-item dispute CSV against our contracted ${channel} rate card, Sec 52 GST TCS ledger (1% on net taxable value), and dark-store GRN logs, and process the credit note / payout adjustment of ${formatInr(totalRecoverable)} in the next settlement cycle.`,
    '',
    'Regards,',
    'Finance & Marketplace Ops Team',
  ].join('\n');
}

/**
 * Runs deterministic, rupee-exact reconciliation across marketplace settlements,
 * contracted SKU rate cards, and quick-commerce PO/GRN logs.
 */
export function auditSettlements(
  rows: SettlementRow[],
  rateCard: RateCardSku[],
  grnLogs: GrnRow[] = []
): AuditResult {
  const rateMap = buildRateMap(rateCard);
  const findings: AuditFinding[] = [];
  let findingSeq = 1;

  const nextId = (channel: MarketplaceChannel): string => {
    const code = channel.slice(0, 3).toUpperCase();
    return `RP-${code}-${String(findingSeq++).padStart(3, '0')}`;
  };

  for (const row of rows) {
    const rate = rateMap.get(`${row.channel}::${row.sku}`);
    if (!rate) continue;

    const skuName = row.skuName ?? rate.skuName;
    const urgency = getUrgency(row.claimWindowDaysLeft);

    if (row.orderStatus === 'delivered' || row.orderStatus === 'po_fulfilled') {
      // 1. Commission Slab Overcharge
      const expectedCommission = round2(
        row.grossAmount * (rate.contractedCommissionPct / 100)
      );
      const commDiff = round2(row.commissionCharged - expectedCommission);
      if (commDiff > RUPEE_TOLERANCE) {
        const actualPct =
          row.grossAmount > 0
            ? round2((row.commissionCharged / row.grossAmount) * 100)
            : 0;
        findings.push({
          id: nextId(row.channel),
          orderId: row.orderId,
          channel: row.channel,
          sku: row.sku,
          skuName,
          category: 'commission_overcharge',
          categoryLabel: CATEGORY_LABELS.commission_overcharge,
          expectedAmount: expectedCommission,
          chargedOrActualAmount: round2(row.commissionCharged),
          recoverableAmount: commDiff,
          claimWindowDaysLeft: row.claimWindowDaysLeft,
          urgency,
          evidence: `Billed ${actualPct}% (${formatInr(row.commissionCharged)}) vs contracted ${rate.contractedCommissionPct}% (${formatInr(expectedCommission)}) on ${formatInr(row.grossAmount)}.`,
          orderDate: row.orderDate,
        });
      }

      // 2. Volumetric Weight Dispute
      const contractedWeight =
        Math.max(rate.deadWeightGrams, rate.volumetricWeightGrams) * row.quantity;
      const expectedShipping = round2(rate.expectedShippingFee * row.quantity);
      const shipDiff = round2(row.shippingCharged - expectedShipping);
      if (row.billedWeightGrams > contractedWeight && shipDiff > RUPEE_TOLERANCE) {
        findings.push({
          id: nextId(row.channel),
          orderId: row.orderId,
          channel: row.channel,
          sku: row.sku,
          skuName,
          category: 'weight_dispute',
          categoryLabel: CATEGORY_LABELS.weight_dispute,
          expectedAmount: expectedShipping,
          chargedOrActualAmount: round2(row.shippingCharged),
          recoverableAmount: shipDiff,
          claimWindowDaysLeft: row.claimWindowDaysLeft,
          urgency,
          evidence: `Billed ${row.billedWeightGrams}g vs contracted ${contractedWeight}g (${row.quantity}x); shipping ${formatInr(row.shippingCharged)} vs ${formatInr(expectedShipping)}.`,
          orderDate: row.orderDate,
        });
      }

      // 3. 1% GST TCS Mismatch
      const expectedTcs = round2(row.taxableValue * (rate.expectedTcsPct / 100));
      const tcsDiff = round2(row.tcsDeducted - expectedTcs);
      if (tcsDiff > RUPEE_TOLERANCE) {
        findings.push({
          id: nextId(row.channel),
          orderId: row.orderId,
          channel: row.channel,
          sku: row.sku,
          skuName,
          category: 'tcs_mismatch',
          categoryLabel: CATEGORY_LABELS.tcs_mismatch,
          expectedAmount: expectedTcs,
          chargedOrActualAmount: round2(row.tcsDeducted),
          recoverableAmount: tcsDiff,
          claimWindowDaysLeft: row.claimWindowDaysLeft,
          urgency,
          evidence: `Deducted ${formatInr(row.tcsDeducted)} TCS vs ${rate.expectedTcsPct}% of taxable ${formatInr(row.taxableValue)} (${formatInr(expectedTcs)}).`,
          orderDate: row.orderDate,
        });
      }
    }

    // 4. Uncredited RTO / Customer Return
    if (row.orderStatus === 'rto' || row.orderStatus === 'customer_return') {
      const expectedRtoCredit = round2(rate.rtoExpectedCredit * row.quantity);
      const rtoShortfall = round2(expectedRtoCredit - row.rtoCreditReceived);
      if (rtoShortfall > RUPEE_TOLERANCE) {
        findings.push({
          id: nextId(row.channel),
          orderId: row.orderId,
          channel: row.channel,
          sku: row.sku,
          skuName,
          category: 'uncredited_rto',
          categoryLabel: CATEGORY_LABELS.uncredited_rto,
          expectedAmount: expectedRtoCredit,
          chargedOrActualAmount: round2(row.rtoCreditReceived),
          recoverableAmount: rtoShortfall,
          claimWindowDaysLeft: row.claimWindowDaysLeft,
          urgency,
          evidence: `Status ${row.orderStatus.toUpperCase()}: credited ${formatInr(row.rtoCreditReceived)} vs expected ${formatInr(expectedRtoCredit)} reversal.`,
          orderDate: row.orderDate,
        });
      }
    }
  }

  // 5. Q-Comm GRN Shortage (PO Dispatched vs Dark-Store GRN Accepted)
  for (const grn of grnLogs) {
    const shortageQty = grn.dispatchedQty - grn.grnAcceptedQty;
    if (shortageQty <= 0) continue;

    const rate = rateMap.get(`${grn.channel}::${grn.sku}`);
    const skuName = grn.skuName ?? rate?.skuName ?? grn.sku;
    const expectedAmount = round2(grn.dispatchedQty * grn.unitLandingCost);
    const actualAmount = round2(grn.grnAcceptedQty * grn.unitLandingCost);
    const recoverableAmount = round2(shortageQty * grn.unitLandingCost);

    if (recoverableAmount > RUPEE_TOLERANCE) {
      findings.push({
        id: nextId(grn.channel),
        orderId: grn.poNumber,
        channel: grn.channel,
        sku: grn.sku,
        skuName,
        category: 'grn_shortage',
        categoryLabel: CATEGORY_LABELS.grn_shortage,
        expectedAmount,
        chargedOrActualAmount: actualAmount,
        recoverableAmount,
        claimWindowDaysLeft: grn.claimWindowDaysLeft,
        urgency: getUrgency(grn.claimWindowDaysLeft),
        evidence: `${grn.darkStore}: dispatched ${grn.dispatchedQty} units, GRN accepted ${grn.grnAcceptedQty} (${shortageQty} short @ ${formatInr(grn.unitLandingCost)}/unit).`,
        orderDate: grn.grnDate,
      });
    }
  }

  // Sort findings by urgency (days left ascending) then recoverable amount descending
  findings.sort((a, b) => {
    if (a.claimWindowDaysLeft !== b.claimWindowDaysLeft) {
      return a.claimWindowDaysLeft - b.claimWindowDaysLeft;
    }
    return b.recoverableAmount - a.recoverableAmount;
  });

  // Build category summary
  const byCategory: AuditSummary['byCategory'] = {
    commission_overcharge: { count: 0, amount: 0 },
    uncredited_rto: { count: 0, amount: 0 },
    weight_dispute: { count: 0, amount: 0 },
    grn_shortage: { count: 0, amount: 0 },
    tcs_mismatch: { count: 0, amount: 0 },
  };

  for (const f of findings) {
    byCategory[f.category].count += 1;
    byCategory[f.category].amount = round2(
      byCategory[f.category].amount + f.recoverableAmount
    );
  }

  const totalGrossSales = round2(
    rows.reduce((sum, r) => sum + r.grossAmount, 0)
  );
  const totalNetPayout = round2(
    rows.reduce((sum, r) => sum + r.netPayout, 0)
  );
  const totalRecoverable = round2(
    findings.reduce((sum, f) => sum + f.recoverableAmount, 0)
  );
  const expiringSoon = findings.filter((f) => f.claimWindowDaysLeft <= 7);

  const summary: AuditSummary = {
    totalOrders: rows.length + grnLogs.length,
    totalGrossSales,
    totalNetPayout,
    totalRecoverable,
    leakageRatePct:
      totalGrossSales > 0 ? round2((totalRecoverable / totalGrossSales) * 100) : 0,
    findingsCount: findings.length,
    expiringSoonCount: expiringSoon.length,
    expiringSoonAmount: round2(
      expiringSoon.reduce((sum, f) => sum + f.recoverableAmount, 0)
    ),
    byCategory,
  };

  // Channel breakdown
  const channelOrder: MarketplaceChannel[] = [
    'Amazon',
    'Flipkart',
    'Blinkit',
    'Zepto',
    'Instamart',
  ];
  const channelBreakdown: ChannelBreakdown[] = [];

  for (const channel of channelOrder) {
    const chRows = rows.filter((r) => r.channel === channel);
    const chGrns = grnLogs.filter((g) => g.channel === channel);
    const chFindings = findings.filter((f) => f.channel === channel);

    if (chRows.length === 0 && chGrns.length === 0 && chFindings.length === 0) {
      continue;
    }

    const grossSales = round2(
      chRows.reduce((sum, r) => sum + r.grossAmount, 0) +
        chGrns.reduce((sum, g) => sum + g.dispatchedQty * g.unitLandingCost, 0)
    );
    const netPayout = round2(chRows.reduce((sum, r) => sum + r.netPayout, 0));
    const leakageAmount = round2(
      chFindings.reduce((sum, f) => sum + f.recoverableAmount, 0)
    );

    channelBreakdown.push({
      channel,
      totalOrders: chRows.length + chGrns.length,
      grossSales,
      netPayout,
      leakageAmount,
      leakagePct: grossSales > 0 ? round2((leakageAmount / grossSales) * 100) : 0,
      findingCount: chFindings.length,
    });
  }

  // Claim packs per channel with findings
  const claimPacks: DisputeClaimPack[] = channelBreakdown
    .filter((cb) => cb.findingCount > 0)
    .map((cb) => {
      const chFindings = findings.filter((f) => f.channel === cb.channel);
      return {
        channel: cb.channel,
        findingCount: chFindings.length,
        totalClaimAmount: cb.leakageAmount,
        earliestExpiryDays: Math.min(
          ...chFindings.map((f) => f.claimWindowDaysLeft)
        ),
        findings: chFindings,
        disputeCsv: generateDisputeCsv(chFindings),
        disputeEmail: generateDisputeEmail(cb.channel, chFindings),
      };
    });

  return {
    findings,
    summary,
    channelBreakdown,
    claimPacks,
  };
}
