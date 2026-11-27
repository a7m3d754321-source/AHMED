import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Building2,
  MapPin,
  Phone,
  Plus,
  Search,
  Trash2,
  Wallet,
  Wrench,
  Receipt,
  CheckSquare,
} from 'lucide-react';
import {
  AppData,
  CONTRACT_TYPE_LABELS,
  PAYMENT_METHOD_LABELS,
  SITE_STAGE_LABELS,
  SITE_STAGE_ORDER,
  SITE_STATUS_LABELS,
  Site,
  SiteStage,
  SiteStatus,
  WORK_CATEGORIES,
  WorkCategory,
} from '../../types';
import { calculateSiteFinancials } from '../../utils/calculations';
import { formatDateAr, formatMoney, getTodayISO } from '../../utils/formatters';
import { ModalSheet } from '../common/ModalSheet';
import { ImageAttachmentInput, ResilientThumbnail } from '../common/ImageAttachmentInput';
import { QuickModalType } from '../modals/QuickActionModals';

interface SitesViewProps {
  data: AppData;
  selectedSiteId: string | null;
  onSelectSite: (siteId: string | null) => void;
  onOpenQuickModal: (modal: QuickModalType, siteId?: string) => void;
  onUpdateSite: (id: string, patch: Partial<Site>) => void;
  onDeleteSite: (id: string) => void;
  onDeleteClientPayment: (id: string) => void;
  onAddWorkItem: (payload: {
    siteId: string;
    title: string;
    category: WorkCategory;
    progress: number;
    notes?: string;
    beforePhoto?: string;
    afterPhoto?: string;
  }) => void;
  onUpdateWorkItem: (
    id: string,
    patch: { progress?: number; beforePhoto?: string; afterPhoto?: string; notes?: string }
  ) => void;
  onDeleteWorkItem: (id: string) => void;
  onAddPettyExpense: (payload: {
    siteId: string;
    date: string;
    description: string;
    amount: number;
  }) => void;
  onDeletePettyExpense: (id: string) => void;
}

export const SitesView: React.FC<SitesViewProps> = ({
  data,
  selectedSiteId,
  onSelectSite,
  onOpenQuickModal,
  onUpdateSite,
  onDeleteSite,
  onDeleteClientPayment,
  onAddWorkItem,
  onUpdateWorkItem,
  onDeleteWorkItem,
  onAddPettyExpense,
  onDeletePettyExpense,
}) => {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | SiteStatus>('all');

  const selectedSite = useMemo(
    () => data.sites.find((s) => s.id === selectedSiteId) ?? null,
    [data.sites, selectedSiteId]
  );

  const filteredSites = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.sites.filter((s) => {
      if (statusFilter !== 'all' && s.status !== statusFilter) return false;
      if (!q) return true;
      return (
        s.name.toLowerCase().includes(q) ||
        s.clientName.toLowerCase().includes(q) ||
        s.address.toLowerCase().includes(q)
      );
    });
  }, [data.sites, search, statusFilter]);

  if (selectedSite) {
    return (
      <SiteDetailPanel
        site={selectedSite}
        data={data}
        onBack={() => onSelectSite(null)}
        onOpenQuickModal={onOpenQuickModal}
        onUpdateSite={onUpdateSite}
        onDeleteSite={(id) => {
          onDeleteSite(id);
          onSelectSite(null);
        }}
        onDeleteClientPayment={onDeleteClientPayment}
        onAddWorkItem={onAddWorkItem}
        onUpdateWorkItem={onUpdateWorkItem}
        onDeleteWorkItem={onDeleteWorkItem}
        onAddPettyExpense={onAddPettyExpense}
        onDeletePettyExpense={onDeletePettyExpense}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">المواقع والعملاء</h2>
          <p className="text-xs text-slate-500">
            إدارة ملفات المواقع، مقبوضات العملاء، وميزانية كل مشروع
          </p>
        </div>
        <button
          type="button"
          onClick={() => onOpenQuickModal('new_site')}
          className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 transition-colors flex items-center justify-center gap-1.5 whitespace-nowrap self-start sm:self-auto"
        >
          <Plus className="w-4 h-4 text-amber-400" />
          إضافة موقع جديد
        </button>
      </div>

      {/* Filters & Search */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder="بحث باسم الموقع أو العميل أو المنطقة..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] pr-10 pl-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl self-start">
          {(
            [
              { id: 'all', label: 'الكل' },
              { id: 'active', label: 'نشط' },
              { id: 'paused', label: 'متوقف' },
              { id: 'completed', label: 'منتهي' },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setStatusFilter(f.id)}
              className={`min-h-[36px] px-3 py-1 rounded-lg text-xs font-semibold transition-colors whitespace-nowrap ${
                statusFilter === f.id
                  ? 'bg-white text-slate-900 shadow-sm'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      {/* Sites Grid */}
      {filteredSites.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <Building2 className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">لا توجد مواقع مسجلة</p>
          <button
            type="button"
            onClick={() => onOpenQuickModal('new_site')}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            فتح ملف موقع جديد
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredSites.map((site) => {
            const fin = calculateSiteFinancials(site, data);
            const isDeficit = fin.clientBalance < 0;
            return (
              <div
                key={site.id}
                onClick={() => onSelectSite(site.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectSite(site.id);
                }}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 cursor-pointer transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <h3 className="text-sm font-bold text-slate-900 leading-snug">{site.name}</h3>
                    <span className="text-[11px] font-mono-num font-bold text-amber-700 shrink-0">
                      {fin.averageProgress}%
                    </span>
                  </div>
                  <div className="text-xs text-slate-500 flex flex-wrap items-center gap-x-2 gap-y-0.5">
                    <span className="font-semibold text-slate-700">{site.clientName}</span>
                    <span aria-hidden="true">·</span>
                    <span>{CONTRACT_TYPE_LABELS[site.contractType]}</span>
                    <span aria-hidden="true">·</span>
                    <span>{SITE_STAGE_LABELS[site.stage]}</span>
                  </div>
                  {site.address && (
                    <p className="text-[11px] text-slate-500 flex items-center gap-1 truncate">
                      <MapPin className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                      <span className="truncate">{site.address}</span>
                    </p>
                  )}
                </div>

                {/* Progress Bar */}
                <div className="w-full h-1.5 bg-slate-100 rounded-full overflow-hidden">
                  <div
                    className="h-full bg-amber-600 rounded-full"
                    style={{ width: `${fin.averageProgress}%` }}
                  />
                </div>

                <div className="pt-2.5 border-t border-slate-100 grid grid-cols-2 gap-2 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-500">المقبوض / التعاقد</span>
                    <span dir="ltr" className="inline-block font-mono-num font-bold text-slate-900">
                      {formatMoney(fin.totalClientPaid, '')}
                    </span>
                    <span className="text-[11px] text-slate-400 font-mono-num">
                      {' '}
                      / {formatMoney(fin.agreedValue, '')}
                    </span>
                  </div>
                  <div className="text-left">
                    <span className="block text-[11px] text-slate-500">
                      {isDeficit ? 'مستحق على العميل' : 'صافي رصيد العميل'}
                    </span>
                    <span
                      dir="ltr"
                      className={`inline-block font-mono-num font-bold ${
                        isDeficit ? 'text-red-700' : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(Math.abs(fin.clientBalance), data.currency)}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

/* Detailed Site Profile View */
const SiteDetailPanel: React.FC<{
  site: Site;
  data: AppData;
  onBack: () => void;
  onOpenQuickModal: (modal: QuickModalType, siteId?: string) => void;
  onUpdateSite: (id: string, patch: Partial<Site>) => void;
  onDeleteSite: (id: string) => void;
  onDeleteClientPayment: (id: string) => void;
  onAddWorkItem: SitesViewProps['onAddWorkItem'];
  onUpdateWorkItem: SitesViewProps['onUpdateWorkItem'];
  onDeleteWorkItem: (id: string) => void;
  onAddPettyExpense: SitesViewProps['onAddPettyExpense'];
  onDeletePettyExpense: (id: string) => void;
}> = ({
  site,
  data,
  onBack,
  onOpenQuickModal,
  onUpdateSite,
  onDeleteSite,
  onDeleteClientPayment,
  onAddWorkItem,
  onUpdateWorkItem,
  onDeleteWorkItem,
  onAddPettyExpense,
  onDeletePettyExpense,
}) => {
  const [subTab, setSubTab] = useState<'payments' | 'work_items' | 'expenses'>('payments');
  const [workModalOpen, setWorkModalOpen] = useState(false);
  const [pettyModalOpen, setPettyModalOpen] = useState(false);
  const [confirmDeleteSite, setConfirmDeleteSite] = useState(false);

  const fin = useMemo(() => calculateSiteFinancials(site, data), [site, data]);

  const clientPayments = useMemo(
    () =>
      data.clientPayments
        .filter((p) => p.siteId === site.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.clientPayments, site.id]
  );

  const workItems = useMemo(
    () => data.workItems.filter((w) => w.siteId === site.id),
    [data.workItems, site.id]
  );

  const pettyExpenses = useMemo(
    () =>
      data.pettyExpenses
        .filter((e) => e.siteId === site.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.pettyExpenses, site.id]
  );

  const craftsmanExpensesList = useMemo(
    () =>
      data.craftsmanPayments
        .filter((p) => p.siteId === site.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.craftsmanPayments, site.id]
  );

  const materialExpensesList = useMemo(
    () =>
      data.materialInvoices
        .filter((m) => m.siteId === site.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.materialInvoices, site.id]
  );

  const isClientDeficit = fin.clientBalance < 0;

  return (
    <div className="space-y-5">
      {/* Top Bar Back & Quick Actions */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          كل المواقع
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onOpenQuickModal('client_payment', site.id)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wallet className="w-4 h-4 text-amber-400" />
            + دفعة عميل
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickModal('material_invoice', site.id)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-bold hover:bg-slate-50 whitespace-nowrap"
          >
            + خامات للموقع
          </button>
        </div>
      </div>

      {/* Project Info Card */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
          <div className="space-y-1">
            <h2 className="text-lg font-extrabold text-slate-900">{site.name}</h2>
            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 text-xs text-slate-600">
              <span className="font-semibold text-slate-900">{site.clientName}</span>
              <span aria-hidden="true">·</span>
              <span>{CONTRACT_TYPE_LABELS[site.contractType]}</span>
              {site.supervisionPercent && site.contractType === 'supervision' && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="font-mono-num">نسبة إشراف {site.supervisionPercent}%</span>
                </>
              )}
              <span aria-hidden="true">·</span>
              <span>تاريخ البدء {formatDateAr(site.startDate)}</span>
            </div>
            {site.address && (
              <p className="text-xs text-slate-500 flex items-center gap-1.5 pt-0.5">
                <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                <span>{site.address}</span>
              </p>
            )}
          </div>

          {site.clientPhone && (
            <a
              href={`tel:${site.clientPhone}`}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center gap-2 self-start shrink-0"
            >
              <Phone className="w-4 h-4 text-emerald-700" />
              <span dir="ltr" className="font-mono-num">
                {site.clientPhone}
              </span>
            </a>
          )}
        </div>

        {/* Stage & Status Selectors */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              المرحلة الحالية للمشروع
            </label>
            <select
              value={site.stage}
              onChange={(e) => onUpdateSite(site.id, { stage: e.target.value as SiteStage })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {SITE_STAGE_ORDER.map((st) => (
                <option key={st} value={st}>
                  {SITE_STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-semibold text-slate-500 mb-1">
              حالة الموقع
            </label>
            <select
              value={site.status}
              onChange={(e) => onUpdateSite(site.id, { status: e.target.value as SiteStatus })}
              className="w-full min-h-[42px] px-3 rounded-xl border border-slate-200 bg-slate-50 text-xs font-bold text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {(Object.keys(SITE_STATUS_LABELS) as SiteStatus[]).map((st) => (
                <option key={st} value={st}>
                  {SITE_STATUS_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>
      </section>

      {/* Clear Financial Summary (Separating Client Balance, Expenses Breakdown, and Net Profitability) */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500">
            {site.contractType === 'supervision' ? 'أتعاب الإشراف المتفق عليها' : 'قيمة التعاقد / المقايسة'}
          </span>
          <div className="mt-1.5">
            <span dir="ltr" className="inline-block text-base sm:text-lg font-extrabold font-mono-num text-slate-900">
              {formatMoney(fin.agreedValue, data.currency)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            متبقي على التعاقد:{' '}
            <span dir="ltr" className="font-mono-num font-semibold">
              {formatMoney(fin.remainingOnContract, data.currency)}
            </span>
          </p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500">إجمالي المقبوض من العميل</span>
          <div className="mt-1.5">
            <span dir="ltr" className="inline-block text-base sm:text-lg font-extrabold font-mono-num text-emerald-700">
              {formatMoney(fin.totalClientPaid, data.currency)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">{clientPayments.length} دفعة مسجلة</p>
        </div>

        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-xs font-semibold text-slate-500">إجمالي مصروفات الموقع</span>
          <div className="mt-1.5">
            <span dir="ltr" className="inline-block text-base sm:text-lg font-extrabold font-mono-num text-slate-900">
              {formatMoney(fin.totalExpenses, data.currency)}
            </span>
          </div>
          <p className="mt-1.5 text-[11px] text-slate-500">
            صنايعية {formatMoney(fin.craftsmenPaid, '')} · خامات {formatMoney(fin.materialsTotal, '')} · نثريات{' '}
            {formatMoney(fin.pettyTotal, '')}
          </p>
        </div>

        <div
          className={`rounded-2xl p-4 border ${
            isClientDeficit
              ? 'bg-red-50 border-red-200 text-red-950'
              : 'bg-slate-900 border-slate-900 text-white'
          }`}
        >
          <span
            className={`text-xs font-semibold ${
              isClientDeficit ? 'text-red-800' : 'text-slate-300'
            }`}
          >
            {isClientDeficit ? 'رصيد العميل: مستحق على العميل' : 'رصيد العميل الحالي (فائض)'}
          </span>
          <div className="mt-1.5">
            <span
              dir="ltr"
              className={`inline-block text-base sm:text-lg font-extrabold font-mono-num ${
                isClientDeficit ? 'text-red-700' : 'text-amber-400'
              }`}
            >
              {formatMoney(Math.abs(fin.clientBalance), data.currency)}
            </span>
          </div>
          <p
            className={`mt-1.5 text-[11px] ${
              isClientDeficit ? 'text-red-800' : 'text-slate-300'
            }`}
          >
            صافي ربحية الموقع التقديرية:{' '}
            <span dir="ltr" className="font-mono-num font-bold">
              {formatMoney(fin.netProfitability, data.currency)}
            </span>
          </p>
        </div>
      </section>

      {/* Site Sub-Navigation Tabs */}
      <div className="flex items-center gap-1 p-1 bg-slate-200/70 rounded-xl overflow-x-auto no-scrollbar">
        <button
          type="button"
          onClick={() => setSubTab('payments')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            subTab === 'payments'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Wallet className="w-4 h-4" />
          دفعات العميل ({clientPayments.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('work_items')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            subTab === 'work_items'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <CheckSquare className="w-4 h-4" />
          بنود الأعمال والصور ({workItems.length})
        </button>

        <button
          type="button"
          onClick={() => setSubTab('expenses')}
          className={`min-h-[42px] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap transition-colors ${
            subTab === 'expenses'
              ? 'bg-white text-slate-900 shadow-sm'
              : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          <Receipt className="w-4 h-4" />
          تفاصيل المصروفات والنثريات
        </button>
      </div>

      {/* Sub-Tab 1: Client Payments Log */}
      {subTab === 'payments' && (
        <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
          <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between gap-2">
            <h3 className="text-sm font-bold text-slate-900">سجل دفعات العميل</h3>
            <button
              type="button"
              onClick={() => onOpenQuickModal('client_payment', site.id)}
              className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1"
            >
              <Plus className="w-3.5 h-3.5" />
              دفعة جديدة
            </button>
          </div>

          {clientPayments.length === 0 ? (
            <div className="p-8 text-center text-xs text-slate-500">
              لم يتم تسجيل أي دفعات من العميل لهذا الموقع حتى الآن.
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {clientPayments.map((p) => (
                <div
                  key={p.id}
                  className="px-4 py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 space-y-0.5">
                    <div className="flex flex-wrap items-center gap-2 text-xs">
                      <span className="font-bold text-slate-900">
                        {PAYMENT_METHOD_LABELS[p.method]}
                      </span>
                      <span className="text-slate-300" aria-hidden="true">
                        ·
                      </span>
                      <span className="text-slate-500 font-mono-num">
                        {formatDateAr(p.date)}
                      </span>
                    </div>
                    {p.notes && <p className="text-xs text-slate-600">{p.notes}</p>}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <span
                      dir="ltr"
                      className="text-sm font-extrabold font-mono-num text-emerald-700"
                    >
                      +{formatMoney(p.amount, data.currency)}
                    </span>
                    <button
                      type="button"
                      onClick={() => onDeleteClientPayment(p.id)}
                      aria-label="حذف الدفعة"
                      className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50 transition-colors"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Sub-Tab 2: Work Items Progress with Before/After Photos */}
      {subTab === 'work_items' && (
        <section className="space-y-3">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold text-slate-900">متابعة بنود الأعمال</h3>
            <button
              type="button"
              onClick={() => setWorkModalOpen(true)}
              className="min-h-[42px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5"
            >
              <Plus className="w-4 h-4 text-amber-400" />
              إضافة بند عمل
            </button>
          </div>

          {workItems.length === 0 ? (
            <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center text-xs text-slate-500">
              أضف بنود التشطيب أو المقاولات لمتابعة نسبة الإنجاز وإرفاق صور قبل وبعد التنفيذ.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-3.5">
              {workItems.map((item) => (
                <div
                  key={item.id}
                  className="bg-white border border-slate-200 rounded-2xl p-4 space-y-3"
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <span className="text-[11px] font-semibold text-amber-700">
                        {item.category}
                      </span>
                      <h4 className="text-sm font-bold text-slate-900 mt-0.5">{item.title}</h4>
                    </div>
                    <div className="flex items-center gap-1 shrink-0">
                      <span className="text-sm font-extrabold font-mono-num text-slate-900">
                        {item.progress}%
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeleteWorkItem(item.id)}
                        aria-label="حذف البند"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600 hover:bg-red-50"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>

                  {/* Interactive Completion Slider */}
                  <div className="space-y-1">
                    <input
                      type="range"
                      min={0}
                      max={100}
                      step={5}
                      value={item.progress}
                      onChange={(e) =>
                        onUpdateWorkItem(item.id, { progress: Number(e.target.value) })
                      }
                      className="w-full accent-amber-600 cursor-pointer"
                      aria-label={`نسبة إنجاز ${item.title}`}
                    />
                    <div className="flex justify-between text-[10px] text-slate-400 font-mono-num">
                      <span>0%</span>
                      <span>50%</span>
                      <span>100% مكتمل</span>
                    </div>
                  </div>

                  {item.notes && <p className="text-xs text-slate-600">{item.notes}</p>}

                  {/* Before / After Photos */}
                  <div className="grid grid-cols-2 gap-2.5 pt-2 border-t border-slate-100">
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                        صورة قبل التنفيذ
                      </span>
                      {item.beforePhoto ? (
                        <ResilientThumbnail
                          src={item.beforePhoto}
                          alt={`قبل - ${item.title}`}
                          caption="قبل التنفيذ"
                          className="h-28"
                        />
                      ) : (
                        <ImageAttachmentInput
                          label=""
                          value={item.beforePhoto}
                          onChange={(img) => onUpdateWorkItem(item.id, { beforePhoto: img })}
                          compact
                        />
                      )}
                    </div>
                    <div>
                      <span className="block text-[11px] font-semibold text-slate-500 mb-1">
                        صورة بعد التنفيذ
                      </span>
                      {item.afterPhoto ? (
                        <ResilientThumbnail
                          src={item.afterPhoto}
                          alt={`بعد - ${item.title}`}
                          caption="بعد التنفيذ"
                          className="h-28"
                        />
                      ) : (
                        <ImageAttachmentInput
                          label=""
                          value={item.afterPhoto}
                          onChange={(img) => onUpdateWorkItem(item.id, { afterPhoto: img })}
                          compact
                        />
                      )}
                    </div>
                  </div>
                </div>
              ))}
            </div>
          )}

          <NewWorkItemModal
            open={workModalOpen}
            onClose={() => setWorkModalOpen(false)}
            onSave={(payload) => onAddWorkItem({ ...payload, siteId: site.id })}
          />
        </section>
      )}

      {/* Sub-Tab 3: Site Expenses Breakdown (Craftsmen + Materials + Petty Cash) */}
      {subTab === 'expenses' && (
        <section className="space-y-4">
          {/* Petty Cash Section */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <div>
                <h3 className="text-sm font-bold text-slate-900">النثريات ومصروفات الموقع</h3>
                <p className="text-[11px] text-slate-500">
                  نقل، مشال، رفع مخلفات، إكراميات ومصروفات يومية
                </p>
              </div>
              <button
                type="button"
                onClick={() => setPettyModalOpen(true)}
                className="min-h-[40px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1"
              >
                <Plus className="w-3.5 h-3.5" />
                إضافة نثريات
              </button>
            </div>
            {pettyExpenses.length === 0 ? (
              <div className="p-6 text-center text-xs text-slate-500">
                لا توجد مصروفات نثرية مسجلة لهذا الموقع.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {pettyExpenses.map((e) => (
                  <div key={e.id} className="px-4 py-3 flex items-center justify-between gap-3">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{e.description}</p>
                      <span className="text-[11px] text-slate-500 font-mono-num">
                        {formatDateAr(e.date)}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <span dir="ltr" className="text-xs font-bold font-mono-num text-slate-900">
                        {formatMoney(e.amount, data.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeletePettyExpense(e.id)}
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600"
                        aria-label="حذف المصروف"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Craftsmen Payments for this Site */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900 flex items-center gap-1.5">
                <Wrench className="w-4 h-4 text-amber-600" />
                مدفوعات الصوانعية بالموقع ({craftsmanExpensesList.length})
              </h3>
              <span dir="ltr" className="text-xs font-bold font-mono-num text-slate-900">
                {formatMoney(fin.craftsmenPaid, data.currency)}
              </span>
            </div>
            {craftsmanExpensesList.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                لا توجد دفعات صوانعية مسجلة لهذا الموقع.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {craftsmanExpensesList.map((cp) => {
                  const cr = data.craftsmen.find((c) => c.id === cp.craftsmanId);
                  return (
                    <div key={cp.id} className="px-4 py-3 flex items-center justify-between gap-2">
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {cr?.name ?? 'صنايعي'} ·{' '}
                          <span className="font-normal text-slate-600">{cp.itemDescription}</span>
                        </p>
                        <span className="text-[11px] text-slate-500 font-mono-num">
                          {formatDateAr(cp.date)}
                        </span>
                      </div>
                      <span dir="ltr" className="text-xs font-bold font-mono-num text-slate-900">
                        {formatMoney(cp.amount, data.currency)}
                      </span>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* Materials Invoices for this Site */}
          <div className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
            <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-bold text-slate-900">
                فواتير الخامات بالموقع ({materialExpensesList.length})
              </h3>
              <span dir="ltr" className="text-xs font-bold font-mono-num text-slate-900">
                {formatMoney(fin.materialsTotal, data.currency)}
              </span>
            </div>
            {materialExpensesList.length === 0 ? (
              <div className="p-5 text-center text-xs text-slate-500">
                لا توجد فواتير خامات مسجلة لهذا الموقع.
              </div>
            ) : (
              <div className="divide-y divide-slate-100">
                {materialExpensesList.map((m) => (
                  <div key={m.id} className="px-4 py-3 flex items-center justify-between gap-2">
                    <div>
                      <p className="text-xs font-bold text-slate-900">{m.itemName}</p>
                      <span className="text-[11px] text-slate-500">
                        {m.quantity} {m.unit} × {formatMoney(m.unitPrice, '')} · {m.supplierName} ·{' '}
                        {formatDateAr(m.date)}
                      </span>
                    </div>
                    <span dir="ltr" className="text-xs font-bold font-mono-num text-slate-900">
                      {formatMoney(m.totalCost, data.currency)}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          <NewPettyExpenseModal
            open={pettyModalOpen}
            onClose={() => setPettyModalOpen(false)}
            currency={data.currency}
            onSave={(payload) => onAddPettyExpense({ ...payload, siteId: site.id })}
          />
        </section>
      )}

      {/* Delete Site Section */}
      <div className="pt-2 flex justify-end">
        {confirmDeleteSite ? (
          <div className="p-3 rounded-xl border border-red-200 bg-red-50 flex flex-wrap items-center gap-3">
            <span className="text-xs font-semibold text-red-900">
              هل أنت متأكد من حذف هذا الموقع وكل دفعاته؟
            </span>
            <button
              type="button"
              onClick={() => onDeleteSite(site.id)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold"
            >
              تأكيد الحذف
            </button>
            <button
              type="button"
              onClick={() => setConfirmDeleteSite(false)}
              className="min-h-[38px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700"
            >
              تراجع
            </button>
          </div>
        ) : (
          <button
            type="button"
            onClick={() => setConfirmDeleteSite(true)}
            className="min-h-[40px] px-3 py-1.5 rounded-xl text-xs font-semibold text-red-700 hover:bg-red-50 flex items-center gap-1.5"
          >
            <Trash2 className="w-3.5 h-3.5" />
            حذف ملف الموقع
          </button>
        )}
      </div>
    </div>
  );
};

const NewWorkItemModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: (payload: {
    title: string;
    category: WorkCategory;
    progress: number;
    notes?: string;
    beforePhoto?: string;
    afterPhoto?: string;
  }) => void;
}> = ({ open, onClose, onSave }) => {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<WorkCategory>('محارة');
  const [progress, setProgress] = useState(0);
  const [notes, setNotes] = useState('');
  const [beforePhoto, setBeforePhoto] = useState<string | undefined>(undefined);
  const [afterPhoto, setAfterPhoto] = useState<string | undefined>(undefined);

  React.useEffect(() => {
    if (open) {
      setTitle('');
      setCategory('محارة');
      setProgress(0);
      setNotes('');
      setBeforePhoto(undefined);
      setAfterPhoto(undefined);
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    onSave({
      title: title.trim(),
      category,
      progress,
      notes: notes.trim() || undefined,
      beforePhoto,
      afterPhoto,
    });
    onClose();
  };

  return (
    <ModalSheet open={open} onClose={onClose} title="إضافة بند عمل للموقع">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">عنوان البند</label>
          <input
            type="text"
            placeholder="مثال: تركيب سيراميك الحمامات والمطبخ"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التصنيف</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value as WorkCategory)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
            >
              {WORK_CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              نسبة الإنجاز ({progress}%)
            </label>
            <input
              type="range"
              min={0}
              max={100}
              step={5}
              value={progress}
              onChange={(e) => setProgress(Number(e.target.value))}
              className="w-full mt-3 accent-amber-600"
            />
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">ملاحظات هندسية</label>
          <input
            type="text"
            placeholder="ملاحظات الاستلام أو التعديلات"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
          />
        </div>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <ImageAttachmentInput
            label="صورة قبل التنفيذ (اختياري)"
            value={beforePhoto}
            onChange={setBeforePhoto}
            compact
          />
          <ImageAttachmentInput
            label="صورة بعد التنفيذ (اختياري)"
            value={afterPhoto}
            onChange={setAfterPhoto}
            compact
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800"
        >
          حفظ البند
        </button>
      </form>
    </ModalSheet>
  );
};

const NewPettyExpenseModal: React.FC<{
  open: boolean;
  onClose: () => void;
  currency: string;
  onSave: (payload: { date: string; description: string; amount: number }) => void;
}> = ({ open, onClose, currency, onSave }) => {
  const [description, setDescription] = useState('');
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());

  React.useEffect(() => {
    if (open) {
      setDescription('');
      setAmount('');
      setDate(getTodayISO());
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!description.trim() || !Number.isFinite(num) || num <= 0) return;
    onSave({ date, description: description.trim(), amount: num });
    onClose();
  };

  return (
    <ModalSheet open={open} onClose={onClose} title="تسجيل نثريات ومصروف موقع">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">البيان</label>
          <input
            type="text"
            placeholder="مثال: نقل مخلفات أو مشال خامات"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              المبلغ ({currency})
            </label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
              required
            />
          </div>
        </div>
        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800"
        >
          حفظ المصروف
        </button>
      </form>
    </ModalSheet>
  );
};
