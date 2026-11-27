import React, { useRef, useState } from 'react';
import {
  Download,
  Upload,
  FileSpreadsheet,
  RotateCcw,
  Trash2,
  CheckCircle2,
  AlertTriangle,
} from 'lucide-react';
import { ModalSheet } from './ModalSheet';
import { AppData, CONTRACT_TYPE_LABELS, MATERIAL_PAYMENT_LABELS, SITE_STAGE_LABELS } from '../../types';
import { calculateCraftsmanSummary, calculateSiteFinancials } from '../../utils/calculations';
import { downloadFile, formatDecimal, getTodayISO } from '../../utils/formatters';

interface BackupModalProps {
  open: boolean;
  onClose: () => void;
  data: AppData;
  onRestore: (imported: AppData) => void;
  onResetSeed: () => void;
  onClearAll: () => void;
}

export const BackupModal: React.FC<BackupModalProps> = ({
  open,
  onClose,
  data,
  onRestore,
  onResetSeed,
  onClearAll,
}) => {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const [confirmAction, setConfirmAction] = useState<'reset' | 'clear' | null>(null);
  const [pendingImport, setPendingImport] = useState<AppData | null>(null);

  const handleExportJSON = () => {
    const filename = `al-israa-backup-${getTodayISO()}.json`;
    downloadFile(JSON.stringify(data, null, 2), filename, 'application/json;charset=utf-8');
  };

  const handleExportSitesCSV = () => {
    const header = [
      'الموقع',
      'العميل',
      'الهاتف',
      'نوع التعاقد',
      'المرحلة',
      'قيمة العقد',
      'المقبوض من العميل',
      'مدفوعات الصوانعية',
      'المواد الخام',
      'النثريات',
      'إجمالي المصروفات',
      'رصيد العميل الصافي',
      'الربحية الصافية التقديرية',
    ].join(',');

    const rows = data.sites.map((site) => {
      const f = calculateSiteFinancials(site, data);
      return [
        `"${site.name.replace(/"/g, '""')}"`,
        `"${site.clientName.replace(/"/g, '""')}"`,
        `"${site.clientPhone}"`,
        `"${CONTRACT_TYPE_LABELS[site.contractType]}"`,
        `"${SITE_STAGE_LABELS[site.stage]}"`,
        formatDecimal(f.agreedValue),
        formatDecimal(f.totalClientPaid),
        formatDecimal(f.craftsmenPaid),
        formatDecimal(f.materialsTotal),
        formatDecimal(f.pettyTotal),
        formatDecimal(f.totalExpenses),
        formatDecimal(f.clientBalance),
        formatDecimal(f.netProfitability),
      ].join(',');
    });

    downloadFile(
      [header, ...rows].join('\n'),
      `al-israa-sites-report-${getTodayISO()}.csv`,
      'text/csv;charset=utf-8',
      true
    );
  };

  const handleExportMaterialsCSV = () => {
    const header = [
      'التاريخ',
      'الموقع',
      'بند العمل',
      'الصنف',
      'الكمية',
      'الوحدة',
      'سعر الوحدة',
      'الإجمالي',
      'المورد',
      'حالة الدفع',
    ].join(',');

    const rows = data.materialInvoices.map((m) => {
      const siteName = data.sites.find((s) => s.id === m.siteId)?.name ?? 'غير محدد';
      const statusText =
        m.paymentStatus === 'credit_office' && m.creditSettled
          ? 'آجل (تم السداد)'
          : MATERIAL_PAYMENT_LABELS[m.paymentStatus];
      return [
        m.date,
        `"${siteName.replace(/"/g, '""')}"`,
        `"${m.workCategory}"`,
        `"${m.itemName.replace(/"/g, '""')}"`,
        formatDecimal(m.quantity),
        `"${m.unit}"`,
        formatDecimal(m.unitPrice),
        formatDecimal(m.totalCost),
        `"${m.supplierName.replace(/"/g, '""')}"`,
        `"${statusText}"`,
      ].join(',');
    });

    downloadFile(
      [header, ...rows].join('\n'),
      `al-israa-materials-${getTodayISO()}.csv`,
      'text/csv;charset=utf-8',
      true
    );
  };

  const handleExportCraftsmenCSV = () => {
    const header = [
      'الاسم',
      'التخصص',
      'الهاتف',
      'إجمالي المستحق للأعمال',
      'إجمالي المدفوع',
      'الرصيد المتبقي',
    ].join(',');

    const rows = data.craftsmen.map((c) => {
      const s = calculateCraftsmanSummary(c.id, data);
      return [
        `"${c.name.replace(/"/g, '""')}"`,
        `"${c.trade}"`,
        `"${c.phone}"`,
        formatDecimal(s.totalEarned),
        formatDecimal(s.totalPaid),
        formatDecimal(s.remainingBalance),
      ].join(',');
    });

    downloadFile(
      [header, ...rows].join('\n'),
      `al-israa-craftsmen-${getTodayISO()}.csv`,
      'text/csv;charset=utf-8',
      true
    );
  };

  const handleImportFile = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result)) as AppData;
        if (!parsed || !Array.isArray(parsed.sites) || !Array.isArray(parsed.materialInvoices)) {
          setImportError('ملف النسخة الاحتياطية غير صالح أو لا يطابق تنسيق الإسراء.');
          return;
        }
        setPendingImport(parsed);
      } catch {
        setImportError('تعذر قراءة ملف JSON. تأكد من اختيار ملف نسخة احتياطية صحيح.');
      } finally {
        if (fileInputRef.current) fileInputRef.current.value = '';
      }
    };
    reader.readAsText(file);
  };

  return (
    <ModalSheet
      open={open}
      onClose={onClose}
      title="النسخ الاحتياطي وتصدير التقارير"
      subtitle="يتم حفظ جميع السجلات تلقائياً على جهازك. استخدم التصدير للاحتفاظ بنسخة أمان أو فتحها في Excel."
    >
      <div className="space-y-5">
        {/* Local JSON Backup */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">النسخة الاحتياطية الكاملة (JSON)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
            <button
              type="button"
              onClick={handleExportJSON}
              className="min-h-[48px] px-4 py-2.5 rounded-xl bg-slate-900 text-white text-sm font-semibold hover:bg-slate-800 transition-colors flex items-center justify-center gap-2"
            >
              <Download className="w-4 h-4 text-amber-400" />
              تنزيل نسخة احتياطية
            </button>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="min-h-[48px] px-4 py-2.5 rounded-xl border border-slate-300 bg-white text-slate-800 text-sm font-semibold hover:bg-slate-50 transition-colors flex items-center justify-center gap-2"
            >
              <Upload className="w-4 h-4 text-slate-600" />
              استعادة من ملف
            </button>
            <input
              ref={fileInputRef}
              type="file"
              accept="application/json,.json"
              className="hidden"
              onChange={handleImportFile}
            />
          </div>

          {importError && (
            <div className="p-3 rounded-xl border border-red-200 bg-red-50 text-xs text-red-800 flex items-center gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0" />
              <span>{importError}</span>
            </div>
          )}

          {pendingImport && (
            <div className="p-3.5 rounded-xl border border-amber-300 bg-amber-50 space-y-2.5">
              <div className="flex items-start gap-2 text-xs text-amber-950">
                <CheckCircle2 className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">تم فحص الملف بنجاح:</p>
                  <p className="mt-0.5 tabular-nums">
                    {pendingImport.sites.length} مواقع · {pendingImport.craftsmen?.length ?? 0} صنايعي ·{' '}
                    {pendingImport.materialInvoices.length} فاتورة خامات
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onRestore(pendingImport);
                    setPendingImport(null);
                    onClose();
                  }}
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-amber-600 text-white text-xs font-bold hover:bg-amber-700"
                >
                  تأكيد الاستعادة واستبدال البيانات الحالية
                </button>
                <button
                  type="button"
                  onClick={() => setPendingImport(null)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  إلغاء
                </button>
              </div>
            </div>
          )}
        </section>

        <hr className="border-slate-200" />

        {/* Excel CSV Exports */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">تصدير جداول مالية (Excel CSV)</h3>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2">
            <button
              type="button"
              onClick={handleExportSitesCSV}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              ملخص المواقع
            </button>
            <button
              type="button"
              onClick={handleExportCraftsmenCSV}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              حسابات الصوانعية
            </button>
            <button
              type="button"
              onClick={handleExportMaterialsCSV}
              className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-slate-50 hover:bg-slate-100 text-xs font-semibold text-slate-800 flex items-center justify-center gap-1.5"
            >
              <FileSpreadsheet className="w-4 h-4 text-emerald-700" />
              فواتير الخامات
            </button>
          </div>
        </section>

        <hr className="border-slate-200" />

        {/* Workspace Data Management */}
        <section className="space-y-2.5">
          <h3 className="text-sm font-bold text-slate-900">إدارة بيانات التطبيق</h3>
          {confirmAction ? (
            <div className="p-3.5 rounded-xl border border-red-200 bg-red-50 space-y-2.5">
              <p className="text-xs font-semibold text-red-900">
                {confirmAction === 'reset'
                  ? 'هل تريد استعادة البيانات التجريبية الافتراضية؟ سيتم استبدال السجلات الحالية.'
                  : 'تحذير: سيتم مسح جميع المواقع والدفعات والفواتير نهائياً للبدء من الصفر!'}
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirmAction === 'reset') onResetSeed();
                    else onClearAll();
                    setConfirmAction(null);
                    onClose();
                  }}
                  className="min-h-[40px] px-4 py-1.5 rounded-lg bg-red-700 text-white text-xs font-bold hover:bg-red-800"
                >
                  نعم، متأكد
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmAction(null)}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg bg-white border border-slate-300 text-xs font-semibold text-slate-700"
                >
                  تراجع
                </button>
              </div>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmAction('reset')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-semibold text-slate-700 flex items-center justify-center gap-1.5"
              >
                <RotateCcw className="w-4 h-4 text-slate-500" />
                استعادة البيانات التجريبية
              </button>
              <button
                type="button"
                onClick={() => setConfirmAction('clear')}
                className="min-h-[44px] px-3 py-2 rounded-xl border border-red-200 bg-white hover:bg-red-50 text-xs font-semibold text-red-700 flex items-center justify-center gap-1.5"
              >
                <Trash2 className="w-4 h-4" />
                بدء مكتب فارغ (مسح الكل)
              </button>
            </div>
          )}
        </section>
      </div>
    </ModalSheet>
  );
};
