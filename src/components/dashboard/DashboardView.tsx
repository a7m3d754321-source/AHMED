import React, { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowUpLeft,
  Building2,
  Hammer,
  PackagePlus,
  Plus,
  Search,
  Wallet,
} from 'lucide-react';
import {
  AppData,
  CONTRACT_TYPE_LABELS,
  SITE_STAGE_LABELS,
  SITE_STATUS_LABELS,
  SiteStatus,
  TabId,
} from '../../types';
import { buildUrgentAlerts, calculateSiteFinancials } from '../../utils/calculations';
import { formatMoney } from '../../utils/formatters';
import { QuickModalType } from '../modals/QuickActionModals';

interface DashboardViewProps {
  data: AppData;
  onOpenQuickModal: (modal: QuickModalType) => void;
  onSelectSite: (siteId: string) => void;
  onNavigateTab: (tab: TabId, targetId?: string) => void;
}

export const DashboardView: React.FC<DashboardViewProps> = ({
  data,
  onOpenQuickModal,
  onSelectSite,
  onNavigateTab,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SiteStatus>('active');

  const summary = useMemo(() => {
    const activeSitesCount = data.sites.filter((s) => s.status === 'active').length;
    const totalReceipts = data.clientPayments.reduce((s, p) => s + p.amount, 0);
    const craftsmenExpenses = data.craftsmanPayments.reduce((s, p) => s + p.amount, 0);
    const materialExpenses = data.materialInvoices.reduce((s, m) => s + m.totalCost, 0);
    const pettyExpenses = data.pettyExpenses.reduce((s, e) => s + e.amount, 0);
    const totalExpenses = craftsmenExpenses + materialExpenses + pettyExpenses;
    const netCashFlow = totalReceipts - totalExpenses;

    return {
      activeSitesCount,
      totalSitesCount: data.sites.length,
      totalReceipts,
      totalExpenses,
      craftsmenExpenses,
      materialExpenses,
      pettyExpenses,
      netCashFlow,
    };
  }, [data]);

  const urgentAlerts = useMemo(() => buildUrgentAlerts(data), [data]);

  const filteredSites = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return data.sites.filter((site) => {
      if (statusFilter !== 'all' && site.status !== statusFilter) return false;
      if (!q) return true;
      return (
        site.name.toLowerCase().includes(q) ||
        site.clientName.toLowerCase().includes(q) ||
        site.address.toLowerCase().includes(q)
      );
    });
  }, [data.sites, searchQuery, statusFilter]);

  return (
    <div className="space-y-6">
      {/* Summary KPI Row */}
      <section aria-label="ملخص الموقف المالي للمكتب">
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
          {/* Active Sites */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">المواقع النشطة</span>
            <div className="mt-2 flex items-baseline gap-2">
              <span className="text-2xl sm:text-3xl font-extrabold font-mono-num text-slate-900">
                {summary.activeSitesCount}
              </span>
              <span className="text-xs text-slate-500">من إجمالي {summary.totalSitesCount}</span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
              مواقع قيد التنفيذ والإشراف
            </p>
          </div>

          {/* Client Receipts */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">إجمالي مقبوضات العملاء</span>
            <div className="mt-2">
              <span
                dir="ltr"
                className="inline-block text-lg sm:text-2xl font-extrabold font-mono-num text-emerald-700"
              >
                {formatMoney(summary.totalReceipts, data.currency)}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2">
              {data.clientPayments.length} دفعة محصلة
            </p>
          </div>

          {/* Total Expenses */}
          <div className="bg-white border border-slate-200 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-500">إجمالي المصروفات</span>
            <div className="mt-2">
              <span
                dir="ltr"
                className="inline-block text-lg sm:text-2xl font-extrabold font-mono-num text-slate-900"
              >
                {formatMoney(summary.totalExpenses, data.currency)}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-500 border-t border-slate-100 pt-2 truncate">
              صنايعية {formatMoney(summary.craftsmenExpenses, '')} · خامات{' '}
              {formatMoney(summary.materialExpenses, '')}
            </p>
          </div>

          {/* Net Cash Flow */}
          <div className="bg-slate-900 text-white border border-slate-900 rounded-2xl p-4 flex flex-col justify-between">
            <span className="text-xs font-semibold text-slate-300">صافي التدفق النقدي</span>
            <div className="mt-2">
              <span
                dir="ltr"
                className={`inline-block text-lg sm:text-2xl font-extrabold font-mono-num ${
                  summary.netCashFlow >= 0 ? 'text-amber-400' : 'text-red-400'
                }`}
              >
                {summary.netCashFlow >= 0 ? '+' : ''}
                {formatMoney(summary.netCashFlow, data.currency)}
              </span>
            </div>
            <p className="mt-2 text-[11px] text-slate-300 border-t border-slate-800 pt-2">
              {summary.netCashFlow >= 0 ? 'فائض نقدي متاح بالخزينة' : 'عجز تمويل — مطلوب تحصيلات'}
            </p>
          </div>
        </div>
      </section>

      {/* 4 Quick Action Buttons (Thumb-Friendly Grid) */}
      <section aria-label="إجراءات سريعة في الموقع">
        <div className="flex items-center justify-between mb-2.5">
          <h2 className="text-sm font-bold text-slate-900">إدخال سريع من الموقع</h2>
          <span className="text-xs text-slate-500">تسجيل فوري بضغطة واحدة</span>
        </div>
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-2.5">
          <button
            type="button"
            onClick={() => onOpenQuickModal('client_payment')}
            className="min-h-[54px] px-3.5 py-3 rounded-2xl bg-slate-900 text-white hover:bg-slate-800 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <Wallet className="w-4 h-4 text-amber-400 shrink-0" />
            <span>+ دفعة عميل</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickModal('craftsman_payment')}
            className="min-h-[54px] px-3.5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-900 hover:bg-slate-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <Hammer className="w-4 h-4 text-amber-600 shrink-0" />
            <span>+ دفعة صنايعي</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickModal('material_invoice')}
            className="min-h-[54px] px-3.5 py-3 rounded-2xl bg-white border border-slate-200 text-slate-900 hover:bg-slate-50 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <PackagePlus className="w-4 h-4 text-amber-600 shrink-0" />
            <span>+ فاتورة خامات</span>
          </button>

          <button
            type="button"
            onClick={() => onOpenQuickModal('new_site')}
            className="min-h-[54px] px-3.5 py-3 rounded-2xl bg-amber-600 text-white hover:bg-amber-700 active:scale-[0.99] transition-all flex items-center justify-center gap-2 text-xs sm:text-sm font-bold whitespace-nowrap"
          >
            <Building2 className="w-4 h-4 shrink-0" />
            <span>+ موقع جديد</span>
          </button>
        </div>
      </section>

      {/* Main Two-Column Desktop Split: Sites List (8 cols) + Urgent Alerts (4 cols) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Urgent Alerts Panel (Mobile first at top or right on desktop) */}
        <section className="lg:col-span-4 lg:order-2 bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 text-amber-600" />
              <h2 className="text-sm font-bold text-slate-900">التنبيهات العاجلة</h2>
            </div>
            <span className="text-xs font-mono-num font-bold text-slate-500">
              {urgentAlerts.length} تنبيه
            </span>
          </div>

          {urgentAlerts.length === 0 ? (
            <div className="p-6 text-center text-xs text-slate-500">
              لا توجد تنبيهات عاجلة حالياً — جميع حسابات المواقع والأسعار مستقرة.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {urgentAlerts.map((alert) => (
                <button
                  key={alert.id}
                  type="button"
                  onClick={() => onNavigateTab(alert.targetTab, alert.targetId)}
                  className="w-full text-right px-4 py-3 hover:bg-slate-50 transition-colors flex items-start justify-between gap-3 min-h-[56px]"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex items-center gap-2 text-xs font-bold">
                      <span
                        className={
                          alert.severity === 'high' ? 'text-red-700' : 'text-amber-700'
                        }
                      >
                        {alert.type === 'price_jump'
                          ? 'قفزة سعر'
                          : alert.type === 'site_deficit'
                          ? 'عجز موقع'
                          : alert.type === 'craftsman_due'
                          ? 'مستحق صنايعي'
                          : 'آجل موردين'}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-900 truncate">{alert.title}</span>
                    </div>
                    <p className="text-[11px] text-slate-600 leading-relaxed">
                      {alert.description}
                    </p>
                  </div>
                  <ArrowUpLeft className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                </button>
              ))}
            </div>
          )}
        </section>

        {/* Searchable & Filterable Sites List */}
        <section className="lg:col-span-8 lg:order-1 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <h2 className="text-base font-bold text-slate-900">المواقع والمشروعات</h2>

            {/* Segmented Status Filter */}
            <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start sm:self-auto overflow-x-auto no-scrollbar max-w-full">
              {(
                [
                  { id: 'active', label: 'نشط' },
                  { id: 'all', label: 'الكل' },
                  { id: 'paused', label: 'متوقف' },
                  { id: 'completed', label: 'تم التسليم' },
                ] as const
              ).map((tab) => (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => setStatusFilter(tab.id)}
                  className={`min-h-[36px] px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                    statusFilter === tab.id
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab.label}
                </button>
              ))}
            </div>
          </div>

          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="search"
              placeholder="ابحث باسم الموقع، العميل، أو العنوان..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full min-h-[46px] pr-10 pl-4 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 placeholder:text-slate-400 focus:border-amber-600 focus:outline-none"
            />
          </div>

          {/* Sites Cards */}
          {filteredSites.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
              <p className="text-sm font-semibold text-slate-700">
                لا توجد مواقع مطابقة للبحث أو الفلتر الحالي
              </p>
              <button
                type="button"
                onClick={() => onOpenQuickModal('new_site')}
                className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
              >
                <Plus className="w-4 h-4" />
                إضافة موقع جديد
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {filteredSites.map((site) => {
                const fin = calculateSiteFinancials(site, data);
                const isDeficit = fin.clientBalance < 0;
                return (
                  <button
                    key={site.id}
                    type="button"
                    onClick={() => onSelectSite(site.id)}
                    className="w-full text-right bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 transition-colors flex flex-col justify-between gap-3 group"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2">
                        <h3 className="text-sm font-bold text-slate-900 group-hover:text-amber-700 transition-colors leading-snug">
                          {site.name}
                        </h3>
                        <ArrowUpLeft className="w-4 h-4 text-slate-400 group-hover:text-amber-600 shrink-0 mt-0.5" />
                      </div>
                      <div className="mt-1 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-slate-500">
                        <span className="font-medium text-slate-700">{site.clientName}</span>
                        <span aria-hidden="true">·</span>
                        <span>{CONTRACT_TYPE_LABELS[site.contractType]}</span>
                        <span aria-hidden="true">·</span>
                        <span>المرحلة: {SITE_STAGE_LABELS[site.stage]}</span>
                        {site.status !== 'active' && (
                          <>
                            <span aria-hidden="true">·</span>
                            <span className="text-amber-700 font-semibold">
                              {SITE_STATUS_LABELS[site.status]}
                            </span>
                          </>
                        )}
                      </div>
                    </div>

                    <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-right">
                      <div>
                        <span className="block text-[11px] text-slate-500">المقبوض</span>
                        <span
                          dir="ltr"
                          className="inline-block text-xs font-bold font-mono-num text-emerald-700"
                        >
                          {formatMoney(fin.totalClientPaid, '')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-500">المصروفات</span>
                        <span
                          dir="ltr"
                          className="inline-block text-xs font-bold font-mono-num text-slate-900"
                        >
                          {formatMoney(fin.totalExpenses, '')}
                        </span>
                      </div>
                      <div>
                        <span className="block text-[11px] text-slate-500">
                          {isDeficit ? 'مستحق على العميل' : 'رصيد العميل'}
                        </span>
                        <span
                          dir="ltr"
                          className={`inline-block text-xs font-bold font-mono-num ${
                            isDeficit ? 'text-red-700' : 'text-slate-900'
                          }`}
                        >
                          {formatMoney(Math.abs(fin.clientBalance), '')}
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </div>
  );
};
