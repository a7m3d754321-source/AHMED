import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Package,
  Plus,
  Search,
  Store,
  Trash2,
  TrendingDown,
} from 'lucide-react';
import { AppData, MATERIAL_PAYMENT_LABELS } from '../../types';
import { findPreviousMaterialComparison } from '../../utils/calculations';
import { formatDateAr, formatMoney, formatQty } from '../../utils/formatters';
import { ResilientThumbnail } from '../common/ImageAttachmentInput';
import { QuickModalType } from '../modals/QuickActionModals';

interface MaterialsViewProps {
  data: AppData;
  onOpenQuickModal: (modal: QuickModalType, siteId?: string) => void;
  onToggleCreditSettled: (id: string) => void;
  onDeleteMaterialInvoice: (id: string) => void;
}

export const MaterialsView: React.FC<MaterialsViewProps> = ({
  data,
  onOpenQuickModal,
  onToggleCreditSettled,
  onDeleteMaterialInvoice,
}) => {
  const [subTab, setSubTab] = useState<'invoices' | 'suppliers'>('invoices');
  const [search, setSearch] = useState('');
  const [siteFilter, setSiteFilter] = useState<string>('all');
  const [paymentFilter, setPaymentFilter] = useState<
    'all' | 'cash_custody' | 'credit_open' | 'price_jumps'
  >('all');

  // Precompute price comparison for each saved invoice against earlier invoices of the same item
  const invoicesWithComparison = useMemo(() => {
    const asc = [...data.materialInvoices].sort((a, b) => a.date.localeCompare(b.date));
    const compMap = new Map<
      string,
      ReturnType<typeof findPreviousMaterialComparison>
    >();

    asc.forEach((inv, idx) => {
      const priorInvoices = asc.slice(0, idx);
      const comp = findPreviousMaterialComparison(
        inv.itemName,
        inv.unit,
        inv.unitPrice,
        priorInvoices,
        inv.id
      );
      compMap.set(inv.id, comp);
    });

    return [...data.materialInvoices]
      .sort((a, b) => b.date.localeCompare(a.date))
      .map((inv) => ({
        invoice: inv,
        comparison: compMap.get(inv.id) ?? null,
      }));
  }, [data.materialInvoices]);

  const filteredInvoices = useMemo(() => {
    const q = search.trim().toLowerCase();
    return invoicesWithComparison.filter(({ invoice, comparison }) => {
      if (siteFilter !== 'all' && invoice.siteId !== siteFilter) return false;
      if (paymentFilter === 'cash_custody' && invoice.paymentStatus !== 'cash_custody') {
        return false;
      }
      if (
        paymentFilter === 'credit_open' &&
        !(invoice.paymentStatus === 'credit_office' && !invoice.creditSettled)
      ) {
        return false;
      }
      if (paymentFilter === 'price_jumps' && !comparison?.isIncrease) {
        return false;
      }
      if (!q) return true;
      return (
        invoice.itemName.toLowerCase().includes(q) ||
        invoice.supplierName.toLowerCase().includes(q) ||
        invoice.workCategory.toLowerCase().includes(q)
      );
    });
  }, [invoicesWithComparison, siteFilter, paymentFilter, search]);

  const totals = useMemo(() => {
    const totalAll = data.materialInvoices.reduce((s, m) => s + m.totalCost, 0);
    const totalCreditOpen = data.materialInvoices
      .filter((m) => m.paymentStatus === 'credit_office' && !m.creditSettled)
      .reduce((s, m) => s + m.totalCost, 0);
    const jumpsCount = invoicesWithComparison.filter((x) => x.comparison?.isIncrease).length;
    return { totalAll, totalCreditOpen, jumpsCount };
  }, [data.materialInvoices, invoicesWithComparison]);

  const suppliersSummary = useMemo(() => {
    const map = new Map<
      string,
      {
        name: string;
        invoiceCount: number;
        totalAmount: number;
        paidAmount: number;
        creditOpenAmount: number;
        lastDate: string;
      }
    >();

    data.materialInvoices.forEach((m) => {
      const existing = map.get(m.supplierName) ?? {
        name: m.supplierName,
        invoiceCount: 0,
        totalAmount: 0,
        paidAmount: 0,
        creditOpenAmount: 0,
        lastDate: m.date,
      };
      existing.invoiceCount += 1;
      existing.totalAmount += m.totalCost;
      if (m.paymentStatus === 'credit_office' && !m.creditSettled) {
        existing.creditOpenAmount += m.totalCost;
      } else {
        existing.paidAmount += m.totalCost;
      }
      if (m.date > existing.lastDate) existing.lastDate = m.date;
      map.set(m.supplierName, existing);
    });

    return Array.from(map.values()).sort((a, b) => b.totalAmount - a.totalAmount);
  }, [data.materialInvoices]);

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">المواد الخام والموردين</h2>
          <p className="text-xs text-slate-500">
            إدخال سريع لفواتير الخامات مع كشف تلقائي لزيادات الأسعار وحسابات الآجل
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickModal('material_invoice')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          تسجيل فاتورة خامات
        </button>
      </div>

      {/* Summary Strip */}
      <section className="grid grid-cols-3 gap-2.5 sm:gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            إجمالي المشتريات
          </span>
          <div className="mt-1">
            <span dir="ltr" className="inline-block text-sm sm:text-lg font-extrabold font-mono-num text-slate-900">
              {formatMoney(totals.totalAll, data.currency)}
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            آجل مفتوح للموردين
          </span>
          <div className="mt-1">
            <span
              dir="ltr"
              className={`inline-block text-sm sm:text-lg font-extrabold font-mono-num ${
                totals.totalCreditOpen > 0 ? 'text-amber-700' : 'text-emerald-700'
              }`}
            >
              {formatMoney(totals.totalCreditOpen, data.currency)}
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-3.5 sm:p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            تنبيهات زيادة السعر
          </span>
          <div className="mt-1">
            <span
              className={`inline-block text-sm sm:text-lg font-extrabold font-mono-num ${
                totals.jumpsCount > 0 ? 'text-red-700' : 'text-slate-900'
              }`}
            >
              {totals.jumpsCount} صنف
            </span>
          </div>
        </div>
      </section>

      {/* Sub-Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start inline-flex">
        <button
          type="button"
          onClick={() => setSubTab('invoices')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            subTab === 'invoices'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Package className="w-4 h-4" />
          سجل الفواتير ({data.materialInvoices.length})
        </button>
        <button
          type="button"
          onClick={() => setSubTab('suppliers')}
          className={`min-h-[40px] px-4 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            subTab === 'suppliers'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Store className="w-4 h-4" />
          الموردين ({suppliersSummary.length})
        </button>
      </div>

      {subTab === 'invoices' && (
        <div className="space-y-3">
          {/* Search & Filters */}
          <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5">
            <div className="relative sm:col-span-5">
              <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                placeholder="ابحث بالصنف أو المورد أو البند..."
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                className="w-full min-h-[44px] pr-10 pl-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              />
            </div>

            <select
              value={siteFilter}
              onChange={(e) => setSiteFilter(e.target.value)}
              className="sm:col-span-4 min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              <option value="all">كل المواقع</option>
              {data.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>

            <select
              value={paymentFilter}
              onChange={(e) =>
                setPaymentFilter(
                  e.target.value as 'all' | 'cash_custody' | 'credit_open' | 'price_jumps'
                )
              }
              className="sm:col-span-3 min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800"
            >
              <option value="all">كل الحالات</option>
              <option value="price_jumps">زيادات الأسعار فقط</option>
              <option value="credit_open">آجل غير مسدد</option>
              <option value="cash_custody">مدفوع من العهدة</option>
            </select>
          </div>

          {/* Invoices List */}
          {filteredInvoices.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <Package className="w-8 h-8 text-slate-300 mx-auto" />
              <p className="text-sm font-semibold text-slate-700">
                لا توجد فواتير مطابقة للبحث الحالي
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickModal('material_invoice')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                تسجيل فاتورة خامات
              </button>
            </div>
          ) : (
            <div className="space-y-3">
              {filteredInvoices.map(({ invoice: m, comparison }) => {
                const siteName = data.sites.find((s) => s.id === m.siteId)?.name ?? 'موقع';
                const isCreditOpen = m.paymentStatus === 'credit_office' && !m.creditSettled;

                return (
                  <div
                    key={m.id}
                    className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                  >
                    <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-2.5">
                      <div className="min-w-0 space-y-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h3 className="text-sm font-bold text-slate-900">{m.itemName}</h3>
                        </div>
                        <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                          <span className="font-semibold text-slate-700">{siteName}</span>
                          <span aria-hidden="true">·</span>
                          <span>{m.workCategory}</span>
                          <span aria-hidden="true">·</span>
                          <span>المورد: {m.supplierName}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono-num">{formatDateAr(m.date)}</span>
                        </div>
                      </div>

                      <div className="flex items-center justify-between sm:justify-end gap-3 shrink-0">
                        <div className="text-right sm:text-left">
                          <span
                            dir="ltr"
                            className="block text-base font-extrabold font-mono-num text-slate-900"
                          >
                            {formatMoney(m.totalCost, data.currency)}
                          </span>
                          <span className="block text-[11px] text-slate-500 font-mono-num">
                            {formatQty(m.quantity)} {m.unit} × {formatMoney(m.unitPrice, '')}
                          </span>
                        </div>
                        <button
                          type="button"
                          onClick={() => onDeleteMaterialInvoice(m.id)}
                          aria-label="حذف الفاتورة"
                          className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    {/* Automatic Price Variance Banner */}
                    {comparison && (comparison.isIncrease || comparison.isDecrease) && (
                      <div
                        className={`px-3 py-2 rounded-xl border text-xs flex flex-wrap items-center justify-between gap-2 ${
                          comparison.isIncrease
                            ? 'bg-red-50 border-red-200 text-red-900'
                            : 'bg-emerald-50 border-emerald-200 text-emerald-900'
                        }`}
                      >
                        <span className="font-bold flex items-center gap-1.5">
                          {comparison.isIncrease ? (
                            <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                          ) : (
                            <TrendingDown className="w-4 h-4 text-emerald-700 shrink-0" />
                          )}
                          {comparison.isIncrease
                            ? `زيادة في سعر الوحدة عن الشراء السابق (${formatMoney(
                                comparison.previousPrice,
                                data.currency
                              )})`
                            : `انخفاض في سعر الوحدة عن الشراء السابق (${formatMoney(
                                comparison.previousPrice,
                                data.currency
                              )})`}
                        </span>
                        <span dir="ltr" className="font-mono-num font-bold">
                          {comparison.diffAmount > 0 ? '+' : ''}
                          {comparison.diffAmount.toFixed(2)} ({comparison.diffPercent > 0 ? '+' : ''}
                          {comparison.diffPercent.toFixed(1)}%)
                        </span>
                      </div>
                    )}

                    {/* Payment Status & Invoice Photo */}
                    <div className="pt-2.5 border-t border-slate-100 flex flex-wrap items-center justify-between gap-3">
                      <div className="flex flex-wrap items-center gap-2 text-xs">
                        {isCreditOpen ? (
                          <span className="font-bold text-amber-800">
                            آجل غير مسدد على حساب المكتب
                          </span>
                        ) : m.paymentStatus === 'credit_office' && m.creditSettled ? (
                          <span className="font-bold text-emerald-700 flex items-center gap-1">
                            <CheckCircle2 className="w-3.5 h-3.5" />
                            آجل (تم السداد للمورد)
                          </span>
                        ) : (
                          <span className="text-slate-600 font-medium">
                            {MATERIAL_PAYMENT_LABELS[m.paymentStatus]}
                          </span>
                        )}
                        {m.notes && (
                          <>
                            <span className="text-slate-300" aria-hidden="true">
                              ·
                            </span>
                            <span className="text-slate-500">{m.notes}</span>
                          </>
                        )}
                      </div>

                      {m.paymentStatus === 'credit_office' && (
                        <button
                          type="button"
                          onClick={() => onToggleCreditSettled(m.id)}
                          className={`min-h-[38px] px-3 py-1.5 rounded-xl text-xs font-bold transition-colors ${
                            isCreditOpen
                              ? 'bg-slate-900 text-white hover:bg-slate-800'
                              : 'border border-slate-200 text-slate-600 hover:bg-slate-50'
                          }`}
                        >
                          {isCreditOpen ? 'تسجيل سداد الآجل' : 'إعادة كـ آجل غير مسدد'}
                        </button>
                      )}
                    </div>

                    {m.invoicePhoto && (
                      <div className="max-w-[200px]">
                        <ResilientThumbnail
                          src={m.invoicePhoto}
                          alt={`فاتورة ${m.itemName}`}
                          caption="صورة الفاتورة"
                          className="h-24"
                        />
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {subTab === 'suppliers' && (
        <section className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {suppliersSummary.length === 0 ? (
            <div className="col-span-full bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              يتم تجميع حسابات الموردين تلقائياً بمجرد تسجيل أول فاتورة خامات.
            </div>
          ) : (
            suppliersSummary.map((sup) => (
              <div
                key={sup.name}
                className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
              >
                <div>
                  <h3 className="text-sm font-bold text-slate-900">{sup.name}</h3>
                  <p className="text-[11px] text-slate-500 mt-0.5">
                    {sup.invoiceCount} فواتير · آخر توريد {formatDateAr(sup.lastDate)}
                  </p>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-500">الإجمالي</span>
                    <span dir="ltr" className="inline-block font-mono-num font-bold text-slate-900">
                      {formatMoney(sup.totalAmount, '')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">المسدد</span>
                    <span dir="ltr" className="inline-block font-mono-num font-bold text-emerald-700">
                      {formatMoney(sup.paidAmount, '')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">الآجل المتبقي</span>
                    <span
                      dir="ltr"
                      className={`inline-block font-mono-num font-bold ${
                        sup.creditOpenAmount > 0 ? 'text-amber-700' : 'text-slate-900'
                      }`}
                    >
                      {formatMoney(sup.creditOpenAmount, '')}
                    </span>
                  </div>
                </div>
              </div>
            ))
          )}
        </section>
      )}
    </div>
  );
};
