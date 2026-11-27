import {
  AppData,
  CraftsmanAssignment,
  MaterialInvoice,
  Site,
} from '../types';
import { normalizeMaterialName } from './formatters';

export interface SiteFinancials {
  site: Site;
  agreedValue: number;
  totalClientPaid: number;
  remainingOnContract: number;
  craftsmenPaid: number;
  materialsTotal: number;
  materialsCash: number;
  materialsCreditOpen: number;
  pettyTotal: number;
  totalExpenses: number;
  /** Positive = credit available for client, Negative = due from client */
  clientBalance: number;
  /** Estimated net profitability / office margin (agreedValue - totalExpenses, or supervision fee) */
  netProfitability: number;
  averageProgress: number;
}

export function calculateAssignmentEarned(assignment: CraftsmanAssignment): number {
  if (assignment.billingMode === 'meter') {
    return (assignment.quantity ?? 0) * (assignment.unitRate ?? 0);
  }
  if (assignment.billingMode === 'daily') {
    return (assignment.days ?? 0) * (assignment.dailyRate ?? 0);
  }
  const lump = assignment.lumpSumAmount ?? 0;
  const pct = assignment.completionPercent ?? 100;
  return lump * (pct / 100);
}

export function calculateSiteFinancials(site: Site, data: AppData): SiteFinancials {
  const totalClientPaid = data.clientPayments
    .filter((p) => p.siteId === site.id)
    .reduce((sum, p) => sum + p.amount, 0);

  const craftsmenPaid = data.craftsmanPayments
    .filter((p) => p.siteId === site.id)
    .reduce((sum, p) => sum + p.amount, 0);

  const siteMaterials = data.materialInvoices.filter((m) => m.siteId === site.id);
  const materialsTotal = siteMaterials.reduce((sum, m) => sum + m.totalCost, 0);
  const materialsCash = siteMaterials
    .filter((m) => m.paymentStatus === 'cash_custody' || m.creditSettled)
    .reduce((sum, m) => sum + m.totalCost, 0);
  const materialsCreditOpen = siteMaterials
    .filter((m) => m.paymentStatus === 'credit_office' && !m.creditSettled)
    .reduce((sum, m) => sum + m.totalCost, 0);

  const pettyTotal = data.pettyExpenses
    .filter((e) => e.siteId === site.id)
    .reduce((sum, e) => sum + e.amount, 0);

  const totalExpenses = craftsmenPaid + materialsTotal + pettyTotal;
  const clientBalance = totalClientPaid - totalExpenses;

  const agreedValue =
    site.contractType === 'supervision' && site.supervisionPercent
      ? site.contractValue * (site.supervisionPercent / 100)
      : site.contractValue;

  const remainingOnContract = Math.max(0, agreedValue - totalClientPaid);

  const netProfitability =
    site.contractType === 'supervision'
      ? totalClientPaid - pettyTotal
      : agreedValue - totalExpenses;

  const items = data.workItems.filter((w) => w.siteId === site.id);
  const averageProgress =
    items.length > 0
      ? Math.round(items.reduce((sum, w) => sum + w.progress, 0) / items.length)
      : 0;

  return {
    site,
    agreedValue,
    totalClientPaid,
    remainingOnContract,
    craftsmenPaid,
    materialsTotal,
    materialsCash,
    materialsCreditOpen,
    pettyTotal,
    totalExpenses,
    clientBalance,
    netProfitability,
    averageProgress,
  };
}

export interface CraftsmanSiteAccount {
  siteId: string;
  siteName: string;
  earned: number;
  paid: number;
  remaining: number;
  assignments: CraftsmanAssignment[];
}

export interface CraftsmanSummary {
  craftsmanId: string;
  totalEarned: number;
  totalPaid: number;
  remainingBalance: number;
  siteAccounts: CraftsmanSiteAccount[];
}

export function calculateCraftsmanSummary(
  craftsmanId: string,
  data: AppData
): CraftsmanSummary {
  const assignments = data.craftsmanAssignments.filter(
    (a) => a.craftsmanId === craftsmanId
  );
  const payments = data.craftsmanPayments.filter(
    (p) => p.craftsmanId === craftsmanId
  );

  const siteIds = Array.from(
    new Set([
      ...assignments.map((a) => a.siteId),
      ...payments.map((p) => p.siteId),
    ])
  );

  const siteAccounts: CraftsmanSiteAccount[] = siteIds.map((siteId) => {
    const site = data.sites.find((s) => s.id === siteId);
    const siteAssignments = assignments.filter((a) => a.siteId === siteId);
    const sitePayments = payments.filter((p) => p.siteId === siteId);

    const earned = siteAssignments.reduce(
      (sum, a) => sum + calculateAssignmentEarned(a),
      0
    );
    const paid = sitePayments.reduce((sum, p) => sum + p.amount, 0);

    return {
      siteId,
      siteName: site?.name ?? 'موقع محذوف',
      earned,
      paid,
      remaining: earned - paid,
      assignments: siteAssignments,
    };
  });

  const totalEarned = siteAccounts.reduce((sum, s) => sum + s.earned, 0);
  const totalPaid = siteAccounts.reduce((sum, s) => sum + s.paid, 0);

  return {
    craftsmanId,
    totalEarned,
    totalPaid,
    remainingBalance: totalEarned - totalPaid,
    siteAccounts,
  };
}

export interface PriceComparisonResult {
  previousInvoice: MaterialInvoice;
  previousPrice: number;
  diffAmount: number;
  diffPercent: number;
  isIncrease: boolean;
  isDecrease: boolean;
}

/**
 * Finds the most recent prior purchase of the same material item (matching normalized name + unit if provided)
 * before a given invoice ID / date, to detect supplier price jumps.
 */
export function findPreviousMaterialComparison(
  itemName: string,
  unit: string,
  newUnitPrice: number,
  invoices: MaterialInvoice[],
  excludeInvoiceId?: string
): PriceComparisonResult | null {
  const norm = normalizeMaterialName(itemName);
  if (!norm || newUnitPrice <= 0) return null;

  const candidates = invoices
    .filter((inv) => {
      if (excludeInvoiceId && inv.id === excludeInvoiceId) return false;
      const invNorm = normalizeMaterialName(inv.itemName);
      return invNorm === norm && inv.unit === unit;
    })
    .sort((a, b) => b.date.localeCompare(a.date));

  // Fallback to matching name even if unit differs if no exact unit match
  const matched =
    candidates[0] ??
    invoices
      .filter((inv) => {
        if (excludeInvoiceId && inv.id === excludeInvoiceId) return false;
        return normalizeMaterialName(inv.itemName) === norm;
      })
      .sort((a, b) => b.date.localeCompare(a.date))[0];

  if (!matched || matched.unitPrice <= 0) return null;

  const diffAmount = newUnitPrice - matched.unitPrice;
  const diffPercent = (diffAmount / matched.unitPrice) * 100;

  return {
    previousInvoice: matched,
    previousPrice: matched.unitPrice,
    diffAmount,
    diffPercent,
    isIncrease: diffAmount > 0.005,
    isDecrease: diffAmount < -0.005,
  };
}

export interface UrgentAlert {
  id: string;
  type: 'price_jump' | 'site_deficit' | 'craftsman_due' | 'supplier_credit';
  severity: 'high' | 'medium';
  title: string;
  description: string;
  targetTab: 'sites' | 'craftsmen' | 'materials';
  targetId?: string;
}

export function buildUrgentAlerts(data: AppData): UrgentAlert[] {
  const alerts: UrgentAlert[] = [];

  // 1. Site Deficits (expenses > client payments on active sites)
  data.sites
    .filter((s) => s.status === 'active')
    .forEach((site) => {
      const fin = calculateSiteFinancials(site, data);
      if (fin.clientBalance < 0) {
        alerts.push({
          id: `deficit_${site.id}`,
          type: 'site_deficit',
          severity: 'high',
          title: `عجز تمويل في ${site.name}`,
          description: `المصروفات تجاوزت دفعات العميل بمبلغ ${Math.abs(fin.clientBalance).toFixed(2)} ${data.currency}`,
          targetTab: 'sites',
          targetId: site.id,
        });
      }
    });

  // 2. Price Jumps across material history
  const sortedMaterials = [...data.materialInvoices].sort((a, b) =>
    a.date.localeCompare(b.date)
  );
  const seenLatestByKey = new Map<string, MaterialInvoice>();
  const detectedJumps: UrgentAlert[] = [];

  sortedMaterials.forEach((inv) => {
    const key = `${normalizeMaterialName(inv.itemName)}__${inv.unit}`;
    const prev = seenLatestByKey.get(key);
    if (prev && inv.unitPrice > prev.unitPrice) {
      const diff = inv.unitPrice - prev.unitPrice;
      const pct = ((diff / prev.unitPrice) * 100).toFixed(1);
      detectedJumps.push({
        id: `jump_${inv.id}`,
        type: 'price_jump',
        severity: 'high',
        title: `زيادة سعر: ${inv.itemName}`,
        description: `ارتفع السعر لدى "${inv.supplierName}" من ${prev.unitPrice.toFixed(2)} إلى ${inv.unitPrice.toFixed(2)} ${data.currency}/${inv.unit} (+${pct}%)`,
        targetTab: 'materials',
        targetId: inv.id,
      });
    }
    seenLatestByKey.set(key, inv);
  });
  alerts.push(...detectedJumps.reverse().slice(0, 3));

  // 3. Craftsman remaining dues
  data.craftsmen.forEach((c) => {
    const summary = calculateCraftsmanSummary(c.id, data);
    if (summary.remainingBalance > 0) {
      alerts.push({
        id: `craft_${c.id}`,
        type: 'craftsman_due',
        severity: 'medium',
        title: `مستحق للصنايعي: ${c.name} (${c.trade})`,
        description: `رصيد متبقي مستحق السداد: ${summary.remainingBalance.toFixed(2)} ${data.currency}`,
        targetTab: 'craftsmen',
        targetId: c.id,
      });
    }
  });

  // 4. Open Credit Material Invoices
  const openCredits = data.materialInvoices.filter(
    (m) => m.paymentStatus === 'credit_office' && !m.creditSettled
  );
  if (openCredits.length > 0) {
    const totalCredit = openCredits.reduce((s, m) => s + m.totalCost, 0);
    alerts.push({
      id: 'credit_suppliers_total',
      type: 'supplier_credit',
      severity: 'medium',
      title: `فواتير آجل غير مسددة (${openCredits.length})`,
      description: `إجمالي مستحقات الموردين الآجلة على المكتب: ${totalCredit.toFixed(2)} ${data.currency}`,
      targetTab: 'materials',
    });
  }

  return alerts;
}
