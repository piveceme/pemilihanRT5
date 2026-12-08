import { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  BarChart3,
  CheckCircle2,
  Info,
  Moon,
  Shield,
  SlidersHorizontal,
  Sun,
  Vote,
  X,
} from 'lucide-react';
import { AdminDashboard } from './components/AdminDashboard';
import { SetupGuideModal } from './components/SetupGuideModal';
import { VoterPortal } from './components/VoterPortal';
import { fetchPublicSummary, initElectionConfig } from './lib/electionService';
import { useTheme } from './lib/useTheme';
import type {
  AdminCredentials,
  AdminDashboardData,
  PublicElectionData,
  ToastMessage,
} from './types/election';

type ViewMode = 'voter' | 'admin';

export interface AdminSessionState {
  creds: AdminCredentials;
  dashboard: AdminDashboardData;
}

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const [viewMode, setViewMode] = useState<ViewMode>('voter');
  const [publicData, setPublicData] = useState<PublicElectionData | null>(null);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState('');
  const [setupOpen, setSetupOpen] = useState(false);
  const [toasts, setToasts] = useState<ToastMessage[]>([]);
  const [adminSession, setAdminSession] = useState<AdminSessionState | null>(null);

  const isSuperadmin = adminSession?.dashboard.currentUser.role === 'superadmin';

  const pushToast = useCallback((toast: Omit<ToastMessage, 'id'>) => {
    const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
    setToasts((prev) => [...prev, { ...toast, id }]);
    setTimeout(() => {
      setToasts((prev) => prev.filter((t) => t.id !== id));
    }, 4500);
  }, []);

  const loadPublicData = useCallback(async () => {
    setLoading(true);
    setLoadError('');
    try {
      const data = await fetchPublicSummary();
      setPublicData(data);
    } catch (err) {
      const msg =
        err instanceof Error
          ? err.message
          : 'Gagal terhubung ke Google Spreadsheet. Periksa URL Apps Script Anda.';
      setLoadError(msg);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      await initElectionConfig();
      if (active) {
        await loadPublicData();
      }
    })();
    return () => {
      active = false;
    };
  }, [loadPublicData]);

  const scrollToSection = (sectionId: string) => {
    if (viewMode !== 'voter') {
      setViewMode('voter');
      setTimeout(() => {
        document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
      }, 80);
      return;
    }
    document.getElementById(sectionId)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#ECEFF4] text-[#071724] dark:bg-[#07111A] dark:text-slate-100 transition-colors duration-200">
      {/* Top Navigation Bar — 3 Zones */}
      <header className="bg-[#F4F6FA]/90 dark:bg-[#0B1622]/90 backdrop-blur-md border-b border-slate-200/80 dark:border-slate-800/80 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 h-16 flex items-center justify-between gap-4 sm:gap-8">
          <button
            type="button"
            onClick={() => setViewMode('voter')}
            className="inline-flex items-center gap-2.5 font-display text-lg sm:text-xl font-extrabold tracking-tight text-[#071724] dark:text-white whitespace-nowrap shrink-0 text-left"
          >
            <img
              src="/assets/aistudio/e7f42b7a-35ae-4495-a596-cb97916c0e9a_28418b2d.png"
              alt="Logo RT 05 RW 05"
              className="w-8 h-8 rounded-lg object-contain bg-white p-0.5 border border-slate-200 dark:border-slate-700 shrink-0"
            />
            <span>Pemilu RT</span>
          </button>

          <nav
            aria-label="Navigasi utama"
            className="hidden md:flex items-center gap-7 text-sm font-medium text-slate-600 dark:text-slate-300"
          >
            <button
              type="button"
              onClick={() => scrollToSection('bilik-suara')}
              className="hover:text-[#071724] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Bilik Suara
            </button>
            <button
              type="button"
              onClick={() => scrollToSection('rekapitulasi')}
              className="hover:text-[#071724] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
            >
              Rekapitulasi
            </button>
            {isSuperadmin && (
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="hover:text-[#071724] dark:hover:text-white hover:underline underline-offset-4 transition-colors whitespace-nowrap shrink-0"
              >
                Menu Setup
              </button>
            )}
          </nav>

          <div className="shrink-0">
            <button
              type="button"
              onClick={() => setViewMode((m) => (m === 'voter' ? 'admin' : 'voter'))}
              className="min-h-[40px] px-4 sm:px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] dark:hover:bg-slate-200 rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              {viewMode === 'voter'
                ? adminSession
                  ? 'Dashboard Admin'
                  : 'Masuk Admin'
                : 'Bilik Suara'}
            </button>
          </div>
        </div>
      </header>

      {/* Konten Utama */}
      <div className="flex-1">
        {viewMode === 'admin' ? (
          <AdminDashboard
            session={adminSession}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onSessionChange={setAdminSession}
            onOpenSetup={() => {
              if (isSuperadmin) setSetupOpen(true);
            }}
            onGoToVote={() => setViewMode('voter')}
            onPublicDataChanged={loadPublicData}
            onNotify={pushToast}
          />
        ) : loadError ? (
          <main className="max-w-xl mx-auto px-4 py-12 sm:py-16">
            <div className="bg-white dark:bg-[#0F1B26] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-6 sm:p-8 space-y-4 ref-card-shadow">
              <div className="flex items-start gap-3 text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-5 h-5 shrink-0 mt-0.5" />
                <div className="space-y-1">
                  <h1 className="text-lg font-semibold text-[#071724] dark:text-slate-100">
                    Gagal Memuat Data Pemilihan
                  </h1>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {loadError}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={loadPublicData}
                  className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] rounded-full transition-colors"
                >
                  Coba Muat Ulang
                </button>
              </div>
            </div>
          </main>
        ) : !publicData ? (
          <main className="max-w-6xl mx-auto px-4 sm:px-6 py-8 sm:py-10 space-y-8">
            <div className="h-10 w-64 bg-slate-200/80 dark:bg-slate-800 rounded-xl animate-pulse" />
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              <div className="h-72 bg-white dark:bg-[#0F1B26] rounded-3xl animate-pulse" />
              <div className="h-72 bg-white dark:bg-[#0F1B26] rounded-3xl animate-pulse" />
              <div className="h-72 bg-white dark:bg-[#0F1B26] rounded-3xl animate-pulse" />
            </div>
          </main>
        ) : (
          <VoterPortal
            data={publicData}
            loading={loading}
            isDark={isDark}
            onToggleTheme={toggleTheme}
            onRefresh={loadPublicData}
            onDataUpdated={setPublicData}
            onNotify={pushToast}
          />
        )}
      </div>

      {/* Footer Sederhana */}
      <footer className="border-t border-slate-200/80 dark:border-slate-800/80 bg-[#F4F6FA] dark:bg-[#0B1622] mt-12 pb-20 md:pb-6 transition-colors">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-5 flex flex-col sm:flex-row items-center justify-between gap-3 text-xs text-slate-500 dark:text-slate-400">
          <div className="flex items-center gap-3">
            <span className="h-0.5 w-6 bg-[#FF4D2D] rounded-full shrink-0" aria-hidden="true" />
            <p className="text-center sm:text-left">
              Sistem Pemilihan Ketua RT · Privasi data pemilih dilindungi dari tampilan publik.
            </p>
          </div>
          <div className="flex flex-wrap items-center justify-center gap-4">
            <button
              type="button"
              onClick={toggleTheme}
              className="inline-flex items-center gap-1.5 hover:text-[#071724] dark:hover:text-white underline underline-offset-4 transition-colors"
            >
              {isDark ? <Sun className="w-3.5 h-3.5" /> : <Moon className="w-3.5 h-3.5" />}
              <span>{isDark ? 'Mode Terang' : 'Mode Gelap'}</span>
            </button>
            {isSuperadmin && (
              <button
                type="button"
                onClick={() => setSetupOpen(true)}
                className="hover:text-[#071724] dark:hover:text-white underline underline-offset-4 transition-colors"
              >
                Menu Setup Google Sheets &amp; Code.gs
              </button>
            )}
          </div>
        </div>
      </footer>

      {/* Mobile Bottom Thumb Navigation */}
      <nav
        aria-label="Navigasi seluler"
        className="md:hidden fixed bottom-0 left-0 right-0 z-40 h-15 bg-white/95 dark:bg-[#0B1622]/95 backdrop-blur-md border-t border-slate-200 dark:border-slate-800 transition-colors"
      >
        <div
          className={`grid h-full ${
            viewMode === 'admin' && isSuperadmin ? 'grid-cols-4' : 'grid-cols-3'
          }`}
        >
          <button
            type="button"
            onClick={() => scrollToSection('bilik-suara')}
            className={`flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium transition-colors ${
              viewMode === 'voter'
                ? 'text-[#4F46E5] dark:text-[#818CF8]'
                : 'text-slate-600 dark:text-slate-400 hover:text-[#071724] dark:hover:text-white'
            }`}
          >
            <Vote className="w-4 h-4" />
            <span className="whitespace-nowrap">Bilik Suara</span>
          </button>

          {viewMode === 'voter' ? (
            <button
              type="button"
              onClick={() => scrollToSection('rekapitulasi')}
              className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-[#071724] dark:hover:text-white transition-colors"
            >
              <BarChart3 className="w-4 h-4" />
              <span className="whitespace-nowrap">Rekap</span>
            </button>
          ) : (
            <>
              <button
                type="button"
                onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
                className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-[#4F46E5] dark:text-[#818CF8] transition-colors"
              >
                <Shield className="w-4 h-4" />
                <span className="whitespace-nowrap">Panel</span>
              </button>
              {isSuperadmin && (
                <button
                  type="button"
                  onClick={() => setSetupOpen(true)}
                  className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-[#071724] dark:hover:text-white transition-colors"
                >
                  <SlidersHorizontal className="w-4 h-4" />
                  <span className="whitespace-nowrap">Setup</span>
                </button>
              )}
            </>
          )}

          <button
            type="button"
            onClick={toggleTheme}
            aria-label={isDark ? 'Aktifkan mode terang' : 'Aktifkan mode gelap'}
            className="flex flex-col items-center justify-center gap-0.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-[#071724] dark:hover:text-white transition-colors"
          >
            {isDark ? <Sun className="w-4 h-4 text-amber-400" /> : <Moon className="w-4 h-4" />}
            <span className="whitespace-nowrap">{isDark ? 'Terang' : 'Gelap'}</span>
          </button>
        </div>
      </nav>

      {/* Modal Setup Google Apps Script — hanya dapat diakses ketika login sebagai Superadmin */}
      {isSuperadmin && adminSession && (
        <SetupGuideModal
          open={setupOpen}
          creds={adminSession.creds}
          onClose={() => setSetupOpen(false)}
          onConnectionSaved={() => {
            loadPublicData();
            pushToast({
              type: 'success',
              title: 'Koneksi database diperbarui',
              description: 'Seluruh perangkat kini menggunakan konfigurasi database terbaru.',
            });
          }}
        />
      )}

      {/* Toast Notifications */}
      <div
        aria-live="polite"
        className="fixed bottom-20 md:bottom-4 right-0 sm:right-4 z-50 flex flex-col gap-2 max-w-sm w-full pointer-events-none px-4 sm:px-0"
      >
        {toasts.map((t) => (
          <div
            key={t.id}
            className="pointer-events-auto bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-700 rounded-2xl p-3.5 shadow-xl flex items-start gap-2.5"
          >
            {t.type === 'success' && (
              <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
            )}
            {t.type === 'error' && (
              <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            )}
            {t.type === 'info' && (
              <Info className="w-4 h-4 text-[#4F46E5] dark:text-[#818CF8] shrink-0 mt-0.5" />
            )}
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-[#071724] dark:text-slate-100">{t.title}</p>
              {t.description && (
                <p className="text-xs text-slate-600 dark:text-slate-300 mt-0.5">
                  {t.description}
                </p>
              )}
            </div>
            <button
              type="button"
              onClick={() => setToasts((prev) => prev.filter((item) => item.id !== t.id))}
              className="text-slate-400 hover:text-[#071724] dark:hover:text-slate-200 p-1"
              aria-label="Tutup notifikasi"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        ))}
      </div>
    </div>
  );
}
