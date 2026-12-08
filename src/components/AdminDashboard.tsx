import { useMemo, useRef, useState } from 'react';
import {
  Camera,
  Edit3,
  Eye,
  EyeOff,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  KeyRound,
  Loader2,
  LogOut,
  Moon,
  Plus,
  RefreshCw,
  RotateCcw,
  Search,
  Settings,
  SlidersHorizontal,
  Sun,
  Trash2,
  UserPlus,
  Vote,
  X,
} from 'lucide-react';
import type { AdminSessionState } from '../App';
import {
  deleteAdminUserAdmin,
  deleteCandidateAdmin,
  deleteVoteAdmin,
  fetchAdminDashboard,
  getConnectionMode,
  PRESET_PORTRAITS,
  resetSimulationDemo,
  resetVotesAdmin,
  saveAdminUserAdmin,
  saveCandidateAdmin,
  updateSettingsAdmin,
  uploadCandidatePhotoAdmin,
} from '../lib/electionService';
import { exportResultsToPdf, exportResultsToXlsx } from '../lib/exportService';
import type {
  AdminDashboardData,
  AdminRole,
  AdminUser,
  Candidate,
  ElectionStatus,
  ToastMessage,
  VoteRecord,
} from '../types/election';
import { CandidateAvatar } from './CandidateAvatar';

interface AdminDashboardProps {
  session: AdminSessionState | null;
  isDark: boolean;
  onToggleTheme: () => void;
  onSessionChange: (next: AdminSessionState | null) => void;
  onOpenSetup: () => void;
  onGoToVote: () => void;
  onPublicDataChanged: () => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

type AdminTab = 'voters' | 'candidates' | 'users' | 'settings';

export function AdminDashboard({
  session,
  isDark,
  onToggleTheme,
  onSessionChange,
  onOpenSetup,
  onGoToVote,
  onPublicDataChanged,
  onNotify,
}: AdminDashboardProps) {
  const [usernameInput, setUsernameInput] = useState('superadmin');
  const [pinInput, setPinInput] = useState('');
  const [showPin, setShowPin] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState('');

  const [loading, setLoading] = useState(false);
  const [activeTab, setActiveTab] = useState<AdminTab>('voters');

  // Filter & Search Voters
  const [searchQuery, setSearchQuery] = useState('');
  const [filterBlok, setFilterBlok] = useState('ALL');
  const [filterKandidat, setFilterKandidat] = useState('ALL');

  // Candidate Form Modal (Superadmin)
  const [candModalOpen, setCandModalOpen] = useState(false);
  const [editingCandId, setEditingCandId] = useState<string | null>(null);
  const [candNomor, setCandNomor] = useState(1);
  const [candNama, setCandNama] = useState('');
  const [candVisiMisi, setCandVisiMisi] = useState('');
  const [candFotoUrl, setCandFotoUrl] = useState('');
  const [savingCand, setSavingCand] = useState(false);
  const [uploadingPhoto, setUploadingPhoto] = useState(false);
  const [uploadPhotoInfo, setUploadPhotoInfo] = useState('');
  const [uploadPhotoError, setUploadPhotoError] = useState('');
  const galleryInputRef = useRef<HTMLInputElement | null>(null);
  const cameraInputRef = useRef<HTMLInputElement | null>(null);

  // Admin User Form Modal (Superadmin)
  const [userModalOpen, setUserModalOpen] = useState(false);
  const [editingUserId, setEditingUserId] = useState<string | null>(null);
  const [userUsername, setUserUsername] = useState('');
  const [userNama, setUserNama] = useState('');
  const [userRole, setUserRole] = useState<AdminRole>('admin');
  const [userPin, setUserPin] = useState('');
  const [userAktif, setUserAktif] = useState(true);
  const [savingUser, setSavingUser] = useState(false);

  // Settings Form (Superadmin)
  const [settingJudul, setSettingJudul] = useState(session?.dashboard.meta.judul || '');
  const [settingPeriode, setSettingPeriode] = useState(session?.dashboard.meta.periode || '');
  const [settingStatus, setSettingStatus] = useState<ElectionStatus>(
    session?.dashboard.meta.status || 'Dibuka'
  );
  const [savingSettings, setSavingSettings] = useState(false);

  // Confirmation dialogs
  const [confirmResetOpen, setConfirmResetOpen] = useState(false);
  const [voteToDelete, setVoteToDelete] = useState<VoteRecord | null>(null);
  const [candToDelete, setCandToDelete] = useState<Candidate | null>(null);
  const [userToDelete, setUserToDelete] = useState<AdminUser | null>(null);

  const connectionMode = getConnectionMode();
  const dashboard = session?.dashboard || null;
  const creds = session?.creds || null;
  const isSuperadmin = dashboard?.currentUser.role === 'superadmin';

  const applyDashboard = (nextDash: AdminDashboardData, nextCreds = creds) => {
    if (!nextCreds) return;
    onSessionChange({ creds: nextCreds, dashboard: nextDash });
    setSettingJudul(nextDash.meta.judul);
    setSettingPeriode(nextDash.meta.periode);
    setSettingStatus(nextDash.meta.status);
  };

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!usernameInput.trim() || !pinInput.trim()) {
      setAuthError('Masukkan username dan PIN.');
      return;
    }
    setAuthLoading(true);
    setAuthError('');

    try {
      const nextCreds = { username: usernameInput.trim(), pin: pinInput.trim() };
      const data = await fetchAdminDashboard(nextCreds);
      applyDashboard(data, nextCreds);
      setActiveTab('voters');
      setPinInput('');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Username atau PIN tidak valid.');
    } finally {
      setAuthLoading(false);
    }
  };

  const handleRefresh = async () => {
    if (!creds) return;
    setLoading(true);
    try {
      const data = await fetchAdminDashboard(creds);
      applyDashboard(data);
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal memuat dashboard',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleLogout = () => {
    onSessionChange(null);
    setPinInput('');
    setAuthError('');
    setActiveTab('voters');
  };

  const uniqueBloks = useMemo(() => {
    if (!dashboard) return [];
    const set = new Set(dashboard.votes.map((v) => v.blok).filter(Boolean));
    return Array.from(set).sort();
  }, [dashboard]);

  const filteredVotes = useMemo(() => {
    if (!dashboard) return [];
    const q = searchQuery.trim().toLowerCase();
    return dashboard.votes.filter((v) => {
      if (filterBlok !== 'ALL' && v.blok !== filterBlok) return false;
      if (filterKandidat !== 'ALL' && v.kandidatId !== filterKandidat) return false;
      if (!q) return true;
      return (
        v.namaPemilih.toLowerCase().includes(q) ||
        v.blok.toLowerCase().includes(q) ||
        v.nomorRumah.toLowerCase().includes(q) ||
        v.kandidatNama.toLowerCase().includes(q)
      );
    });
  }, [dashboard, searchQuery, filterBlok, filterKandidat]);

  const leadingCandidate = useMemo(() => {
    if (!dashboard || dashboard.summary.perKandidat.length === 0) return null;
    const sorted = [...dashboard.summary.perKandidat].sort(
      (a, b) => b.jumlahSuara - a.jumlahSuara
    );
    if (sorted[0].jumlahSuara === 0) return null;
    return sorted[0];
  }, [dashboard]);

  // Candidate CRUD Handlers (Superadmin)
  const openAddCandidate = () => {
    setEditingCandId(null);
    setCandNomor((dashboard?.candidates.length || 0) + 1);
    setCandNama('');
    setCandVisiMisi('');
    setCandFotoUrl('');
    setUploadPhotoInfo('');
    setUploadPhotoError('');
    setCandModalOpen(true);
  };

  const openEditCandidate = (cand: Candidate) => {
    setEditingCandId(cand.id);
    setCandNomor(cand.nomorUrut);
    setCandNama(cand.nama);
    setCandVisiMisi(cand.visiMisi);
    setCandFotoUrl(cand.fotoUrl);
    setUploadPhotoInfo('');
    setUploadPhotoError('');
    setCandModalOpen(true);
  };

  const handlePhotoFileSelected = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const inputEl = e.target;
    const file = inputEl.files?.[0];
    if (!file || !creds) {
      inputEl.value = '';
      return;
    }

    setUploadingPhoto(true);
    setUploadPhotoInfo('');
    setUploadPhotoError('');
    try {
      const result = await uploadCandidatePhotoAdmin(
        creds,
        file,
        candNama || `kandidat_${candNomor}`
      );
      setCandFotoUrl(result.fotoUrl);
      const infoMsg =
        result.mode === 'sheets'
          ? `Tersimpan di folder Drive "${result.folderName || 'Database'}"`
          : 'Foto siap digunakan (Mode Simulasi Lokal)';
      setUploadPhotoInfo(infoMsg);
      onNotify({
        type: 'success',
        title: 'Foto kandidat berhasil diproses',
        description: infoMsg,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengunggah foto kandidat.';
      setUploadPhotoInfo('');
      setUploadPhotoError(msg);
      onNotify({
        type: 'error',
        title: 'Unggah foto gagal',
        description: msg,
      });
    } finally {
      inputEl.value = '';
      setUploadingPhoto(false);
    }
  };

  const handleSaveCandidate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creds) return;
    setSavingCand(true);
    try {
      const updated = await saveCandidateAdmin(creds, {
        id: editingCandId || undefined,
        nomorUrut: candNomor,
        nama: candNama,
        visiMisi: candVisiMisi,
        fotoUrl: candFotoUrl,
      });
      applyDashboard(updated);
      setCandModalOpen(false);
      onPublicDataChanged();
      onNotify({
        type: 'success',
        title: editingCandId ? 'Kandidat diperbarui' : 'Kandidat ditambahkan',
        description: candNama,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menyimpan kandidat',
        description: err instanceof Error ? err.message : 'Periksa kembali input Anda.',
      });
    } finally {
      setSavingCand(false);
    }
  };

  const handleConfirmDeleteCandidate = async () => {
    if (!creds || !candToDelete) return;
    setLoading(true);
    try {
      const updated = await deleteCandidateAdmin(creds, candToDelete.id);
      applyDashboard(updated);
      setCandToDelete(null);
      onPublicDataChanged();
      onNotify({
        type: 'success',
        title: 'Kandidat dihapus',
        description: candToDelete.nama,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menghapus kandidat',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Vote Management (Superadmin)
  const handleConfirmDeleteVote = async () => {
    if (!creds || !voteToDelete) return;
    setLoading(true);
    try {
      const updated = await deleteVoteAdmin(creds, voteToDelete);
      applyDashboard(updated);
      setVoteToDelete(null);
      onPublicDataChanged();
      onNotify({
        type: 'success',
        title: 'Data suara dihapus',
        description: `Blok ${voteToDelete.blok} No. ${voteToDelete.nomorRumah}`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menghapus suara',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setLoading(false);
    }
  };

  const handleConfirmResetVotes = async () => {
    if (!creds) return;
    setLoading(true);
    try {
      const updated = await resetVotesAdmin(creds);
      applyDashboard(updated);
      setConfirmResetOpen(false);
      onPublicDataChanged();
      onNotify({
        type: 'success',
        title: 'Seluruh data suara telah direset',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal mereset suara',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Settings (Superadmin)
  const handleSaveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creds) return;
    setSavingSettings(true);
    try {
      const updated = await updateSettingsAdmin(creds, {
        judul: settingJudul,
        periode: settingPeriode,
        status: settingStatus,
      });
      applyDashboard(updated);
      onPublicDataChanged();
      onNotify({
        type: 'success',
        title: 'Pengaturan pemilihan disimpan',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menyimpan pengaturan',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setSavingSettings(false);
    }
  };

  const handleResetDemo = () => {
    if (!creds) return;
    try {
      const fresh = resetSimulationDemo(creds);
      applyDashboard(fresh);
      onPublicDataChanged();
      onNotify({
        type: 'info',
        title: 'Data simulasi lokal dipulihkan',
        description: '12 suara contoh dan 3 kandidat awal siap diuji.',
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal memulihkan simulasi',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    }
  };

  // Admin User Management (Superadmin)
  const openAddUser = () => {
    setEditingUserId(null);
    setUserUsername('');
    setUserNama('');
    setUserRole('admin');
    setUserPin('');
    setUserAktif(true);
    setUserModalOpen(true);
  };

  const openEditUser = (u: AdminUser) => {
    setEditingUserId(u.id);
    setUserUsername(u.username);
    setUserNama(u.nama);
    setUserRole(u.role);
    setUserPin('');
    setUserAktif(u.aktif);
    setUserModalOpen(true);
  };

  const handleSaveUser = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!creds) return;
    setSavingUser(true);
    try {
      const res = await saveAdminUserAdmin(creds, {
        id: editingUserId || undefined,
        username: userUsername,
        nama: userNama,
        role: userRole,
        pin: userPin.trim() || undefined,
        aktif: userAktif,
      });
      applyDashboard(res.dashboard, res.updatedSelfCreds || creds);
      setUserModalOpen(false);
      onNotify({
        type: 'success',
        title: editingUserId ? 'User admin diperbarui' : 'User admin ditambahkan',
        description: `${userNama} (${userRole})`,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menyimpan user admin',
        description: err instanceof Error ? err.message : 'Periksa kembali data user.',
      });
    } finally {
      setSavingUser(false);
    }
  };

  const handleConfirmDeleteUser = async () => {
    if (!creds || !userToDelete) return;
    setLoading(true);
    try {
      const updated = await deleteAdminUserAdmin(creds, userToDelete.id);
      applyDashboard(updated);
      setUserToDelete(null);
      onNotify({
        type: 'success',
        title: 'User admin dihapus',
        description: userToDelete.username,
      });
    } catch (err) {
      onNotify({
        type: 'error',
        title: 'Gagal menghapus user',
        description: err instanceof Error ? err.message : 'Terjadi kesalahan.',
      });
    } finally {
      setLoading(false);
    }
  };

  // Screen Login Admin / Superadmin
  if (!session || !dashboard) {
    return (
      <main className="max-w-md mx-auto px-4 py-10 sm:py-20">
        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl p-5 sm:p-8 space-y-6 transition-colors">
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-3">
              <div className="w-11 h-11 rounded-xl bg-slate-100 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 flex items-center justify-center text-slate-800 dark:text-slate-200">
                <KeyRound className="w-5 h-5" />
              </div>
              <button
                type="button"
                onClick={onToggleTheme}
                aria-label={isDark ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
                className="min-h-[40px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors inline-flex items-center gap-1.5"
              >
                {isDark ? (
                  <>
                    <Sun className="w-3.5 h-3.5 text-amber-400" />
                    <span>Terang</span>
                  </>
                ) : (
                  <>
                    <Moon className="w-3.5 h-3.5" />
                    <span>Gelap</span>
                  </>
                )}
              </button>
            </div>
            <h1 className="text-xl font-bold text-slate-900 dark:text-white tracking-tight">
              Masuk Panel Panitia RT
            </h1>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Masuk sebagai <strong>Superadmin</strong> atau <strong>Admin</strong> menggunakan
              username dan PIN yang terdaftar.
            </p>
          </div>

          <form onSubmit={handleLogin} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Username
              </label>
              <input
                id="admin-username"
                type="text"
                required
                value={usernameInput}
                onChange={(e) => setUsernameInput(e.target.value)}
                placeholder="superadmin atau admin"
                autoComplete="username"
                className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] focus:border-emerald-700 dark:focus:border-emerald-500"
              />
            </div>

            <div>
              <label
                htmlFor="admin-pin"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
              >
                PIN Akses
              </label>
              <div className="relative">
                <input
                  id="admin-pin"
                  type={showPin ? 'text' : 'password'}
                  required
                  value={pinInput}
                  onChange={(e) => setPinInput(e.target.value)}
                  placeholder="Masukkan PIN"
                  autoComplete="current-password"
                  className="w-full min-h-[44px] pl-3.5 pr-11 py-2.5 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] focus:border-emerald-700 dark:focus:border-emerald-500 font-mono-tabular"
                />
                <button
                  type="button"
                  onClick={() => setShowPin((v) => !v)}
                  className="absolute right-1.5 top-1/2 -translate-y-1/2 min-w-[36px] min-h-[36px] flex items-center justify-center text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200 rounded-lg"
                  aria-label={showPin ? 'Sembunyikan PIN' : 'Tampilkan PIN'}
                >
                  {showPin ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                {connectionMode === 'simulation'
                  ? 'Mode Simulasi · Superadmin: superadmin / 999999 · Admin: admin / 123456'
                  : 'Username dan PIN diverifikasi langsung dari sheet AdminUsers.'}
              </p>
            </div>

            {authError && (
              <p role="alert" className="text-xs font-medium text-red-600 dark:text-red-400">
                {authError}
              </p>
            )}

            <button
              type="submit"
              disabled={authLoading}
              className="w-full min-h-[46px] px-5 py-2.5 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors disabled:opacity-60 shadow-sm"
            >
              {authLoading ? 'Memverifikasi Akun...' : 'Masuk ke Dashboard'}
            </button>
          </form>
        </div>
      </main>
    );
  }

  return (
    <main className="max-w-7xl mx-auto px-4 sm:px-6 py-5 sm:py-8 space-y-6">
      {/* Header Admin / Superadmin */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 pb-5 border-b border-slate-200 dark:border-slate-800">
        <div>
          <p className="text-xs font-medium text-slate-500 dark:text-slate-400">
            {isSuperadmin ? 'Superadmin' : 'Admin'} · {dashboard.currentUser.nama} (@
            {dashboard.currentUser.username}) ·{' '}
            <span>
              {dashboard.mode === 'sheets' ? 'Google Spreadsheet' : 'Mode Simulasi Lokal'}
            </span>
          </p>
          <h1 className="text-xl sm:text-2xl font-bold text-[#071724] dark:text-white tracking-tight mt-0.5">
            {dashboard.meta.judul}
          </h1>
        </div>

        <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={onGoToVote}
            className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white ref-disc-gradient hover:opacity-95 rounded-full transition-opacity inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm"
          >
            <Vote className="w-3.5 h-3.5" />
            <span>Ikut Memilih</span>
          </button>

          <button
            type="button"
            onClick={handleRefresh}
            disabled={loading}
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0F1B26] border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
            <span>Sinkronkan</span>
          </button>

          {isSuperadmin && (
            <button
              type="button"
              onClick={onOpenSetup}
              className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0F1B26] border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
            >
              <SlidersHorizontal className="w-3.5 h-3.5" />
              <span>Menu Setup</span>
            </button>
          )}

          <button
            type="button"
            onClick={onToggleTheme}
            className="min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-[#0F1B26] border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
          >
            {isDark ? (
              <>
                <Sun className="w-3.5 h-3.5 text-amber-400" />
                <span>Mode Terang</span>
              </>
            ) : (
              <>
                <Moon className="w-3.5 h-3.5" />
                <span>Mode Gelap</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={handleLogout}
            className={`min-h-[40px] px-3.5 py-2 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap ${
              isSuperadmin ? 'col-span-2 sm:col-span-1' : ''
            }`}
          >
            <LogOut className="w-3.5 h-3.5" />
            <span>Keluar</span>
          </button>
        </div>
      </div>

      {dashboard.mode === 'simulation' && (
        <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="space-y-0.5 text-xs sm:text-sm text-amber-950 dark:text-amber-100">
            <p className="font-semibold">
              Mode Simulasi Lokal Aktif — Data Hanya Tersimpan di Perangkat Ini
            </p>
            <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
              Suara yang diisi dari HP atau perangkat lain tidak akan masuk ke Google Spreadsheet
              sebelum URL Web App Google Apps Script dihubungkan.
            </p>
          </div>
          {isSuperadmin && (
            <button
              type="button"
              onClick={onOpenSetup}
              className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] rounded-full transition-colors whitespace-nowrap shrink-0"
            >
              Hubungkan Spreadsheet
            </button>
          )}
        </div>
      )}

      {/* 4-Column KPI Strip */}
      <section className="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4">
        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Total Suara Masuk</p>
          <p className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {dashboard.summary.totalSuara}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Blok Berpartisipasi</p>
          <p className="text-2xl sm:text-3xl font-display font-bold text-slate-900 dark:text-white font-mono-tabular mt-1">
            {dashboard.summary.perBlok.length}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 min-w-0">
          <p className="text-xs text-slate-500 dark:text-slate-400">Unggul Sementara</p>
          <p className="text-sm sm:text-lg font-semibold text-[#435BFF] dark:text-[#818CF8] truncate mt-1.5">
            {leadingCandidate ? leadingCandidate.nama : 'Belum ada suara'}
          </p>
        </div>

        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5">
          <p className="text-xs text-slate-500 dark:text-slate-400">Status Pemilihan</p>
          <p
            className={`text-sm sm:text-lg font-semibold mt-1.5 ${
              dashboard.meta.status === 'Dibuka'
                ? 'text-emerald-700 dark:text-emerald-400'
                : 'text-[#FF4D2D]'
            }`}
          >
            {dashboard.meta.status}
          </p>
        </div>
      </section>

      {/* Ringkasan Perolehan & Sebaran Per Blok */}
      <section className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Perolehan per Kandidat
          </h2>
          <div className="space-y-3">
            {dashboard.summary.perKandidat.map((k) => (
              <div key={k.id} className="space-y-1">
                <div className="flex items-center justify-between gap-2 text-xs sm:text-sm">
                  <span className="font-medium text-slate-800 dark:text-slate-200 truncate">
                    {String(k.nomorUrut).padStart(2, '0')}. {k.nama}
                  </span>
                  <span className="font-mono-tabular text-slate-700 dark:text-slate-300 shrink-0">
                    <strong className="text-slate-900 dark:text-white">{k.jumlahSuara}</strong> suara
                    ({k.persentase.toFixed(1)}%)
                  </span>
                </div>
                <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full ref-disc-gradient rounded-full transition-all"
                    style={{ width: `${Math.max(k.persentase, k.jumlahSuara > 0 ? 3 : 0)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 space-y-4">
          <h2 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Sebaran Suara per Blok
          </h2>
          {dashboard.summary.perBlok.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada suara masuk dari blok manapun.
            </p>
          ) : (
            <div className="space-y-3">
              {dashboard.summary.perBlok.map((b) => {
                const maxVal = Math.max(...dashboard.summary.perBlok.map((x) => x.jumlahSuara), 1);
                const pct = Math.round((b.jumlahSuara / maxVal) * 100);
                return (
                  <div key={b.blok} className="space-y-1">
                    <div className="flex items-center justify-between text-xs sm:text-sm">
                      <span className="font-medium text-slate-800 dark:text-slate-200">
                        Blok {b.blok}
                      </span>
                      <span className="font-mono-tabular text-slate-700 dark:text-slate-300">
                        <strong className="text-slate-900 dark:text-white">{b.jumlahSuara}</strong>{' '}
                        rumah
                      </span>
                    </div>
                    <div className="w-full h-2 bg-slate-100 dark:bg-slate-800 rounded-full overflow-hidden">
                      <div
                        className="h-full bg-sky-700 dark:bg-sky-500 rounded-full transition-all"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Segmented Navigation Tabs (Role-aware, scrollable on narrow mobile) */}
      <div className="w-full overflow-x-auto no-scrollbar">
        <div className="inline-flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800/80 rounded-xl">
          <button
            type="button"
            onClick={() => setActiveTab('voters')}
            className={`min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
              activeTab === 'voters'
                ? 'bg-white dark:bg-[#0F1B26] text-slate-900 dark:text-white shadow-xs'
                : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
            }`}
          >
            Data Pemilih &amp; Export ({dashboard.votes.length})
          </button>

          {isSuperadmin && (
            <>
              <button
                type="button"
                onClick={() => setActiveTab('candidates')}
                className={`min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'candidates'
                    ? 'bg-white dark:bg-[#0F1B26] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Kelola Kandidat ({dashboard.candidates.length})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('users')}
                className={`min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'users'
                    ? 'bg-white dark:bg-[#0F1B26] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                User Admin ({dashboard.adminUsers?.length || 0})
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('settings')}
                className={`min-h-[38px] px-3.5 sm:px-4 py-1.5 text-xs sm:text-sm font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 ${
                  activeTab === 'settings'
                    ? 'bg-white dark:bg-[#0F1B26] text-slate-900 dark:text-white shadow-xs'
                    : 'text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white'
                }`}
              >
                Pengaturan &amp; Setup
              </button>
            </>
          )}
        </div>
      </div>

      {/* TAB 1: DATA PEMILIH & EXPORT (Admin & Superadmin) */}
      {activeTab === 'voters' && (
        <section className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-slate-200 dark:border-slate-800 flex flex-col xl:flex-row xl:items-center justify-between gap-3">
            <div className="grid grid-cols-2 sm:flex sm:items-center gap-2.5 flex-1">
              <div className="relative col-span-2 sm:flex-1 sm:max-w-sm">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari nama, blok, no. rumah..."
                  className="w-full min-h-[40px] pl-9 pr-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <select
                value={filterBlok}
                onChange={(e) => setFilterBlok(e.target.value)}
                aria-label="Filter berdasarkan blok"
                className="min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
              >
                <option value="ALL">Semua Blok</option>
                {uniqueBloks.map((b) => (
                  <option key={b} value={b}>
                    Blok {b}
                  </option>
                ))}
              </select>

              <select
                value={filterKandidat}
                onChange={(e) => setFilterKandidat(e.target.value)}
                aria-label="Filter berdasarkan kandidat"
                className="min-h-[40px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
              >
                <option value="ALL">Semua Kandidat</option>
                {dashboard.candidates.map((c) => (
                  <option key={c.id} value={c.id}>
                    {String(c.nomorUrut).padStart(2, '0')}. {c.nama}
                  </option>
                ))}
              </select>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => {
                  exportResultsToXlsx(dashboard);
                  onNotify({
                    type: 'success',
                    title: 'Laporan XLSX diunduh',
                    description: 'Berisi ringkasan hasil, sebaran blok, dan daftar pemilih.',
                  });
                }}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white ref-disc-gradient hover:opacity-95 rounded-full transition-opacity inline-flex items-center justify-center gap-1.5 whitespace-nowrap shadow-sm"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export XLSX</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  exportResultsToPdf(dashboard);
                  onNotify({
                    type: 'success',
                    title: 'Laporan PDF diunduh',
                    description: 'Dokumen hasil pemilihan siap dicetak.',
                  });
                }}
                className="min-h-[40px] px-4 py-2 text-xs font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] dark:hover:bg-slate-200 rounded-full transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap"
              >
                <FileText className="w-3.5 h-3.5" />
                <span>Export PDF</span>
              </button>

              {isSuperadmin && (
                <button
                  type="button"
                  disabled={dashboard.votes.length === 0}
                  onClick={() => setConfirmResetOpen(true)}
                  className="col-span-2 sm:col-span-1 min-h-[40px] px-3.5 py-2 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800/80 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-xl transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap disabled:opacity-50"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Reset Suara</span>
                </button>
              )}
            </div>
          </div>

          {filteredVotes.length === 0 ? (
            <div className="p-10 text-center text-sm text-slate-500 dark:text-slate-400">
              {dashboard.votes.length === 0
                ? 'Belum ada suara yang masuk.'
                : 'Tidak ada data pemilih yang cocok dengan filter pencarian.'}
            </div>
          ) : (
            <>
              {/* Tabel Desktop & Tablet */}
              <div className="hidden md:block overflow-x-auto">
                <table className="w-full text-left border-collapse">
                  <thead>
                    <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                      <th className="py-3 px-4">Waktu Vote</th>
                      <th className="py-3 px-4">Nama Pemilih</th>
                      <th className="py-3 px-4">Blok</th>
                      <th className="py-3 px-4">No. Rumah</th>
                      <th className="py-3 px-4">Kandidat Pilihan</th>
                      {isSuperadmin && <th className="py-3 px-4 text-right">Aksi</th>}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                    {filteredVotes.map((v, idx) => (
                      <tr
                        key={`${v.timestamp}-${v.blok}-${v.nomorRumah}-${idx}`}
                        className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                      >
                        <td className="py-3 px-4 font-mono-tabular text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap">
                          {new Date(v.timestamp).toLocaleString('id-ID', {
                            day: '2-digit',
                            month: 'short',
                            hour: '2-digit',
                            minute: '2-digit',
                          })}
                          {v.updatedAt ? ' (diubah)' : ''}
                        </td>
                        <td className="py-3 px-4 font-medium text-slate-900 dark:text-slate-100">
                          {v.namaPemilih}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-slate-700 dark:text-slate-300">
                          {v.blok}
                        </td>
                        <td className="py-3 px-4 font-mono-tabular text-slate-700 dark:text-slate-300">
                          {v.nomorRumah}
                        </td>
                        <td className="py-3 px-4 text-slate-800 dark:text-slate-200">
                          {v.kandidatNama}
                        </td>
                        {isSuperadmin && (
                          <td className="py-3 px-4 text-right">
                            <button
                              type="button"
                              onClick={() => setVoteToDelete(v)}
                              className="p-2 text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg transition-colors"
                              title="Hapus suara ini"
                              aria-label={`Hapus suara ${v.namaPemilih}`}
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </td>
                        )}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Daftar Kartu Mobile */}
              <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
                {filteredVotes.map((v, idx) => (
                  <div
                    key={`${v.timestamp}-${v.blok}-${v.nomorRumah}-${idx}`}
                    className="p-4 flex items-start justify-between gap-3"
                  >
                    <div className="space-y-1 min-w-0">
                      <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                        {v.namaPemilih}
                      </p>
                      <p className="text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
                        Blok {v.blok} No. {v.nomorRumah} ·{' '}
                        {new Date(v.timestamp).toLocaleString('id-ID', {
                          day: '2-digit',
                          month: 'short',
                          hour: '2-digit',
                          minute: '2-digit',
                        })}
                        {v.updatedAt ? ' · diubah' : ''}
                      </p>
                      <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400 pt-0.5">
                        Pilihan: {v.kandidatNama}
                      </p>
                    </div>
                    {isSuperadmin && (
                      <button
                        type="button"
                        onClick={() => setVoteToDelete(v)}
                        className="min-w-[40px] min-h-[40px] flex items-center justify-center text-slate-400 hover:text-red-600 dark:hover:text-red-400 rounded-lg shrink-0"
                        aria-label={`Hapus suara ${v.namaPemilih}`}
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    )}
                  </div>
                ))}
              </div>
            </>
          )}
        </section>
      )}

      {/* TAB 2: KELOLA KANDIDAT (Khusus Superadmin) */}
      {activeTab === 'candidates' && isSuperadmin && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Tambah atau perbarui profil kandidat Ketua RT yang tampil di bilik suara warga.
            </p>
            <button
              type="button"
              onClick={openAddCandidate}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <Plus className="w-4 h-4" />
              <span>Tambah Kandidat</span>
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {dashboard.candidates.map((cand) => (
              <div
                key={cand.id}
                className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-4 sm:p-5 flex items-start gap-3.5 sm:gap-4"
              >
                <CandidateAvatar
                  nama={cand.nama}
                  nomorUrut={cand.nomorUrut}
                  fotoUrl={cand.fotoUrl}
                  size="md"
                />
                <div className="flex-1 min-w-0 space-y-1.5">
                  <div>
                    <p className="text-xs font-mono-tabular text-slate-500 dark:text-slate-400">
                      Nomor Urut {String(cand.nomorUrut).padStart(2, '0')} · {cand.id}
                    </p>
                    <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                      {cand.nama}
                    </h3>
                  </div>
                  <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {cand.visiMisi}
                  </p>
                  <div className="flex items-center gap-2 pt-2">
                    <button
                      type="button"
                      onClick={() => openEditCandidate(cand)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Edit3 className="w-3.5 h-3.5" />
                      <span>Edit</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setCandToDelete(cand)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg inline-flex items-center gap-1.5 transition-colors"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>Hapus</span>
                    </button>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* TAB 3: KELOLA USER ADMIN (Khusus Superadmin) */}
      {activeTab === 'users' && isSuperadmin && (
        <section className="space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div>
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Kelola Akun Panitia
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300">
                Tambah, ubah peran, ganti PIN, atau nonaktifkan akun Admin dan Superadmin.
              </p>
            </div>
            <button
              type="button"
              onClick={openAddUser}
              className="min-h-[42px] px-4 py-2 text-sm font-medium text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 self-start sm:self-auto"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tambah User Admin</span>
            </button>
          </div>

          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl overflow-hidden">
            {/* Desktop & Tablet Table */}
            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-slate-50 dark:bg-slate-800/70 border-b border-slate-200 dark:border-slate-800 text-xs font-semibold text-slate-600 dark:text-slate-300">
                    <th className="py-3 px-4">Username</th>
                    <th className="py-3 px-4">Nama Lengkap</th>
                    <th className="py-3 px-4">Peran (Role)</th>
                    <th className="py-3 px-4">Status</th>
                    <th className="py-3 px-4 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800 text-sm">
                  {(dashboard.adminUsers || []).map((u) => (
                    <tr
                      key={u.id}
                      className="hover:bg-slate-50/80 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono-tabular font-medium text-slate-900 dark:text-slate-100">
                        {u.username}
                      </td>
                      <td className="py-3 px-4 text-slate-800 dark:text-slate-200">{u.nama}</td>
                      <td className="py-3 px-4 text-slate-700 dark:text-slate-300">
                        {u.role === 'superadmin' ? 'Superadmin' : 'Admin'}
                      </td>
                      <td className="py-3 px-4 text-xs font-medium">
                        <span
                          className={
                            u.aktif
                              ? 'text-emerald-700 dark:text-emerald-400'
                              : 'text-slate-400 dark:text-slate-500'
                          }
                        >
                          {u.aktif ? 'Aktif' : 'Nonaktif'}
                        </span>
                      </td>
                      <td className="py-3 px-4 text-right">
                        <div className="inline-flex items-center gap-1.5">
                          <button
                            type="button"
                            onClick={() => openEditUser(u)}
                            className="min-h-[34px] px-3 py-1 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                          >
                            Edit
                          </button>
                          {u.id !== dashboard.currentUser.id && (
                            <button
                              type="button"
                              onClick={() => setUserToDelete(u)}
                              className="min-h-[34px] px-3 py-1 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                            >
                              Hapus
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {/* Mobile Card List */}
            <div className="md:hidden divide-y divide-slate-100 dark:divide-slate-800">
              {(dashboard.adminUsers || []).map((u) => (
                <div key={u.id} className="p-4 flex items-start justify-between gap-3">
                  <div className="space-y-1 min-w-0">
                    <p className="text-sm font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {u.nama}
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 font-mono-tabular">
                      @{u.username} · {u.role === 'superadmin' ? 'Superadmin' : 'Admin'}
                    </p>
                    <p
                      className={`text-xs font-medium ${
                        u.aktif
                          ? 'text-emerald-700 dark:text-emerald-400'
                          : 'text-slate-400 dark:text-slate-500'
                      }`}
                    >
                      {u.aktif ? 'Aktif' : 'Nonaktif'}
                    </p>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => openEditUser(u)}
                      className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                      Edit
                    </button>
                    {u.id !== dashboard.currentUser.id && (
                      <button
                        type="button"
                        onClick={() => setUserToDelete(u)}
                        className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 hover:bg-red-100 dark:hover:bg-red-900/50 rounded-lg transition-colors"
                      >
                        Hapus
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>
      )}

      {/* TAB 4: PENGATURAN & SETUP (Khusus Superadmin) */}
      {activeTab === 'settings' && isSuperadmin && (
        <section className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <form
            onSubmit={handleSaveSettings}
            className="lg:col-span-7 bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4"
          >
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Informasi &amp; Status Pemilihan
            </h2>

            <div>
              <label
                htmlFor="set-judul"
                className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
              >
                Judul Pemilihan
              </label>
              <input
                id="set-judul"
                type="text"
                required
                value={settingJudul}
                onChange={(e) => setSettingJudul(e.target.value)}
                className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="set-periode"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Periode Kepengurusan
                </label>
                <input
                  id="set-periode"
                  type="text"
                  required
                  value={settingPeriode}
                  onChange={(e) => setSettingPeriode(e.target.value)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <div>
                <label
                  htmlFor="set-status"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1.5"
                >
                  Status Pemungutan Suara
                </label>
                <select
                  id="set-status"
                  value={settingStatus}
                  onChange={(e) => setSettingStatus(e.target.value as ElectionStatus)}
                  className="w-full min-h-[44px] px-3.5 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                >
                  <option value="Dibuka">Dibuka (Warga Dapat Memilih)</option>
                  <option value="Ditutup">Ditutup (Rekap Saja)</option>
                </select>
              </div>
            </div>

            <div className="pt-2">
              <button
                type="submit"
                disabled={savingSettings}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2.5 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors disabled:opacity-60"
              >
                {savingSettings ? 'Menyimpan...' : 'Simpan Pengaturan'}
              </button>
            </div>
          </form>

          <div className="lg:col-span-5 bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-xl p-5 sm:p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Settings className="w-4 h-4 text-slate-700 dark:text-slate-300" />
              <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
                Menu Setup &amp; Koneksi Database
              </h2>
            </div>
            <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
              Menu ini hanya tampil bagi Superadmin. Saat ini aplikasi berjalan menggunakan{' '}
              <strong>
                {dashboard.mode === 'sheets'
                  ? 'Google Spreadsheet melalui Apps Script'
                  : 'Mode Simulasi Lokal di Browser'}
              </strong>
              .
            </p>
            <div className="space-y-2.5 pt-1">
              <button
                type="button"
                onClick={onOpenSetup}
                className="w-full min-h-[44px] px-4 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors inline-flex items-center justify-center gap-2"
              >
                <SlidersHorizontal className="w-4 h-4" />
                <span>Buka Menu Setup Google Sheets</span>
              </button>

              {dashboard.mode === 'simulation' && (
                <button
                  type="button"
                  onClick={handleResetDemo}
                  className="w-full min-h-[44px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 hover:bg-slate-50 dark:hover:bg-slate-700 rounded-xl transition-colors inline-flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  <span>Pulihkan Data Contoh Simulasi</span>
                </button>
              )}
            </div>
          </div>
        </section>
      )}

      {/* Modal Tambah / Edit Kandidat (Superadmin) */}
      {candModalOpen && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-lg max-h-[90vh] overflow-y-auto p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingCandId ? 'Edit Profil Kandidat' : 'Tambah Kandidat Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setCandModalOpen(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveCandidate} className="space-y-4">
              <div className="flex items-center gap-4">
                <CandidateAvatar
                  nama={candNama || 'Kandidat'}
                  nomorUrut={candNomor}
                  fotoUrl={candFotoUrl}
                  size="lg"
                />
                <div className="flex-1 space-y-1">
                  <p className="text-xs font-medium text-slate-700 dark:text-slate-200">
                    Pratinjau Foto Profil
                  </p>
                  <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                    Anda dapat menempel URL foto publik atau mengunggah langsung dari galeri/kamera
                    perangkat.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                <div>
                  <label
                    htmlFor="cand-num"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                  >
                    No. Urut
                  </label>
                  <input
                    id="cand-num"
                    type="number"
                    min={1}
                    required
                    value={candNomor}
                    onChange={(e) => setCandNomor(Number(e.target.value))}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                  />
                </div>
                <div className="sm:col-span-2">
                  <label
                    htmlFor="cand-name"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                  >
                    Nama Kandidat
                  </label>
                  <input
                    id="cand-name"
                    type="text"
                    required
                    value={candNama}
                    onChange={(e) => setCandNama(e.target.value)}
                    placeholder="Contoh: H. Budi Santoso"
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="cand-visi"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                >
                  Visi &amp; Misi Singkat
                </label>
                <textarea
                  id="cand-visi"
                  rows={3}
                  required
                  value={candVisiMisi}
                  onChange={(e) => setCandVisiMisi(e.target.value)}
                  placeholder="Tuliskan program unggulan kandidat..."
                  className="w-full px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <div className="space-y-2.5">
                <label
                  htmlFor="cand-foto"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200"
                >
                  Foto Kandidat (URL atau Ambil dari Perangkat / Galeri)
                </label>

                <input
                  ref={galleryInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePhotoFileSelected}
                  className="hidden"
                />
                <input
                  ref={cameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePhotoFileSelected}
                  className="hidden"
                />

                <div className="flex flex-col sm:flex-row sm:flex-wrap gap-2">
                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => galleryInputRef.current?.click()}
                    className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium text-emerald-800 dark:text-emerald-200 bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800 hover:bg-emerald-100 dark:hover:bg-emerald-900/60 rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    {uploadingPhoto ? (
                      <Loader2 className="w-4 h-4 animate-spin" />
                    ) : (
                      <ImagePlus className="w-4 h-4" />
                    )}
                    <span>
                      {uploadingPhoto ? 'Mengunggah Foto...' : 'Pilih dari Galeri / Perangkat'}
                    </span>
                  </button>

                  <button
                    type="button"
                    disabled={uploadingPhoto}
                    onClick={() => cameraInputRef.current?.click()}
                    className="min-h-[42px] px-3.5 py-2 text-xs sm:text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-60"
                  >
                    <Camera className="w-4 h-4" />
                    <span>Ambil Foto Kamera</span>
                  </button>
                </div>

                {uploadPhotoInfo && (
                  <p className="text-xs font-medium text-emerald-700 dark:text-emerald-400">
                    {uploadPhotoInfo}
                  </p>
                )}
                {uploadPhotoError && (
                  <p
                    role="alert"
                    className="text-xs font-medium text-red-700 dark:text-red-300 bg-red-50 dark:bg-red-950/50 border border-red-200 dark:border-red-800 rounded-lg px-3 py-2 leading-relaxed"
                  >
                    {uploadPhotoError}
                  </p>
                )}

                <input
                  id="cand-foto"
                  type="text"
                  value={candFotoUrl}
                  onChange={(e) => {
                    setCandFotoUrl(e.target.value);
                    setUploadPhotoInfo('');
                    setUploadPhotoError('');
                  }}
                  placeholder="https://... (atau gunakan tombol di atas)"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />

                <p className="text-[11px] text-slate-500 dark:text-slate-400 leading-relaxed">
                  {dashboard.mode === 'sheets'
                    ? 'Foto dari perangkat/galeri otomatis disimpan di folder Google Drive yang sama dengan file Spreadsheet database.'
                    : 'Dalam Mode Simulasi Lokal, foto diproses secara lokal.'}
                </p>

                <div className="flex flex-wrap gap-1.5">
                  {PRESET_PORTRAITS.map((p, idx) => (
                    <button
                      key={p.url}
                      type="button"
                      onClick={() => {
                        setCandFotoUrl(p.url);
                        setUploadPhotoInfo('');
                        setUploadPhotoError('');
                      }}
                      className="px-2.5 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 rounded-lg transition-colors"
                    >
                      Potret {idx + 1}
                    </button>
                  ))}
                  {candFotoUrl && (
                    <button
                      type="button"
                      onClick={() => {
                        setCandFotoUrl('');
                        setUploadPhotoInfo('');
                        setUploadPhotoError('');
                      }}
                      className="px-2.5 py-1.5 text-xs bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 text-slate-600 dark:text-slate-300 rounded-lg transition-colors"
                    >
                      Hapus Foto
                    </button>
                  )}
                </div>
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setCandModalOpen(false)}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingCand || uploadingPhoto}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full disabled:opacity-60"
                >
                  {savingCand ? 'Menyimpan...' : 'Simpan Kandidat'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Tambah / Edit User Admin (Superadmin) */}
      {userModalOpen && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-md p-5 sm:p-6 space-y-5 shadow-xl">
            <div className="flex items-center justify-between gap-3">
              <h2 className="text-lg font-semibold text-slate-900 dark:text-slate-100">
                {editingUserId ? 'Edit User Admin' : 'Tambah User Admin Baru'}
              </h2>
              <button
                type="button"
                onClick={() => setUserModalOpen(false)}
                className="min-w-[36px] min-h-[36px] rounded-lg text-slate-500 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 flex items-center justify-center"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleSaveUser} className="space-y-4">
              <div>
                <label
                  htmlFor="adm-username"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                >
                  Username
                </label>
                <input
                  id="adm-username"
                  type="text"
                  required
                  value={userUsername}
                  onChange={(e) => setUserUsername(e.target.value.toLowerCase().replace(/\s+/g, ''))}
                  placeholder="Contoh: sekretaris_rt"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <div>
                <label
                  htmlFor="adm-nama"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                >
                  Nama Lengkap
                </label>
                <input
                  id="adm-nama"
                  type="text"
                  required
                  value={userNama}
                  onChange={(e) => setUserNama(e.target.value)}
                  placeholder="Contoh: Bapak Andi Wijaya"
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label
                    htmlFor="adm-role"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                  >
                    Peran (Role)
                  </label>
                  <select
                    id="adm-role"
                    value={userRole}
                    onChange={(e) => setUserRole(e.target.value as AdminRole)}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                  >
                    <option value="admin">Admin</option>
                    <option value="superadmin">Superadmin</option>
                  </select>
                </div>

                <div>
                  <label
                    htmlFor="adm-aktif"
                    className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                  >
                    Status Akun
                  </label>
                  <select
                    id="adm-aktif"
                    value={userAktif ? 'Ya' : 'Tidak'}
                    onChange={(e) => setUserAktif(e.target.value === 'Ya')}
                    className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                  >
                    <option value="Ya">Aktif</option>
                    <option value="Tidak">Nonaktif</option>
                  </select>
                </div>
              </div>

              <div>
                <label
                  htmlFor="adm-pin"
                  className="block text-sm font-medium text-slate-800 dark:text-slate-200 mb-1"
                >
                  {editingUserId ? 'PIN Baru (Opsional)' : 'PIN Login (Minimal 4 Karakter)'}
                </label>
                <input
                  id="adm-pin"
                  type="password"
                  required={!editingUserId}
                  minLength={4}
                  value={userPin}
                  onChange={(e) => setUserPin(e.target.value)}
                  placeholder={editingUserId ? 'Kosongkan jika tidak diubah' : 'Masukkan PIN'}
                  className="w-full min-h-[42px] px-3 py-2 text-sm bg-white dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 font-mono-tabular focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8]"
                />
              </div>

              <div className="flex flex-col-reverse sm:flex-row justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setUserModalOpen(false)}
                  className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
                >
                  Batal
                </button>
                <button
                  type="submit"
                  disabled={savingUser}
                  className="w-full sm:w-auto min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full disabled:opacity-60"
                >
                  {savingUser ? 'Menyimpan...' : 'Simpan User'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Suara */}
      {voteToDelete && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Hapus Data Suara?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Suara atas nama <strong>{voteToDelete.namaPemilih}</strong> (Blok{' '}
              {voteToDelete.blok} No. {voteToDelete.nomorRumah}) akan dihapus.
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => setVoteToDelete(null)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteVote}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl"
              >
                Hapus Suara
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus Kandidat */}
      {candToDelete && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Hapus Kandidat?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Kandidat <strong>{candToDelete.nama}</strong> akan dihapus dari daftar pemilihan.
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => setCandToDelete(null)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteCandidate}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl"
              >
                Hapus Kandidat
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Hapus User Admin */}
      {userToDelete && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Hapus User Admin?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Akun <strong>@{userToDelete.username}</strong> ({userToDelete.nama}) akan dihapus dan
              tidak dapat masuk lagi.
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => setUserToDelete(null)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmDeleteUser}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl"
              >
                Hapus User
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modal Konfirmasi Reset Semua Suara */}
      {confirmResetOpen && isSuperadmin && (
        <div
          className="fixed inset-0 z-50 bg-slate-950/60 dark:bg-slate-950/80 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-2xl w-full max-w-sm p-5 sm:p-6 space-y-4 shadow-xl">
            <h2 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Reset Semua Data Suara?
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-300">
              Tindakan ini akan menghapus seluruh {dashboard.votes.length} suara yang masuk di sheet{' '}
              <code className="px-1 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                Suara
              </code>
              . Data kandidat tetap dipertahankan.
            </p>
            <div className="flex flex-col-reverse sm:flex-row justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmResetOpen(false)}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-xl"
              >
                Batal
              </button>
              <button
                type="button"
                onClick={handleConfirmResetVotes}
                className="w-full sm:w-auto min-h-[40px] px-4 py-2 text-sm font-semibold text-white bg-red-600 hover:bg-red-700 rounded-xl"
              >
                Ya, Reset Semua
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
