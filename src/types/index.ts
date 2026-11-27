export type TabId = 'dashboard' | 'sites' | 'craftsmen' | 'materials';

export type ContractType = 'consultancy' | 'structural' | 'finishing' | 'supervision';

export type SiteStage =
  | 'design'
  | 'demolition'
  | 'masonry'
  | 'plumbing'
  | 'electrical'
  | 'plastering'
  | 'gypsum'
  | 'ceramic'
  | 'painting'
  | 'aluminum'
  | 'handover';

export type SiteStatus = 'active' | 'paused' | 'completed';

export type PaymentMethod = 'cash' | 'instapay' | 'bank_transfer' | 'check';

export type BillingMode = 'meter' | 'lump_sum' | 'daily';

export type MaterialPaymentStatus = 'cash_custody' | 'credit_office';

export type MaterialUnit =
  | 'شكارة'
  | 'متر'
  | 'لفة'
  | 'كرتونة'
  | 'طن'
  | 'لوح'
  | 'قطعة'
  | 'جالون'
  | 'ألف طوبة';

export type CraftsmanTrade =
  | 'سباك'
  | 'كهربائي'
  | 'مبيض محارة'
  | 'مبلط'
  | 'نقاش'
  | 'نجار'
  | 'حداد مسلح'
  | 'جبس بورد'
  | 'ألوميتال'
  | 'مقاول عظم';

export type WorkCategory =
  | 'استشارات وتصميم'
  | 'مباني وهدم'
  | 'سباكة'
  | 'كهرباء'
  | 'محارة'
  | 'جبس بورد'
  | 'سيراميك ورخام'
  | 'دهانات'
  | 'ألوميتال ونجارة'
  | 'نثريات وتشوينات';

export interface Site {
  id: string;
  name: string;
  clientName: string;
  clientPhone: string;
  address: string;
  contractType: ContractType;
  stage: SiteStage;
  status: SiteStatus;
  contractValue: number; // Agreed contract / BOQ value (or estimated project cost for supervision)
  supervisionPercent?: number; // Used when contractType === 'supervision'
  startDate: string; // YYYY-MM-DD
  notes?: string;
}

export interface ClientPayment {
  id: string;
  siteId: string;
  date: string; // YYYY-MM-DD
  amount: number;
  method: PaymentMethod;
  notes?: string;
}

export interface WorkItem {
  id: string;
  siteId: string;
  title: string;
  category: WorkCategory;
  progress: number; // 0 to 100
  notes?: string;
  beforePhoto?: string;
  afterPhoto?: string;
}

export interface SitePettyExpense {
  id: string;
  siteId: string;
  date: string;
  description: string;
  amount: number;
  notes?: string;
}

export interface Craftsman {
  id: string;
  name: string;
  trade: CraftsmanTrade;
  phone: string;
  qualityRating: number; // 1 to 5
  punctualityRating: number; // 1 to 5
  notes?: string;
}

export interface CraftsmanAssignment {
  id: string;
  craftsmanId: string;
  siteId: string;
  description: string;
  billingMode: BillingMode;
  // For 'meter': quantity * unitRate
  quantity?: number;
  unitLabel?: string; // م² | م.ط | نقطة | وحدة
  unitRate?: number;
  // For 'lump_sum': lumpSumAmount * (completionPercent / 100)
  lumpSumAmount?: number;
  completionPercent?: number;
  // For 'daily': days * dailyRate
  days?: number;
  dailyRate?: number;
  date: string;
}

export interface CraftsmanPayment {
  id: string;
  craftsmanId: string;
  siteId: string;
  date: string;
  itemDescription: string;
  amount: number;
  method: PaymentMethod;
  receiptPhoto?: string;
  notes?: string;
}

export interface MaterialInvoice {
  id: string;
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
  creditSettled?: boolean; // True once credit invoice has been paid off
  invoicePhoto?: string;
  notes?: string;
}

export interface AppData {
  version: number;
  currency: string;
  sites: Site[];
  clientPayments: ClientPayment[];
  workItems: WorkItem[];
  pettyExpenses: SitePettyExpense[];
  craftsmen: Craftsman[];
  craftsmanAssignments: CraftsmanAssignment[];
  craftsmanPayments: CraftsmanPayment[];
  materialInvoices: MaterialInvoice[];
}

export const CONTRACT_TYPE_LABELS: Record<ContractType, string> = {
  consultancy: 'استشارات هندسية وتصميم',
  structural: 'مقاولات عظم / إنشاءات',
  finishing: 'تشطيبات متكاملة',
  supervision: 'إشراف هندسي',
};

export const SITE_STAGE_LABELS: Record<SiteStage, string> = {
  design: 'التصميم',
  demolition: 'التكسير والإزالة',
  masonry: 'المباني',
  plumbing: 'السباكة',
  electrical: 'الكهرباء',
  plastering: 'المحارة',
  gypsum: 'الجبس بورد',
  ceramic: 'السيراميك والرخام',
  painting: 'الدهانات',
  aluminum: 'الألوميتال',
  handover: 'التسليم النهائي',
};

export const SITE_STAGE_ORDER: SiteStage[] = [
  'design',
  'demolition',
  'masonry',
  'plumbing',
  'electrical',
  'plastering',
  'gypsum',
  'ceramic',
  'painting',
  'aluminum',
  'handover',
];

export const SITE_STATUS_LABELS: Record<SiteStatus, string> = {
  active: 'نشط',
  paused: 'متوقف مؤقتاً',
  completed: 'تم التسليم',
};

export const PAYMENT_METHOD_LABELS: Record<PaymentMethod, string> = {
  cash: 'نقدي (كاش)',
  instapay: 'إنستا باي (InstaPay)',
  bank_transfer: 'تحويل بنكي',
  check: 'شيك',
};

export const BILLING_MODE_LABELS: Record<BillingMode, string> = {
  meter: 'بالمتر / الكمية',
  lump_sum: 'مقطوعية',
  daily: 'يومية',
};

export const MATERIAL_PAYMENT_LABELS: Record<MaterialPaymentStatus, string> = {
  cash_custody: 'مدفوع نقداً من عُهدة المهندس',
  credit_office: 'آجل على حساب المكتب',
};

export const MATERIAL_UNITS: MaterialUnit[] = [
  'شكارة',
  'متر',
  'لفة',
  'كرتونة',
  'طن',
  'لوح',
  'قطعة',
  'جالون',
  'ألف طوبة',
];

export const CRAFTSMAN_TRADES: CraftsmanTrade[] = [
  'سباك',
  'كهربائي',
  'مبيض محارة',
  'مبلط',
  'نقاش',
  'نجار',
  'حداد مسلح',
  'جبس بورد',
  'ألوميتال',
  'مقاول عظم',
];

export const WORK_CATEGORIES: WorkCategory[] = [
  'استشارات وتصميم',
  'مباني وهدم',
  'سباكة',
  'كهرباء',
  'محارة',
  'جبس بورد',
  'سيراميك ورخام',
  'دهانات',
  'ألوميتال ونجارة',
  'نثريات وتشوينات',
];
