import { useCallback, useEffect, useState } from 'react';
import { EMPTY_DATA, SEED_DATA } from '../data/seedData';
import {
  AppData,
  ClientPayment,
  Craftsman,
  CraftsmanAssignment,
  CraftsmanPayment,
  MaterialInvoice,
  Site,
  SitePettyExpense,
  WorkItem,
} from '../types';
import { generateId } from '../utils/formatters';

const STORAGE_KEY = 'al_israa_engineering_workspace_v2';

function loadInitialData(): AppData {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(EMPTY_DATA));
      return EMPTY_DATA;
    }
    const parsed = JSON.parse(raw) as Partial<AppData>;
    if (!parsed || !Array.isArray(parsed.sites)) {
      return EMPTY_DATA;
    }
    return {
      version: parsed.version ?? 1,
      currency: parsed.currency ?? 'ج.م',
      sites: parsed.sites ?? [],
      clientPayments: parsed.clientPayments ?? [],
      workItems: parsed.workItems ?? [],
      pettyExpenses: parsed.pettyExpenses ?? [],
      craftsmen: parsed.craftsmen ?? [],
      craftsmanAssignments: parsed.craftsmanAssignments ?? [],
      craftsmanPayments: parsed.craftsmanPayments ?? [],
      materialInvoices: parsed.materialInvoices ?? [],
    };
  } catch {
    return EMPTY_DATA;
  }
}

export function useLocalStore() {
  const [data, setData] = useState<AppData>(loadInitialData);
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'warning' } | null>(
    null
  );

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
    } catch {
      setToast({
        message: 'مساحة التخزين المحلية ممتلئة — يُرجى عمل نسخة احتياطية وتقليل حجم الصور',
        type: 'warning',
      });
    }
  }, [data]);

  const showToast = useCallback((message: string, type: 'success' | 'warning' = 'success') => {
    setToast({ message, type });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3200);
    return () => clearTimeout(t);
  }, [toast]);

  // Sites CRUD
  const addSite = useCallback(
    (site: Omit<Site, 'id'>) => {
      const created: Site = { ...site, id: generateId('site') };
      setData((prev) => ({ ...prev, sites: [created, ...prev.sites] }));
      showToast('تم إضافة الموقع الجديد وحفظه محلياً');
      return created;
    },
    [showToast]
  );

  const updateSite = useCallback(
    (id: string, patch: Partial<Site>) => {
      setData((prev) => ({
        ...prev,
        sites: prev.sites.map((s) => (s.id === id ? { ...s, ...patch } : s)),
      }));
      showToast('تم تحديث بيانات الموقع');
    },
    [showToast]
  );

  const deleteSite = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        sites: prev.sites.filter((s) => s.id !== id),
        clientPayments: prev.clientPayments.filter((p) => p.siteId !== id),
        workItems: prev.workItems.filter((w) => w.siteId !== id),
        pettyExpenses: prev.pettyExpenses.filter((e) => e.siteId !== id),
        craftsmanAssignments: prev.craftsmanAssignments.filter((a) => a.siteId !== id),
        craftsmanPayments: prev.craftsmanPayments.filter((p) => p.siteId !== id),
        materialInvoices: prev.materialInvoices.filter((m) => m.siteId !== id),
      }));
      showToast('تم حذف الموقع وسجلاته المرتبطة');
    },
    [showToast]
  );

  // Client Payments
  const addClientPayment = useCallback(
    (payment: Omit<ClientPayment, 'id'>) => {
      const created: ClientPayment = { ...payment, id: generateId('cp') };
      setData((prev) => ({
        ...prev,
        clientPayments: [created, ...prev.clientPayments],
      }));
      showToast('تم تسجيل دفعة العميل بنجاح');
      return created;
    },
    [showToast]
  );

  const deleteClientPayment = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        clientPayments: prev.clientPayments.filter((p) => p.id !== id),
      }));
      showToast('تم حذف سجل الدفعة');
    },
    [showToast]
  );

  // Work Items
  const addWorkItem = useCallback(
    (item: Omit<WorkItem, 'id'>) => {
      const created: WorkItem = { ...item, id: generateId('wi') };
      setData((prev) => ({ ...prev, workItems: [created, ...prev.workItems] }));
      showToast('تم إضافة بند العمل');
      return created;
    },
    [showToast]
  );

  const updateWorkItem = useCallback((id: string, patch: Partial<WorkItem>) => {
    setData((prev) => ({
      ...prev,
      workItems: prev.workItems.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  }, []);

  const deleteWorkItem = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        workItems: prev.workItems.filter((w) => w.id !== id),
      }));
      showToast('تم حذف بند العمل');
    },
    [showToast]
  );

  // Petty Cash / Site Expenses
  const addPettyExpense = useCallback(
    (expense: Omit<SitePettyExpense, 'id'>) => {
      const created: SitePettyExpense = { ...expense, id: generateId('pe') };
      setData((prev) => ({
        ...prev,
        pettyExpenses: [created, ...prev.pettyExpenses],
      }));
      showToast('تم تسجيل مصروف الموقع');
      return created;
    },
    [showToast]
  );

  const deletePettyExpense = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        pettyExpenses: prev.pettyExpenses.filter((e) => e.id !== id),
      }));
      showToast('تم حذف المصروف');
    },
    [showToast]
  );

  // Craftsmen
  const addCraftsman = useCallback(
    (craftsman: Omit<Craftsman, 'id'>) => {
      const created: Craftsman = { ...craftsman, id: generateId('cr') };
      setData((prev) => ({ ...prev, craftsmen: [created, ...prev.craftsmen] }));
      showToast('تم إضافة الصنايعي للدليل');
      return created;
    },
    [showToast]
  );

  const updateCraftsman = useCallback(
    (id: string, patch: Partial<Craftsman>) => {
      setData((prev) => ({
        ...prev,
        craftsmen: prev.craftsmen.map((c) => (c.id === id ? { ...c, ...patch } : c)),
      }));
      showToast('تم تحديث بيانات الصنايعي');
    },
    [showToast]
  );

  const addCraftsmanAssignment = useCallback(
    (assignment: Omit<CraftsmanAssignment, 'id'>) => {
      const created: CraftsmanAssignment = { ...assignment, id: generateId('ca') };
      setData((prev) => ({
        ...prev,
        craftsmanAssignments: [created, ...prev.craftsmanAssignments],
      }));
      showToast('تم إضافة مقايسة / حساب العمل');
      return created;
    },
    [showToast]
  );

  const deleteCraftsmanAssignment = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        craftsmanAssignments: prev.craftsmanAssignments.filter((a) => a.id !== id),
      }));
      showToast('تم حذف بند الحساب');
    },
    [showToast]
  );

  const addCraftsmanPayment = useCallback(
    (payment: Omit<CraftsmanPayment, 'id'>) => {
      const created: CraftsmanPayment = { ...payment, id: generateId('cpay') };
      setData((prev) => ({
        ...prev,
        craftsmanPayments: [created, ...prev.craftsmanPayments],
      }));
      showToast('تم تسجيل عُهدة / دفعة الصنايعي');
      return created;
    },
    [showToast]
  );

  const deleteCraftsmanPayment = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        craftsmanPayments: prev.craftsmanPayments.filter((p) => p.id !== id),
      }));
      showToast('تم حذف الدفعة');
    },
    [showToast]
  );

  // Materials
  const addMaterialInvoice = useCallback(
    (invoice: Omit<MaterialInvoice, 'id'>) => {
      const created: MaterialInvoice = { ...invoice, id: generateId('mat') };
      setData((prev) => ({
        ...prev,
        materialInvoices: [created, ...prev.materialInvoices],
      }));
      showToast('تم حفظ فاتورة المواد الخام');
      return created;
    },
    [showToast]
  );

  const toggleMaterialCreditSettled = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        materialInvoices: prev.materialInvoices.map((m) =>
          m.id === id ? { ...m, creditSettled: !m.creditSettled } : m
        ),
      }));
      showToast('تم تحديث حالة سداد الفاتورة');
    },
    [showToast]
  );

  const deleteMaterialInvoice = useCallback(
    (id: string) => {
      setData((prev) => ({
        ...prev,
        materialInvoices: prev.materialInvoices.filter((m) => m.id !== id),
      }));
      showToast('تم حذف الفاتورة');
    },
    [showToast]
  );

  // Backup & Restore
  const restoreBackup = useCallback(
    (imported: AppData) => {
      setData({
        version: imported.version ?? 1,
        currency: imported.currency ?? 'ج.م',
        sites: imported.sites ?? [],
        clientPayments: imported.clientPayments ?? [],
        workItems: imported.workItems ?? [],
        pettyExpenses: imported.pettyExpenses ?? [],
        craftsmen: imported.craftsmen ?? [],
        craftsmanAssignments: imported.craftsmanAssignments ?? [],
        craftsmanPayments: imported.craftsmanPayments ?? [],
        materialInvoices: imported.materialInvoices ?? [],
      });
      showToast('تم استعادة النسخة الاحتياطية بنجاح');
    },
    [showToast]
  );

  const resetToSeed = useCallback(() => {
    setData(SEED_DATA);
    showToast('تم استعادة البيانات التجريبية للمكتب');
  }, [showToast]);

  const clearAllData = useCallback(() => {
    setData(EMPTY_DATA);
    showToast('تم تفريغ جميع السجلات للبدء من الصفر');
  }, [showToast]);

  return {
    data,
    toast,
    dismissToast: () => setToast(null),
    addSite,
    updateSite,
    deleteSite,
    addClientPayment,
    deleteClientPayment,
    addWorkItem,
    updateWorkItem,
    deleteWorkItem,
    addPettyExpense,
    deletePettyExpense,
    addCraftsman,
    updateCraftsman,
    addCraftsmanAssignment,
    deleteCraftsmanAssignment,
    addCraftsmanPayment,
    deleteCraftsmanPayment,
    addMaterialInvoice,
    toggleMaterialCreditSettled,
    deleteMaterialInvoice,
    restoreBackup,
    resetToSeed,
    clearAllData,
  };
}
