/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import {
  Building2,
  Database,
  Download,
  Hammer,
  LayoutDashboard,
  Package,
  Share,
} from 'lucide-react';
import { TabId } from './types';
import { useLocalStore } from './hooks/useLocalStore';
import { usePWAInstall } from './hooks/usePWAInstall';
import { DashboardView } from './components/dashboard/DashboardView';
import { SitesView } from './components/sites/SitesView';
import { CraftsmenView } from './components/craftsmen/CraftsmenView';
import { MaterialsView } from './components/materials/MaterialsView';
import { QuickActionModals, QuickModalType } from './components/modals/QuickActionModals';
import { BackupModal } from './components/common/BackupModal';
import { ModalSheet } from './components/common/ModalSheet';

const NAV_ITEMS: { id: TabId; label: string; shortLabel: string; icon: React.FC<{ className?: string }> }[] = [
  { id: 'dashboard', label: 'الرئيسية', shortLabel: 'الرئيسية', icon: LayoutDashboard },
  { id: 'sites', label: 'المواقع والعملاء', shortLabel: 'المواقع', icon: Building2 },
  { id: 'craftsmen', label: 'الصوانعية والمقاولين', shortLabel: 'الصوانعية', icon: Hammer },
  { id: 'materials', label: 'المواد والموردين', shortLabel: 'المواد الخام', icon: Package },
];

export default function App() {
  const store = useLocalStore();
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();

  const [activeTab, setActiveTab] = useState<TabId>('dashboard');
  const [selectedSiteId, setSelectedSiteId] = useState<string | null>(null);
  const [selectedCraftsmanId, setSelectedCraftsmanId] = useState<string | null>(null);

  const [quickModal, setQuickModal] = useState<QuickModalType>(null);
  const [modalSiteId, setModalSiteId] = useState<string | undefined>(undefined);
  const [modalCraftsmanId, setModalCraftsmanId] = useState<string | undefined>(undefined);

  const [backupOpen, setBackupOpen] = useState(false);
  const [iosGuideOpen, setIosGuideOpen] = useState(false);
  const [emblemFailed, setEmblemFailed] = useState(false);

  const handleOpenQuickModal = (
    modal: QuickModalType,
    siteId?: string,
    craftsmanId?: string
  ) => {
    setModalSiteId(siteId);
    setModalCraftsmanId(craftsmanId);
    setQuickModal(modal);
  };

  const handleSelectSiteFromDashboard = (siteId: string) => {
    setSelectedSiteId(siteId);
    setActiveTab('sites');
  };

  const handleNavigateTab = (tab: TabId, targetId?: string) => {
    if (tab === 'sites' && targetId) {
      setSelectedSiteId(targetId);
    } else if (tab === 'craftsmen' && targetId) {
      setSelectedCraftsmanId(targetId);
    }
    setActiveTab(tab);
  };

  return (
    <div className="min-h-dvh bg-slate-50 text-slate-900 flex flex-col lg:flex-row">
      {/* Desktop RTL Right Sidebar */}
      <aside className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 bg-slate-900 text-white border-l border-slate-800 sticky top-0 h-dvh">
        <div className="p-5 border-b border-slate-800 flex items-center gap-3">
          {!emblemFailed ? (
            <img
              src="/src/assets/images/al_israa_emblem_1795801860329.jpg"
              alt="شعار مكتب الإسراء"
              referrerPolicy="no-referrer"
              onError={() => setEmblemFailed(true)}
              className="w-10 h-10 rounded-xl object-cover shrink-0 border border-slate-700"
            />
          ) : (
            <div className="w-10 h-10 rounded-xl bg-amber-600 text-white flex items-center justify-center font-display font-extrabold text-sm shrink-0">
              إ
            </div>
          )}
          <div className="min-w-0">
            <p className="text-sm font-extrabold font-display tracking-tight truncate">
              مكتب الإسراء
            </p>
            <p className="text-[11px] text-slate-400 truncate">
              إدارة م. مصطفى
            </p>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1" aria-label="التنقل الرئيسي">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'sites') setSelectedSiteId(null);
                  if (item.id !== 'craftsmen') setSelectedCraftsmanId(null);
                }}
                className={`w-full min-h-[46px] px-3.5 py-2.5 rounded-xl text-sm font-semibold flex items-center gap-3 transition-colors whitespace-nowrap ${
                  active
                    ? 'bg-amber-600 text-white'
                    : 'text-slate-300 hover:bg-slate-800 hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        <div className="p-4 border-t border-slate-800 space-y-2">
          {!isInstalled && isInstallable && (
            <button
              type="button"
              onClick={install}
              className="w-full min-h-[42px] px-3 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-xs font-bold text-amber-400 flex items-center justify-center gap-2 transition-colors"
            >
              <Download className="w-4 h-4" />
              تثبيت التطبيق (Al-Israa)
            </button>
          )}
          <button
            type="button"
            onClick={() => setBackupOpen(true)}
            className="w-full min-h-[42px] px-3 py-2 rounded-xl border border-slate-700 hover:bg-slate-800 text-xs font-semibold text-slate-200 flex items-center justify-center gap-2 transition-colors"
          >
            <Database className="w-4 h-4 text-slate-400" />
            نسخ احتياطي وتصدير Excel
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 flex flex-col min-w-0">
        {/* Sticky Top App Bar (Mobile <= 52px, Desktop clean header) */}
        <header className="sticky top-0 z-30 h-14 bg-white/95 backdrop-blur-md border-b border-slate-200 px-4 lg:px-8 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="lg:hidden">
              {!emblemFailed ? (
                <img
                  src="/src/assets/images/al_israa_emblem_1795801860329.jpg"
                  alt="الإسراء"
                  referrerPolicy="no-referrer"
                  onError={() => setEmblemFailed(true)}
                  className="w-8 h-8 rounded-lg object-cover border border-slate-200"
                />
              ) : (
                <div className="w-8 h-8 rounded-lg bg-slate-900 text-amber-400 flex items-center justify-center font-display font-extrabold text-xs">
                  إ
                </div>
              )}
            </div>
            <h1 className="text-sm sm:text-base font-extrabold text-slate-900 truncate whitespace-nowrap">
              الإسراء للاستشارات الهندسية والمقاولات
            </h1>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {!isInstalled && isInstallable && (
              <button
                type="button"
                onClick={install}
                className="lg:hidden min-h-[40px] px-2.5 py-1.5 rounded-xl bg-amber-600 text-white text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                تثبيت
              </button>
            )}
            {!isInstalled && isIOS && (
              <button
                type="button"
                onClick={() => setIosGuideOpen(true)}
                className="lg:hidden min-h-[40px] px-2.5 py-1.5 rounded-xl border border-slate-200 bg-white text-slate-800 text-xs font-bold flex items-center gap-1 whitespace-nowrap"
              >
                <Share className="w-3.5 h-3.5" />
                تثبيت
              </button>
            )}
            <button
              type="button"
              onClick={() => setBackupOpen(true)}
              aria-label="النسخ الاحتياطي والتصدير"
              className="min-h-[40px] px-3 py-1.5 rounded-xl border border-slate-200 bg-white hover:bg-slate-50 text-xs font-bold text-slate-800 flex items-center gap-1.5 whitespace-nowrap"
            >
              <Database className="w-4 h-4 text-amber-600" />
              <span className="hidden sm:inline">النسخ الاحتياطي</span>
            </button>
          </div>
        </header>

        {/* Scrollable Workspace */}
        <main className="flex-1 w-full max-w-7xl mx-auto px-4 lg:px-8 pt-4 sm:pt-6 pb-24 lg:pb-10">
          {activeTab === 'dashboard' && (
            <DashboardView
              data={store.data}
              onOpenQuickModal={(m) => handleOpenQuickModal(m)}
              onSelectSite={handleSelectSiteFromDashboard}
              onNavigateTab={handleNavigateTab}
            />
          )}

          {activeTab === 'sites' && (
            <SitesView
              data={store.data}
              selectedSiteId={selectedSiteId}
              onSelectSite={setSelectedSiteId}
              onOpenQuickModal={(m, siteId) => handleOpenQuickModal(m, siteId)}
              onUpdateSite={store.updateSite}
              onDeleteSite={store.deleteSite}
              onDeleteClientPayment={store.deleteClientPayment}
              onAddWorkItem={store.addWorkItem}
              onUpdateWorkItem={store.updateWorkItem}
              onDeleteWorkItem={store.deleteWorkItem}
              onAddPettyExpense={store.addPettyExpense}
              onDeletePettyExpense={store.deletePettyExpense}
            />
          )}

          {activeTab === 'craftsmen' && (
            <CraftsmenView
              data={store.data}
              selectedCraftsmanId={selectedCraftsmanId}
              onSelectCraftsman={setSelectedCraftsmanId}
              onOpenQuickModal={(m, siteId, craftsmanId) =>
                handleOpenQuickModal(m, siteId, craftsmanId)
              }
              onAddCraftsman={store.addCraftsman}
              onUpdateCraftsman={store.updateCraftsman}
              onAddAssignment={store.addCraftsmanAssignment}
              onDeleteAssignment={store.deleteCraftsmanAssignment}
              onDeletePayment={store.deleteCraftsmanPayment}
            />
          )}

          {activeTab === 'materials' && (
            <MaterialsView
              data={store.data}
              onOpenQuickModal={(m, siteId) => handleOpenQuickModal(m, siteId)}
              onToggleCreditSettled={store.toggleMaterialCreditSettled}
              onDeleteMaterialInvoice={store.deleteMaterialInvoice}
            />
          )}
        </main>
      </div>

      {/* Fixed Mobile Bottom 4-Tab Bar */}
      <nav
        aria-label="شريط التنقل السفلي"
        className="lg:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 backdrop-blur-md border-t border-slate-200 pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  if (item.id !== 'sites') setSelectedSiteId(null);
                  if (item.id !== 'craftsmen') setSelectedCraftsmanId(null);
                }}
                className={`min-h-[48px] flex flex-col items-center justify-center gap-1 transition-colors ${
                  active ? 'text-amber-700' : 'text-slate-500 hover:text-slate-900'
                }`}
              >
                <Icon className={`w-[22px] h-[22px] ${active ? 'stroke-[2.4]' : 'stroke-[1.8]'}`} />
                <span className="text-[11px] font-bold tracking-tight whitespace-nowrap">
                  {item.shortLabel}
                </span>
              </button>
            );
          })}
        </div>
      </nav>

      {/* Toast Feedback */}
      {store.toast && (
        <div
          role="status"
          className={`fixed bottom-20 lg:bottom-6 left-4 right-4 sm:right-auto sm:w-96 z-50 px-4 py-3 rounded-xl shadow-lg border text-xs font-bold flex items-center justify-between gap-3 ${
            store.toast.type === 'warning'
              ? 'bg-amber-900 text-white border-amber-800'
              : 'bg-slate-900 text-white border-slate-800'
          }`}
        >
          <span>{store.toast.message}</span>
          <button
            type="button"
            onClick={store.dismissToast}
            className="text-slate-300 hover:text-white px-2 py-1"
          >
            إغلاق
          </button>
        </div>
      )}

      {/* Quick Action Modals */}
      <QuickActionModals
        activeModal={quickModal}
        onClose={() => setQuickModal(null)}
        data={store.data}
        defaultSiteId={modalSiteId}
        defaultCraftsmanId={modalCraftsmanId}
        onAddClientPayment={store.addClientPayment}
        onAddCraftsmanPayment={store.addCraftsmanPayment}
        onAddMaterialInvoice={store.addMaterialInvoice}
        onAddSite={store.addSite}
      />

      {/* Backup & Export Modal */}
      <BackupModal
        open={backupOpen}
        onClose={() => setBackupOpen(false)}
        data={store.data}
        onRestore={store.restoreBackup}
        onResetSeed={store.resetToSeed}
        onClearAll={store.clearAllData}
      />

      {/* iOS Safari Install Guide */}
      <ModalSheet
        open={iosGuideOpen}
        onClose={() => setIosGuideOpen(false)}
        title="تثبيت تطبيق Al-Israa على الآيفون"
      >
        <div className="space-y-3 text-sm text-slate-700 leading-relaxed">
          <p>لإضافة التطبيق إلى الشاشة الرئيسية والعمل بسرعة من الموقع:</p>
          <ol className="list-decimal list-inside space-y-2 text-xs font-semibold text-slate-800">
            <li>اضغط على زر المشاركة (Share) في شريط متصفح Safari بالأسفل.</li>
            <li>مرر للأسفل واختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).</li>
            <li>اضغط «إضافة» ليظهر أيقونة التطبيق باسم Al-Israa.</li>
          </ol>
        </div>
      </ModalSheet>
    </div>
  );
}
