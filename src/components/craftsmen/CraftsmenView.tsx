import React, { useMemo, useState } from 'react';
import {
  ArrowRight,
  Calculator,
  Hammer,
  Phone,
  Plus,
  Search,
  Star,
  Trash2,
  Wallet,
} from 'lucide-react';
import {
  AppData,
  BILLING_MODE_LABELS,
  BillingMode,
  CRAFTSMAN_TRADES,
  Craftsman,
  CraftsmanTrade,
  PAYMENT_METHOD_LABELS,
} from '../../types';
import {
  calculateAssignmentEarned,
  calculateCraftsmanSummary,
} from '../../utils/calculations';
import { formatDateAr, formatMoney, formatQty, getTodayISO } from '../../utils/formatters';
import { ModalSheet } from '../common/ModalSheet';
import { ResilientThumbnail } from '../common/ImageAttachmentInput';
import { QuickModalType } from '../modals/QuickActionModals';

interface CraftsmenViewProps {
  data: AppData;
  selectedCraftsmanId: string | null;
  onSelectCraftsman: (id: string | null) => void;
  onOpenQuickModal: (modal: QuickModalType, siteId?: string, craftsmanId?: string) => void;
  onAddCraftsman: (payload: Omit<Craftsman, 'id'>) => void;
  onUpdateCraftsman: (id: string, patch: Partial<Craftsman>) => void;
  onAddAssignment: (payload: {
    craftsmanId: string;
    siteId: string;
    description: string;
    billingMode: BillingMode;
    quantity?: number;
    unitLabel?: string;
    unitRate?: number;
    lumpSumAmount?: number;
    completionPercent?: number;
    days?: number;
    dailyRate?: number;
    date: string;
  }) => void;
  onDeleteAssignment: (id: string) => void;
  onDeletePayment: (id: string) => void;
}

export const CraftsmenView: React.FC<CraftsmenViewProps> = ({
  data,
  selectedCraftsmanId,
  onSelectCraftsman,
  onOpenQuickModal,
  onAddCraftsman,
  onUpdateCraftsman,
  onAddAssignment,
  onDeleteAssignment,
  onDeletePayment,
}) => {
  const [search, setSearch] = useState('');
  const [tradeFilter, setTradeFilter] = useState<'all' | CraftsmanTrade>('all');
  const [newCraftsmanOpen, setNewCraftsmanOpen] = useState(false);

  const selectedCraftsman = useMemo(
    () => data.craftsmen.find((c) => c.id === selectedCraftsmanId) ?? null,
    [data.craftsmen, selectedCraftsmanId]
  );

  const filteredCraftsmen = useMemo(() => {
    const q = search.trim().toLowerCase();
    return data.craftsmen.filter((c) => {
      if (tradeFilter !== 'all' && c.trade !== tradeFilter) return false;
      if (!q) return true;
      return (
        c.name.toLowerCase().includes(q) ||
        c.trade.toLowerCase().includes(q) ||
        c.phone.includes(q)
      );
    });
  }, [data.craftsmen, search, tradeFilter]);

  if (selectedCraftsman) {
    return (
      <CraftsmanDetailPanel
        craftsman={selectedCraftsman}
        data={data}
        onBack={() => onSelectCraftsman(null)}
        onOpenQuickModal={onOpenQuickModal}
        onUpdateCraftsman={onUpdateCraftsman}
        onAddAssignment={onAddAssignment}
        onDeleteAssignment={onDeleteAssignment}
        onDeletePayment={onDeletePayment}
      />
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h2 className="text-lg font-bold text-slate-900">الصوانعية والمقاولين</h2>
          <p className="text-xs text-slate-500">
            دليل الصنايعية، حسابات التمتير والمقطوعية واليوميات، والعُهد لكل موقع
          </p>
        </div>
        <div className="flex items-center gap-2 self-start sm:self-auto">
          <button
            type="button"
            onClick={() => onOpenQuickModal('craftsman_payment')}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-bold hover:bg-slate-50 whitespace-nowrap"
          >
            + صرف دفعة / عُهدة
          </button>
          <button
            type="button"
            onClick={() => setNewCraftsmanOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Plus className="w-4 h-4 text-amber-400" />
            إضافة صنايعي
          </button>
        </div>
      </div>

      {/* Search & Trade Filter */}
      <div className="flex flex-col sm:flex-row gap-2.5">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-slate-400 absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="search"
            placeholder="بحث بالاسم أو التخصص أو رقم الهاتف..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full min-h-[44px] pr-10 pl-3 rounded-xl border border-slate-200 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        <select
          value={tradeFilter}
          onChange={(e) => setTradeFilter(e.target.value as 'all' | CraftsmanTrade)}
          className="min-h-[44px] px-3 rounded-xl border border-slate-200 bg-white text-xs font-bold text-slate-800 focus:border-amber-600 focus:outline-none"
        >
          <option value="all">جميع التخصصات</option>
          {CRAFTSMAN_TRADES.map((t) => (
            <option key={t} value={t}>
              {t}
            </option>
          ))}
        </select>
      </div>

      {/* Directory List */}
      {filteredCraftsmen.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
          <Hammer className="w-8 h-8 text-slate-300 mx-auto" />
          <p className="text-sm font-semibold text-slate-700">لا يوجد صوانعية مطابقون</p>
          <button
            type="button"
            onClick={() => setNewCraftsmanOpen(true)}
            className="min-h-[44px] px-4 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold inline-flex items-center gap-1.5"
          >
            <Plus className="w-4 h-4" />
            إضافة صنايعي للدليل
          </button>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filteredCraftsmen.map((cr) => {
            const summary = calculateCraftsmanSummary(cr.id, data);
            const hasBalanceDue = summary.remainingBalance > 0;
            const isOverpaid = summary.remainingBalance < 0;

            return (
              <div
                key={cr.id}
                onClick={() => onSelectCraftsman(cr.id)}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') onSelectCraftsman(cr.id);
                }}
                className="bg-white border border-slate-200 hover:border-slate-300 rounded-2xl p-4 cursor-pointer transition-colors flex flex-col justify-between gap-3"
              >
                <div className="space-y-1.5">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-sm font-bold text-slate-900">{cr.name}</h3>
                      <div className="text-xs text-slate-500 flex items-center gap-2 mt-0.5">
                        <span className="font-semibold text-amber-700">{cr.trade}</span>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-mono-num">
                          {cr.phone || 'بدون رقم'}
                        </span>
                      </div>
                    </div>
                    {cr.phone && (
                      <a
                        href={`tel:${cr.phone}`}
                        onClick={(e) => e.stopPropagation()}
                        aria-label={`اتصال بـ ${cr.name}`}
                        className="min-h-[40px] min-w-[40px] rounded-xl bg-slate-100 hover:bg-slate-200 flex items-center justify-center text-slate-700 shrink-0"
                      >
                        <Phone className="w-4 h-4" />
                      </a>
                    )}
                  </div>

                  {/* Quality & Punctuality Ratings */}
                  <div className="flex items-center gap-3 text-[11px] text-slate-600 pt-1">
                    <span className="inline-flex items-center gap-1">
                      <Star className="w-3.5 h-3.5 text-amber-500 fill-amber-500" />
                      الجودة: <strong className="font-mono-num">{cr.qualityRating}/5</strong>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      الالتزام: <strong className="font-mono-num">{cr.punctualityRating}/5</strong>
                    </span>
                  </div>
                </div>

                <div className="pt-3 border-t border-slate-100 grid grid-cols-3 gap-2 text-xs">
                  <div>
                    <span className="block text-[11px] text-slate-500">الأعمال</span>
                    <span dir="ltr" className="inline-block font-mono-num font-bold text-slate-900">
                      {formatMoney(summary.totalEarned, '')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">المدفوع</span>
                    <span dir="ltr" className="inline-block font-mono-num font-bold text-slate-900">
                      {formatMoney(summary.totalPaid, '')}
                    </span>
                  </div>
                  <div>
                    <span className="block text-[11px] text-slate-500">
                      {hasBalanceDue
                        ? 'مستحق له'
                        : isOverpaid
                        ? 'عُهدة زائدة'
                        : 'المتبقي'}
                    </span>
                    <span
                      dir="ltr"
                      className={`inline-block font-mono-num font-bold ${
                        hasBalanceDue
                          ? 'text-amber-700'
                          : isOverpaid
                          ? 'text-red-700'
                          : 'text-emerald-700'
                      }`}
                    >
                      {formatMoney(Math.abs(summary.remainingBalance), '')}
                    </span>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <NewCraftsmanModal
        open={newCraftsmanOpen}
        onClose={() => setNewCraftsmanOpen(false)}
        onSave={onAddCraftsman}
      />
    </div>
  );
};

/* Detailed Craftsman Profile & Per-Site Accounts */
const CraftsmanDetailPanel: React.FC<{
  craftsman: Craftsman;
  data: AppData;
  onBack: () => void;
  onOpenQuickModal: (modal: QuickModalType, siteId?: string, craftsmanId?: string) => void;
  onUpdateCraftsman: (id: string, patch: Partial<Craftsman>) => void;
  onAddAssignment: CraftsmenViewProps['onAddAssignment'];
  onDeleteAssignment: (id: string) => void;
  onDeletePayment: (id: string) => void;
}> = ({
  craftsman,
  data,
  onBack,
  onOpenQuickModal,
  onUpdateCraftsman,
  onAddAssignment,
  onDeleteAssignment,
  onDeletePayment,
}) => {
  const [assignmentModalOpen, setAssignmentModalOpen] = useState(false);

  const summary = useMemo(
    () => calculateCraftsmanSummary(craftsman.id, data),
    [craftsman.id, data]
  );

  const payments = useMemo(
    () =>
      data.craftsmanPayments
        .filter((p) => p.craftsmanId === craftsman.id)
        .sort((a, b) => b.date.localeCompare(a.date)),
    [data.craftsmanPayments, craftsman.id]
  );

  return (
    <div className="space-y-5">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <button
          type="button"
          onClick={onBack}
          className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-2"
        >
          <ArrowRight className="w-4 h-4" />
          دليل الصوانعية
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => setAssignmentModalOpen(true)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-white text-slate-900 text-xs font-bold hover:bg-slate-50 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Calculator className="w-4 h-4 text-amber-600" />
            + إضافة مقايسة / تمتير
          </button>
          <button
            type="button"
            onClick={() => onOpenQuickModal('craftsman_payment', undefined, craftsman.id)}
            className="min-h-[44px] px-3.5 py-2 rounded-xl bg-slate-900 text-white text-xs font-bold hover:bg-slate-800 flex items-center gap-1.5 whitespace-nowrap"
          >
            <Wallet className="w-4 h-4 text-amber-400" />
            + صرف دفعة / عُهدة
          </button>
        </div>
      </div>

      {/* Craftsman Profile Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-4 sm:p-5 space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="text-lg font-extrabold text-slate-900">{craftsman.name}</h2>
            <p className="text-xs text-slate-600 mt-0.5">
              التخصص: <strong className="text-amber-700">{craftsman.trade}</strong>
              {craftsman.notes && ` · ${craftsman.notes}`}
            </p>
          </div>
          {craftsman.phone && (
            <a
              href={`tel:${craftsman.phone}`}
              className="min-h-[44px] px-3.5 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-bold text-slate-800 inline-flex items-center gap-2 self-start"
            >
              <Phone className="w-4 h-4 text-emerald-700" />
              <span dir="ltr" className="font-mono-num">
                {craftsman.phone}
              </span>
            </a>
          )}
        </div>

        {/* Interactive Quality & Punctuality Ratings */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-3 border-t border-slate-100">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">تقييم جودة التنفيذ</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => onUpdateCraftsman(craftsman.id, { qualityRating: star })}
                  aria-label={`تقييم الجودة ${star} من 5`}
                  className="p-1"
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= craftsman.qualityRating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold text-slate-600">تقييم الالتزام بالمواعيد</span>
            <div className="flex items-center gap-1">
              {[1, 2, 3, 4, 5].map((star) => (
                <button
                  key={star}
                  type="button"
                  onClick={() => onUpdateCraftsman(craftsman.id, { punctualityRating: star })}
                  aria-label={`تقييم الالتزام ${star} من 5`}
                  className="p-1"
                >
                  <Star
                    className={`w-4 h-4 ${
                      star <= craftsman.punctualityRating
                        ? 'text-amber-500 fill-amber-500'
                        : 'text-slate-300'
                    }`}
                  />
                </button>
              ))}
            </div>
          </div>
        </div>
      </section>

      {/* Overall Craftsman Totals */}
      <section className="grid grid-cols-3 gap-3">
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            إجمالي الأعمال المنجزة
          </span>
          <div className="mt-1.5">
            <span dir="ltr" className="inline-block text-sm sm:text-lg font-extrabold font-mono-num text-slate-900">
              {formatMoney(summary.totalEarned, data.currency)}
            </span>
          </div>
        </div>
        <div className="bg-white border border-slate-200 rounded-2xl p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-500">
            إجمالي المدفوع والعُهد
          </span>
          <div className="mt-1.5">
            <span dir="ltr" className="inline-block text-sm sm:text-lg font-extrabold font-mono-num text-slate-900">
              {formatMoney(summary.totalPaid, data.currency)}
            </span>
          </div>
        </div>
        <div className="bg-slate-900 text-white border border-slate-900 rounded-2xl p-4">
          <span className="text-[11px] sm:text-xs font-semibold text-slate-300">
            {summary.remainingBalance > 0
              ? 'الرصيد المتبقي (مستحق له)'
              : summary.remainingBalance < 0
              ? 'عُهدة زائدة على الصنايعي'
              : 'الحساب مسدد بالكامل'}
          </span>
          <div className="mt-1.5">
            <span
              dir="ltr"
              className={`inline-block text-sm sm:text-lg font-extrabold font-mono-num ${
                summary.remainingBalance > 0
                  ? 'text-amber-400'
                  : summary.remainingBalance < 0
                  ? 'text-red-400'
                  : 'text-emerald-400'
              }`}
            >
              {formatMoney(Math.abs(summary.remainingBalance), data.currency)}
            </span>
          </div>
        </div>
      </section>

      {/* Per-Site Breakdown & Measurements */}
      <section className="space-y-3">
        <h3 className="text-sm font-bold text-slate-900">
          الحساب التفصيلي والمقايسات حسب الموقع ({summary.siteAccounts.length})
        </h3>

        {summary.siteAccounts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-6 text-center text-xs text-slate-500">
            لا توجد مقايسات أو دفعات مسجلة لهذا الصنايعي حتى الآن.
          </div>
        ) : (
          <div className="space-y-3">
            {summary.siteAccounts.map((acc) => (
              <div
                key={acc.siteId}
                className="bg-white border border-slate-200 rounded-2xl overflow-hidden"
              >
                <div className="px-4 py-3.5 bg-slate-50 border-b border-slate-200 flex flex-wrap items-center justify-between gap-2">
                  <h4 className="text-sm font-bold text-slate-900">{acc.siteName}</h4>
                  <div className="flex flex-wrap items-center gap-3 text-xs">
                    <span>
                      المستحق:{' '}
                      <strong dir="ltr" className="font-mono-num text-slate-900">
                        {formatMoney(acc.earned, '')}
                      </strong>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      المدفوع:{' '}
                      <strong dir="ltr" className="font-mono-num text-slate-900">
                        {formatMoney(acc.paid, '')}
                      </strong>
                    </span>
                    <span className="text-slate-300" aria-hidden="true">
                      ·
                    </span>
                    <span>
                      المتبقي:{' '}
                      <strong
                        dir="ltr"
                        className={`font-mono-num ${
                          acc.remaining > 0
                            ? 'text-amber-700'
                            : acc.remaining < 0
                            ? 'text-red-700'
                            : 'text-emerald-700'
                        }`}
                      >
                        {formatMoney(acc.remaining, data.currency)}
                      </strong>
                    </span>
                  </div>
                </div>

                {acc.assignments.length > 0 && (
                  <div className="divide-y divide-slate-100">
                    {acc.assignments.map((a) => {
                      const earned = calculateAssignmentEarned(a);
                      return (
                        <div
                          key={a.id}
                          className="px-4 py-3 flex items-center justify-between gap-3"
                        >
                          <div className="min-w-0">
                            <p className="text-xs font-bold text-slate-900">{a.description}</p>
                            <p className="text-[11px] text-slate-500 mt-0.5">
                              {BILLING_MODE_LABELS[a.billingMode]}
                              {a.billingMode === 'meter' &&
                                ` · ${formatQty(a.quantity ?? 0)} ${a.unitLabel ?? 'م²'} × ${formatMoney(
                                  a.unitRate ?? 0,
                                  ''
                                )}`}
                              {a.billingMode === 'daily' &&
                                ` · ${formatQty(a.days ?? 0)} يوم × ${formatMoney(
                                  a.dailyRate ?? 0,
                                  ''
                                )}`}
                              {a.billingMode === 'lump_sum' &&
                                ` · إجمالي ${formatMoney(a.lumpSumAmount ?? 0, '')} (إنجاز ${
                                  a.completionPercent ?? 100
                                }%)`}
                            </p>
                          </div>
                          <div className="flex items-center gap-2 shrink-0">
                            <span
                              dir="ltr"
                              className="text-xs font-extrabold font-mono-num text-slate-900"
                            >
                              {formatMoney(earned, data.currency)}
                            </span>
                            <button
                              type="button"
                              onClick={() => onDeleteAssignment(a.id)}
                              aria-label="حذف المقايسة"
                              className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Advances & Payments Log */}
      <section className="bg-white border border-slate-200 rounded-2xl overflow-hidden">
        <div className="px-4 py-3.5 border-b border-slate-100 flex items-center justify-between">
          <h3 className="text-sm font-bold text-slate-900">
            سجل الدفعات والعُهد ({payments.length})
          </h3>
          <button
            type="button"
            onClick={() => onOpenQuickModal('craftsman_payment', undefined, craftsman.id)}
            className="min-h-[38px] px-3 py-1.5 rounded-xl bg-slate-900 text-white text-xs font-bold"
          >
            + دفعة جديدة
          </button>
        </div>

        {payments.length === 0 ? (
          <div className="p-6 text-center text-xs text-slate-500">
            لا توجد دفعات مصروفة لهذا الصنايعي حتى الآن.
          </div>
        ) : (
          <div className="divide-y divide-slate-100">
            {payments.map((p) => {
              const siteName = data.sites.find((s) => s.id === p.siteId)?.name ?? 'موقع';
              return (
                <div key={p.id} className="px-4 py-3.5 space-y-2">
                  <div className="flex items-center justify-between gap-3">
                    <div className="min-w-0">
                      <p className="text-xs font-bold text-slate-900">{p.itemDescription}</p>
                      <p className="text-[11px] text-slate-500 mt-0.5">
                        {siteName} · {PAYMENT_METHOD_LABELS[p.method]} ·{' '}
                        <span className="font-mono-num">{formatDateAr(p.date)}</span>
                      </p>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span
                        dir="ltr"
                        className="text-xs sm:text-sm font-extrabold font-mono-num text-slate-900"
                      >
                        {formatMoney(p.amount, data.currency)}
                      </span>
                      <button
                        type="button"
                        onClick={() => onDeletePayment(p.id)}
                        aria-label="حذف الدفعة"
                        className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg text-slate-400 hover:text-red-600"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                  {p.receiptPhoto && (
                    <div className="max-w-[200px]">
                      <ResilientThumbnail
                        src={p.receiptPhoto}
                        alt={`إيصال ${p.itemDescription}`}
                        caption="صورة إيصال الاستلام"
                        className="h-24"
                      />
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>

      <NewAssignmentModal
        open={assignmentModalOpen}
        onClose={() => setAssignmentModalOpen(false)}
        craftsmanId={craftsman.id}
        data={data}
        onSave={onAddAssignment}
      />
    </div>
  );
};

/* New Craftsman Modal */
const NewCraftsmanModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: (payload: Omit<Craftsman, 'id'>) => void;
}> = ({ open, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [trade, setTrade] = useState<CraftsmanTrade>('سباك');
  const [phone, setPhone] = useState('');
  const [qualityRating, setQualityRating] = useState(5);
  const [punctualityRating, setPunctualityRating] = useState(4);
  const [notes, setNotes] = useState('');

  React.useEffect(() => {
    if (open) {
      setName('');
      setTrade('سباك');
      setPhone('');
      setQualityRating(5);
      setPunctualityRating(4);
      setNotes('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) return;
    onSave({
      name: name.trim(),
      trade,
      phone: phone.trim(),
      qualityRating,
      punctualityRating,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <ModalSheet open={open} onClose={onClose} title="إضافة صنايعي / مقاول جديد">
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">الاسم</label>
          <input
            type="text"
            placeholder="مثال: الأسطى محمود النجار"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
            required
          />
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التخصص</label>
            <select
              value={trade}
              onChange={(e) => setTrade(e.target.value as CraftsmanTrade)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900"
            >
              {CRAFTSMAN_TRADES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">رقم الهاتف</label>
            <input
              type="tel"
              dir="ltr"
              placeholder="01000000000"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-right font-mono-num text-slate-900"
            />
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              تقييم الجودة (1-5)
            </label>
            <select
              value={qualityRating}
              onChange={(e) => setQualityRating(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              الالتزام بالمواعيد (1-5)
            </label>
            <select
              value={punctualityRating}
              onChange={(e) => setPunctualityRating(Number(e.target.value))}
              className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
            >
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </div>
        </div>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">ملاحظات</label>
          <input
            type="text"
            placeholder="ملاحظات عن مستوى التشطيب أو الاتفاق"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900"
          />
        </div>
        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800"
        >
          حفظ في الدليل
        </button>
      </form>
    </ModalSheet>
  );
};

/* Assignment / Measurement Modal (Supports Meter, Lump Sum, and Daily Rate) */
const NewAssignmentModal: React.FC<{
  open: boolean;
  onClose: () => void;
  craftsmanId: string;
  data: AppData;
  onSave: CraftsmenViewProps['onAddAssignment'];
}> = ({ open, onClose, craftsmanId, data, onSave }) => {
  const [siteId, setSiteId] = useState(data.sites[0]?.id ?? '');
  const [description, setDescription] = useState('');
  const [billingMode, setBillingMode] = useState<BillingMode>('meter');
  const [quantity, setQuantity] = useState('');
  const [unitLabel, setUnitLabel] = useState('م²');
  const [unitRate, setUnitRate] = useState('');
  const [lumpSumAmount, setLumpSumAmount] = useState('');
  const [completionPercent, setCompletionPercent] = useState('100');
  const [days, setDays] = useState('');
  const [dailyRate, setDailyRate] = useState('');
  const [date, setDate] = useState(getTodayISO());

  React.useEffect(() => {
    if (open) {
      setSiteId(data.sites[0]?.id ?? '');
      setDescription('');
      setBillingMode('meter');
      setQuantity('');
      setUnitLabel('م²');
      setUnitRate('');
      setLumpSumAmount('');
      setCompletionPercent('100');
      setDays('');
      setDailyRate('');
      setDate(getTodayISO());
    }
  }, [open, data.sites]);

  const computedTotal = useMemo(() => {
    if (billingMode === 'meter') {
      return (parseFloat(quantity) || 0) * (parseFloat(unitRate) || 0);
    }
    if (billingMode === 'daily') {
      return (parseFloat(days) || 0) * (parseFloat(dailyRate) || 0);
    }
    return (parseFloat(lumpSumAmount) || 0) * ((parseFloat(completionPercent) || 0) / 100);
  }, [billingMode, quantity, unitRate, days, dailyRate, lumpSumAmount, completionPercent]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId || !description.trim() || computedTotal <= 0) return;
    onSave({
      craftsmanId,
      siteId,
      description: description.trim(),
      billingMode,
      quantity: billingMode === 'meter' ? parseFloat(quantity) || 0 : undefined,
      unitLabel: billingMode === 'meter' ? unitLabel : undefined,
      unitRate: billingMode === 'meter' ? parseFloat(unitRate) || 0 : undefined,
      lumpSumAmount: billingMode === 'lump_sum' ? parseFloat(lumpSumAmount) || 0 : undefined,
      completionPercent:
        billingMode === 'lump_sum' ? parseFloat(completionPercent) || 100 : undefined,
      days: billingMode === 'daily' ? parseFloat(days) || 0 : undefined,
      dailyRate: billingMode === 'daily' ? parseFloat(dailyRate) || 0 : undefined,
      date,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="إضافة حساب عمل / مقايسة"
      subtitle="اختر طريقة المحاسبة (بالمتر/الكمية، مقطوعية، أو يومية)"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">الموقع</label>
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm"
          >
            {data.sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">وصف العمل</label>
          <input
            type="text"
            placeholder="مثال: تركيب بورسلين الريسبشن أو يوميات تكسير"
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            نظام الحساب
          </label>
          <div className="grid grid-cols-3 gap-2">
            {(Object.keys(BILLING_MODE_LABELS) as BillingMode[]).map((mode) => (
              <button
                key={mode}
                type="button"
                onClick={() => setBillingMode(mode)}
                className={`min-h-[44px] px-2 py-2 rounded-xl border text-xs font-bold transition-colors ${
                  billingMode === mode
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {BILLING_MODE_LABELS[mode]}
              </button>
            ))}
          </div>
        </div>

        {billingMode === 'meter' && (
          <div className="grid grid-cols-3 gap-2.5">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">الكمية</label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">الوحدة</label>
              <select
                value={unitLabel}
                onChange={(e) => setUnitLabel(e.target.value)}
                className="w-full min-h-[46px] px-2 rounded-xl border border-slate-300 bg-white text-sm"
              >
                <option value="م²">م²</option>
                <option value="م.ط">م.ط</option>
                <option value="نقطة">نقطة</option>
                <option value="وحدة">وحدة</option>
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                سعر الوحدة
              </label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={unitRate}
                onChange={(e) => setUnitRate(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
          </div>
        )}

        {billingMode === 'lump_sum' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                قيمة المقطوعية المتفق عليها
              </label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={lumpSumAmount}
                onChange={(e) => setLumpSumAmount(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                نسبة الإنجاز المستحقة (%)
              </label>
              <input
                type="number"
                min={0}
                max={100}
                step={5}
                value={completionPercent}
                onChange={(e) => setCompletionPercent(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
          </div>
        )}

        {billingMode === 'daily' && (
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                عدد الأيام
              </label>
              <input
                type="number"
                step="0.5"
                inputMode="decimal"
                placeholder="0.00"
                value={days}
                onChange={(e) => setDays(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                قيمة اليومية
              </label>
              <input
                type="number"
                step="0.01"
                inputMode="decimal"
                placeholder="0.00"
                value={dailyRate}
                onChange={(e) => setDailyRate(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num"
                required
              />
            </div>
          </div>
        )}

        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-100 border border-slate-200">
          <span className="text-xs font-semibold text-slate-700">المستحق المحسوب للأعمال</span>
          <span dir="ltr" className="text-base font-extrabold font-mono-num text-slate-900">
            {formatMoney(computedTotal, data.currency)}
          </span>
        </div>

        <button
          type="submit"
          className="w-full min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800"
        >
          حفظ في حساب الصنايعي
        </button>
      </form>
    </ModalSheet>
  );
};
