import React, { useMemo, useState } from 'react';
import { AlertTriangle, CheckCircle2, TrendingDown } from 'lucide-react';
import { ModalSheet } from '../common/ModalSheet';
import { ImageAttachmentInput } from '../common/ImageAttachmentInput';
import {
  AppData,
  CONTRACT_TYPE_LABELS,
  ContractType,
  MATERIAL_PAYMENT_LABELS,
  MATERIAL_UNITS,
  MaterialPaymentStatus,
  MaterialUnit,
  PAYMENT_METHOD_LABELS,
  PaymentMethod,
  SITE_STAGE_LABELS,
  SITE_STAGE_ORDER,
  SiteStage,
  WORK_CATEGORIES,
  WorkCategory,
} from '../../types';
import { findPreviousMaterialComparison } from '../../utils/calculations';
import { formatDateAr, formatMoney, getTodayISO } from '../../utils/formatters';

export type QuickModalType =
  | null
  | 'client_payment'
  | 'craftsman_payment'
  | 'material_invoice'
  | 'new_site';

interface QuickActionModalsProps {
  activeModal: QuickModalType;
  onClose: () => void;
  data: AppData;
  defaultSiteId?: string;
  defaultCraftsmanId?: string;
  onAddClientPayment: (payload: {
    siteId: string;
    date: string;
    amount: number;
    method: PaymentMethod;
    notes?: string;
  }) => void;
  onAddCraftsmanPayment: (payload: {
    craftsmanId: string;
    siteId: string;
    date: string;
    itemDescription: string;
    amount: number;
    method: PaymentMethod;
    receiptPhoto?: string;
    notes?: string;
  }) => void;
  onAddMaterialInvoice: (payload: {
    siteId: string;
    date: string;
    workCategory: WorkCategory;
    itemName: string;
    quantity: number;
    unit: MaterialUnit;
    unitPrice: number;
    totalCost: number;
    supplierName: string;
    paymentStatus: MaterialPaymentStatus;
    creditSettled?: boolean;
    invoicePhoto?: string;
    notes?: string;
  }) => void;
  onAddSite: (payload: {
    name: string;
    clientName: string;
    clientPhone: string;
    address: string;
    contractType: ContractType;
    stage: SiteStage;
    status: 'active';
    contractValue: number;
    supervisionPercent?: number;
    startDate: string;
    notes?: string;
  }) => void;
}

export const QuickActionModals: React.FC<QuickActionModalsProps> = ({
  activeModal,
  onClose,
  data,
  defaultSiteId,
  defaultCraftsmanId,
  onAddClientPayment,
  onAddCraftsmanPayment,
  onAddMaterialInvoice,
  onAddSite,
}) => {
  const firstSiteId = defaultSiteId || data.sites[0]?.id || '';
  const firstCraftsmanId = defaultCraftsmanId || data.craftsmen[0]?.id || '';

  return (
    <>
      <ClientPaymentModal
        open={activeModal === 'client_payment'}
        onClose={onClose}
        data={data}
        defaultSiteId={firstSiteId}
        onSave={onAddClientPayment}
      />
      <CraftsmanPaymentModal
        open={activeModal === 'craftsman_payment'}
        onClose={onClose}
        data={data}
        defaultSiteId={firstSiteId}
        defaultCraftsmanId={firstCraftsmanId}
        onSave={onAddCraftsmanPayment}
      />
      <MaterialInvoiceModal
        open={activeModal === 'material_invoice'}
        onClose={onClose}
        data={data}
        defaultSiteId={firstSiteId}
        onSave={onAddMaterialInvoice}
      />
      <NewSiteModal
        open={activeModal === 'new_site'}
        onClose={onClose}
        onSave={onAddSite}
      />
    </>
  );
};

/* 1. Client Payment Modal */
const ClientPaymentModal: React.FC<{
  open: boolean;
  onClose: () => void;
  data: AppData;
  defaultSiteId: string;
  onSave: QuickActionModalsProps['onAddClientPayment'];
}> = ({ open, onClose, data, defaultSiteId, onSave }) => {
  const [siteId, setSiteId] = useState(defaultSiteId);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open) {
      setSiteId(defaultSiteId || data.sites[0]?.id || '');
      setAmount('');
      setDate(getTodayISO());
      setMethod('cash');
      setNotes('');
      setError('');
    }
  }, [open, defaultSiteId, data.sites]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!siteId) {
      setError('يرجى إضافة موقع أولاً');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('أدخل مبلغاً صحيحاً أكبر من صفر');
      return;
    }
    onSave({ siteId, date, amount: num, method, notes: notes.trim() || undefined });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="تسجيل دفعة عميل"
      subtitle="إدخال سريع للمقبوضات النقدية أو التحويلات البنكية من العميل"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {data.sites.length === 0 ? (
          <div className="p-4 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-950 space-y-2">
            <p className="font-bold">لا توجد مواقع مسجلة بعد.</p>
            <p>أضف موقعاً جديداً أولاً حتى تتمكن من تسجيل دفعات العميل عليه.</p>
          </div>
        ) : (
        <>
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">الموقع</label>
          <select
            value={siteId}
            onChange={(e) => setSiteId(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          >
            {data.sites.map((s) => (
              <option key={s.id} value={s.id}>
                {s.name} ({s.clientName})
              </option>
            ))}
          </select>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              المبلغ ({data.currency})
            </label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">طريقة الدفع</label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  method === m
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {PAYMENT_METHOD_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ملاحظات (اختياري)
          </label>
          <input
            type="text"
            placeholder="مثال: دفعة تأسيس السباكة أو تشطيب الجبس"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            حفظ دفعة العميل
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            إلغاء
          </button>
        </div>
        </>
        )}
      </form>
    </ModalSheet>
  );
};

/* 2. Craftsman Payment Modal */
const CraftsmanPaymentModal: React.FC<{
  open: boolean;
  onClose: () => void;
  data: AppData;
  defaultSiteId: string;
  defaultCraftsmanId: string;
  onSave: QuickActionModalsProps['onAddCraftsmanPayment'];
}> = ({ open, onClose, data, defaultSiteId, defaultCraftsmanId, onSave }) => {
  const [craftsmanId, setCraftsmanId] = useState(defaultCraftsmanId);
  const [siteId, setSiteId] = useState(defaultSiteId);
  const [amount, setAmount] = useState('');
  const [date, setDate] = useState(getTodayISO());
  const [itemDescription, setItemDescription] = useState('');
  const [method, setMethod] = useState<PaymentMethod>('cash');
  const [receiptPhoto, setReceiptPhoto] = useState<string | undefined>(undefined);
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open) {
      setCraftsmanId(defaultCraftsmanId || data.craftsmen[0]?.id || '');
      setSiteId(defaultSiteId || data.sites[0]?.id || '');
      setAmount('');
      setDate(getTodayISO());
      setItemDescription('');
      setMethod('cash');
      setReceiptPhoto(undefined);
      setError('');
    }
  }, [open, defaultSiteId, defaultCraftsmanId, data.craftsmen, data.sites]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const num = parseFloat(amount);
    if (!craftsmanId || !siteId) {
      setError('تأكد من وجود صنايعي وموقع محددين');
      return;
    }
    if (!Number.isFinite(num) || num <= 0) {
      setError('أدخل مبلغ الدفعة بشكل صحيح');
      return;
    }
    onSave({
      craftsmanId,
      siteId,
      date,
      itemDescription: itemDescription.trim() || 'دفعة / عُهدة تحت الحساب',
      amount: num,
      method,
      receiptPhoto,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="تسجيل عُهدة / دفعة صنايعي"
      subtitle="سجّل الدفعات تحت الحساب أو التصفيات مع إمكانية تصوير الإيصال"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {(data.sites.length === 0 || data.craftsmen.length === 0) && (
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-950">
            <p className="font-bold">
              {data.sites.length === 0 && data.craftsmen.length === 0
                ? 'أضف موقعاً وصنايعياً أولاً لتسجيل الدفعات.'
                : data.sites.length === 0
                ? 'أضف موقعاً جديداً أولاً لربط الدفعة به.'
                : 'أضف صنايعياً في قسم «الصوانعية والمقاولين» أولاً.'}
            </p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              الصنايعي / المقاول
            </label>
            <select
              value={craftsmanId}
              onChange={(e) => setCraftsmanId(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {data.craftsmen.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name} ({c.trade})
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">الموقع</label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {data.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              المبلغ ({data.currency})
            </label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={amount}
              onChange={(e) => setAmount(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            وصف البند / الدفعة
          </label>
          <input
            type="text"
            placeholder="مثال: عُهدة تأسيس سباكة الحمامات"
            value={itemDescription}
            onChange={(e) => setItemDescription(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            required
          />
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">طريقة الصرف</label>
          <div className="grid grid-cols-2 gap-2">
            {(Object.keys(PAYMENT_METHOD_LABELS) as PaymentMethod[]).map((m) => (
              <button
                key={m}
                type="button"
                onClick={() => setMethod(m)}
                className={`min-h-[42px] px-3 py-1.5 rounded-xl border text-xs font-semibold transition-colors ${
                  method === m
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {PAYMENT_METHOD_LABELS[m]}
              </button>
            ))}
          </div>
        </div>

        <ImageAttachmentInput
          label="صورة إيصال الاستلام (اختياري)"
          value={receiptPhoto}
          onChange={setReceiptPhoto}
          compact
        />

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            حفظ الدفعة
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            إلغاء
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};

/* 3. Fast Material Invoice Modal with LIVE Automatic Price Comparison Alert */
const MaterialInvoiceModal: React.FC<{
  open: boolean;
  onClose: () => void;
  data: AppData;
  defaultSiteId: string;
  onSave: QuickActionModalsProps['onAddMaterialInvoice'];
}> = ({ open, onClose, data, defaultSiteId, onSave }) => {
  const [siteId, setSiteId] = useState(defaultSiteId);
  const [workCategory, setWorkCategory] = useState<WorkCategory>('سباكة');
  const [itemName, setItemName] = useState('');
  const [quantity, setQuantity] = useState('1');
  const [unit, setUnit] = useState<MaterialUnit>('شكارة');
  const [unitPrice, setUnitPrice] = useState('');
  const [supplierName, setSupplierName] = useState('');
  const [paymentStatus, setPaymentStatus] = useState<MaterialPaymentStatus>('cash_custody');
  const [date, setDate] = useState(getTodayISO());
  const [invoicePhoto, setInvoicePhoto] = useState<string | undefined>(undefined);
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open) {
      setSiteId(defaultSiteId || data.sites[0]?.id || '');
      setWorkCategory('محارة');
      setItemName('');
      setQuantity('1');
      setUnit('شكارة');
      setUnitPrice('');
      setSupplierName('');
      setPaymentStatus('cash_custody');
      setDate(getTodayISO());
      setInvoicePhoto(undefined);
      setNotes('');
      setError('');
    }
  }, [open, defaultSiteId, data.sites]);

  const knownItemNames = useMemo(
    () => Array.from(new Set(data.materialInvoices.map((m) => m.itemName))),
    [data.materialInvoices]
  );

  const knownSuppliers = useMemo(
    () => Array.from(new Set(data.materialInvoices.map((m) => m.supplierName))),
    [data.materialInvoices]
  );

  const qtyNum = parseFloat(quantity) || 0;
  const priceNum = parseFloat(unitPrice) || 0;
  const totalCost = qtyNum * priceNum;

  // Automatic Live Price Comparison Alert
  const priceComparison = useMemo(() => {
    if (!itemName.trim()) return null;
    // Check even before unitPrice is typed if there was a previous purchase!
    const priceToCompare = priceNum > 0 ? priceNum : 0.01;
    return findPreviousMaterialComparison(
      itemName,
      unit,
      priceToCompare,
      data.materialInvoices
    );
  }, [itemName, unit, priceNum, data.materialInvoices]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!siteId) {
      setError('يرجى تحديد الموقع');
      return;
    }
    if (!itemName.trim() || !supplierName.trim()) {
      setError('يرجى إدخال اسم الصنف واسم المورد');
      return;
    }
    if (qtyNum <= 0 || priceNum <= 0) {
      setError('تأكد من إدخال الكمية وسعر الوحدة بشكل صحيح');
      return;
    }
    onSave({
      siteId,
      date,
      workCategory,
      itemName: itemName.trim(),
      quantity: qtyNum,
      unit,
      unitPrice: priceNum,
      totalCost,
      supplierName: supplierName.trim(),
      paymentStatus,
      creditSettled: paymentStatus === 'cash_custody',
      invoicePhoto,
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="تسجيل فاتورة مواد خام"
      subtitle="مقارنة تلقائية لأسعار الموردين وحساب التكلفة فوراً"
      maxWidthClass="lg:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        {data.sites.length === 0 && (
          <div className="p-3.5 rounded-xl border border-amber-200 bg-amber-50 text-xs text-amber-950">
            <p className="font-bold">لا توجد مواقع مسجلة بعد — أضف موقعاً جديداً أولاً لتسجيل فاتورة خامات عليه.</p>
          </div>
        )}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">الموقع</label>
            <select
              value={siteId}
              onChange={(e) => setSiteId(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {data.sites.map((s) => (
                <option key={s.id} value={s.id}>
                  {s.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">بند العمل</label>
            <select
              value={workCategory}
              onChange={(e) => setWorkCategory(e.target.value as WorkCategory)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {WORK_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">اسم الصنف</label>
          <input
            type="text"
            list="known-materials-list"
            placeholder="مثال: أسمنت بورتلاندي ممتاز 50 كجم"
            value={itemName}
            onChange={(e) => setItemName(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            required
          />
          <datalist id="known-materials-list">
            {knownItemNames.map((name) => (
              <option key={name} value={name} />
            ))}
          </datalist>
        </div>

        <div className="grid grid-cols-3 gap-2.5">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">الكمية</label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              value={quantity}
              onChange={(e) => setQuantity(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">الوحدة</label>
            <select
              value={unit}
              onChange={(e) => setUnit(e.target.value as MaterialUnit)}
              className="w-full min-h-[46px] px-2.5 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {MATERIAL_UNITS.map((u) => (
                <option key={u} value={u}>
                  {u}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">سعر الوحدة</label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={unitPrice}
              onChange={(e) => setUnitPrice(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
        </div>

        {/* Automatic Price Comparison Alert */}
        {priceComparison && (
          <div
            className={`p-3.5 rounded-xl border text-xs space-y-1 ${
              priceNum > 0 && priceComparison.isIncrease
                ? 'bg-red-50 border-red-300 text-red-900'
                : priceNum > 0 && priceComparison.isDecrease
                ? 'bg-emerald-50 border-emerald-300 text-emerald-900'
                : 'bg-amber-50 border-amber-200 text-amber-900'
            }`}
          >
            <div className="flex items-center justify-between gap-2">
              <span className="font-bold flex items-center gap-1.5">
                {priceNum > 0 && priceComparison.isIncrease ? (
                  <>
                    <AlertTriangle className="w-4 h-4 text-red-700 shrink-0" />
                    تنبيه زيادة سعر عن الشراء السابق!
                  </>
                ) : priceNum > 0 && priceComparison.isDecrease ? (
                  <>
                    <TrendingDown className="w-4 h-4 text-emerald-700 shrink-0" />
                    سعر أقل من الفاتورة السابقة
                  </>
                ) : (
                  <>
                    <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0" />
                    آخر سعر شراء مسجل لهذا الصنف
                  </>
                )}
              </span>
              {priceNum > 0 && (priceComparison.isIncrease || priceComparison.isDecrease) && (
                <span dir="ltr" className="font-mono-num font-bold">
                  {priceComparison.diffAmount > 0 ? '+' : ''}
                  {priceComparison.diffAmount.toFixed(2)} ({priceComparison.diffPercent > 0 ? '+' : ''}
                  {priceComparison.diffPercent.toFixed(1)}%)
                </span>
              )}
            </div>
            <p className="text-[11px] opacity-90">
              السعر السابق:{' '}
              <span dir="ltr" className="font-mono-num font-bold">
                {formatMoney(priceComparison.previousPrice, data.currency)}
              </span>{' '}
              بتاريخ {formatDateAr(priceComparison.previousInvoice.date)} لدى{' '}
              <span className="font-semibold">{priceComparison.previousInvoice.supplierName}</span>
            </p>
          </div>
        )}

        {/* Auto-calculated Total Display */}
        <div className="flex items-center justify-between px-4 py-3 rounded-xl bg-slate-100 border border-slate-200">
          <span className="text-xs font-semibold text-slate-700">الإجمالي المحسوب تلقائياً</span>
          <span dir="ltr" className="text-base font-bold font-mono-num text-slate-900">
            {formatMoney(totalCost, data.currency)}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">اسم المورد</label>
            <input
              type="text"
              list="known-suppliers-list"
              placeholder="مثال: مخازن النيل لمواد البناء"
              value={supplierName}
              onChange={(e) => setSupplierName(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
            <datalist id="known-suppliers-list">
              {knownSuppliers.map((sup) => (
                <option key={sup} value={sup} />
              ))}
            </datalist>
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">التاريخ</label>
            <input
              type="date"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">حالة الدفع</label>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {(Object.keys(MATERIAL_PAYMENT_LABELS) as MaterialPaymentStatus[]).map((status) => (
              <button
                key={status}
                type="button"
                onClick={() => setPaymentStatus(status)}
                className={`min-h-[44px] px-3 py-2 rounded-xl border text-xs font-semibold transition-colors ${
                  paymentStatus === status
                    ? 'bg-slate-900 text-white border-slate-900'
                    : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                }`}
              >
                {MATERIAL_PAYMENT_LABELS[status]}
              </button>
            ))}
          </div>
        </div>

        <ImageAttachmentInput
          label="صورة الفاتورة (اختياري)"
          value={invoicePhoto}
          onChange={setInvoicePhoto}
          compact
        />

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ملاحظات (اختياري)
          </label>
          <input
            type="text"
            placeholder="تفاصيل إضافية أو موعد سداد الآجل"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            حفظ فاتورة الخامات
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            إلغاء
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};

/* 4. New Site Modal */
const NewSiteModal: React.FC<{
  open: boolean;
  onClose: () => void;
  onSave: QuickActionModalsProps['onAddSite'];
}> = ({ open, onClose, onSave }) => {
  const [name, setName] = useState('');
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [address, setAddress] = useState('');
  const [contractType, setContractType] = useState<ContractType>('finishing');
  const [stage, setStage] = useState<SiteStage>('design');
  const [contractValue, setContractValue] = useState('');
  const [supervisionPercent, setSupervisionPercent] = useState('10.00');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  React.useEffect(() => {
    if (open) {
      setName('');
      setClientName('');
      setClientPhone('');
      setAddress('');
      setContractType('finishing');
      setStage('design');
      setContractValue('');
      setSupervisionPercent('10.00');
      setNotes('');
      setError('');
    }
  }, [open]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const val = parseFloat(contractValue) || 0;
    if (!name.trim() || !clientName.trim()) {
      setError('يرجى إدخال اسم الموقع واسم العميل');
      return;
    }
    onSave({
      name: name.trim(),
      clientName: clientName.trim(),
      clientPhone: clientPhone.trim(),
      address: address.trim(),
      contractType,
      stage,
      status: 'active',
      contractValue: val,
      supervisionPercent:
        contractType === 'supervision' ? parseFloat(supervisionPercent) || 10 : undefined,
      startDate: getTodayISO(),
      notes: notes.trim() || undefined,
    });
    onClose();
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="إضافة موقع جديد"
      subtitle="افتح ملف مشروع جديد للعميل وتابع الدفعات والمصروفات وبنود التنفيذ"
      maxWidthClass="lg:max-w-2xl"
    >
      <form onSubmit={handleSubmit} className="space-y-4">
        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            اسم الموقع / المشروع
          </label>
          <input
            type="text"
            placeholder="مثال: فيلا أ. أحمد عزت - زايد"
            value={name}
            onChange={(e) => setName(e.target.value)}
            className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            required
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">اسم العميل</label>
            <input
              type="text"
              placeholder="الاسم الكامل للعميل"
              value={clientName}
              onChange={(e) => setClientName(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
              required
            />
          </div>
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">رقم الهاتف</label>
            <input
              type="tel"
              dir="ltr"
              placeholder="01000000000"
              value={clientPhone}
              onChange={(e) => setClientPhone(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm text-right font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            العنوان / ملاحظة الموقع
          </label>
          <input
            type="text"
            placeholder="المدينة - الحي - رقم القطعة أو الشقة"
            value={address}
            onChange={(e) => setAddress(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">نوع التعاقد</label>
            <select
              value={contractType}
              onChange={(e) => setContractType(e.target.value as ContractType)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {(Object.keys(CONTRACT_TYPE_LABELS) as ContractType[]).map((ct) => (
                <option key={ct} value={ct}>
                  {CONTRACT_TYPE_LABELS[ct]}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              المرحلة الحالية
            </label>
            <select
              value={stage}
              onChange={(e) => setStage(e.target.value as SiteStage)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 bg-white text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
            >
              {SITE_STAGE_ORDER.map((st) => (
                <option key={st} value={st}>
                  {SITE_STAGE_LABELS[st]}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs font-semibold text-slate-700 mb-1.5">
              {contractType === 'supervision'
                ? 'التكلفة التقديرية للمشروع'
                : 'قيمة التعاقد / المقايسة المتفق عليها'}
            </label>
            <input
              type="number"
              step="0.01"
              inputMode="decimal"
              placeholder="0.00"
              value={contractValue}
              onChange={(e) => setContractValue(e.target.value)}
              className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
            />
          </div>

          {contractType === 'supervision' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700 mb-1.5">
                نسبة الإشراف الهندسي (%)
              </label>
              <input
                type="number"
                step="0.5"
                inputMode="decimal"
                value={supervisionPercent}
                onChange={(e) => setSupervisionPercent(e.target.value)}
                className="w-full min-h-[46px] px-3 rounded-xl border border-slate-300 text-sm font-mono-num text-slate-900 focus:border-amber-600 focus:outline-none"
              />
            </div>
          )}
        </div>

        <div>
          <label className="block text-xs font-semibold text-slate-700 mb-1.5">
            ملاحظات المشروع (اختياري)
          </label>
          <input
            type="text"
            placeholder="تفاصيل إضافية حول التصميم أو المواصفات"
            value={notes}
            onChange={(e) => setNotes(e.target.value)}
            className="w-full min-h-[44px] px-3 rounded-xl border border-slate-300 text-sm text-slate-900 focus:border-amber-600 focus:outline-none"
          />
        </div>

        {error && <p className="text-xs font-semibold text-red-600">{error}</p>}

        <div className="pt-2 flex items-center gap-2.5">
          <button
            type="submit"
            className="flex-1 min-h-[48px] rounded-xl bg-slate-900 text-white text-sm font-bold hover:bg-slate-800 transition-colors"
          >
            إنشاء الموقع
          </button>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[48px] px-4 rounded-xl border border-slate-300 text-sm font-semibold text-slate-700 hover:bg-slate-50"
          >
            إلغاء
          </button>
        </div>
      </form>
    </ModalSheet>
  );
};
