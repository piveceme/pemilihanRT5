import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  Database,
  ExternalLink,
  Link2,
  Loader2,
  X,
} from 'lucide-react';
import { CODE_GS_SOURCE } from '../lib/codeGsTemplate';
import {
  getConfigSource,
  getGasUrl,
  saveGasConnection,
  validateGasUrl,
} from '../lib/electionService';
import type { AdminCredentials } from '../types/election';

interface SetupGuideModalProps {
  open: boolean;
  creds: AdminCredentials;
  onClose: () => void;
  onConnectionSaved: () => void;
}

export function SetupGuideModal({
  open,
  creds,
  onClose,
  onConnectionSaved,
}: SetupGuideModalProps) {
  const [urlInput, setUrlInput] = useState(() => getGasUrl());
  const [errorMsg, setErrorMsg] = useState('');
  const [saving, setSaving] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copiedShareLink, setCopiedShareLink] = useState(false);

  // Jika PIN Superadmin di Google Spreadsheet berbeda dengan PIN login simulasi saat pertama kali menghubungkan
  const [needsSheetAuth, setNeedsSheetAuth] = useState(false);
  const [sheetUsername, setSheetUsername] = useState(creds.username);
  const [sheetPin, setSheetPin] = useState('');

  useEffect(() => {
    if (open) {
      setUrlInput(getGasUrl());
      setErrorMsg('');
      setNeedsSheetAuth(false);
      setSheetUsername(creds.username);
      setSheetPin('');
    }
  }, [open, creds.username]);

  if (!open) return null;

  const currentGasUrl = getGasUrl();
  const configSource = getConfigSource();
  const shareUrl = currentGasUrl
    ? `${window.location.origin}/?gas=${encodeURIComponent(currentGasUrl)}`
    : '';

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateGasUrl(urlInput);
    if (!check.valid) {
      setErrorMsg(check.error || 'URL tidak valid.');
      return;
    }

    setErrorMsg('');
    setSaving(true);
    try {
      const authCreds =
        needsSheetAuth && sheetPin.trim()
          ? { username: sheetUsername.trim() || creds.username, pin: sheetPin.trim() }
          : creds;

      await saveGasConnection(check.cleanUrl, authCreds);
      setNeedsSheetAuth(false);
      onConnectionSaved();
      onClose();
    } catch (err) {
      const errObj = err as Error & { code?: string };
      if (errObj.code === 'UNAUTHORIZED') {
        setNeedsSheetAuth(true);
      }
      setErrorMsg(
        errObj.message || 'Gagal menguji atau menyimpan URL Google Apps Script.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleUseSimulation = async () => {
    setErrorMsg('');
    setSaving(true);
    try {
      await saveGasConnection('', creds);
      setUrlInput('');
      setNeedsSheetAuth(false);
      onConnectionSaved();
      onClose();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : 'Gagal beralih ke Mode Simulasi Lokal.'
      );
    } finally {
      setSaving(false);
    }
  };

  const handleCopyCode = async () => {
    try {
      await navigator.clipboard.writeText(CODE_GS_SOURCE);
      setCopied(true);
      setTimeout(() => setCopied(false), 2200);
    } catch {
      // Fallback jika clipboard diblokir browser
    }
  };

  const handleCopyShareLink = async () => {
    if (!shareUrl) return;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedShareLink(true);
      setTimeout(() => setCopiedShareLink(false), 2400);
    } catch {
      // Fallback
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 bg-[#07111A]/65 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="setup-modal-title"
    >
      <div className="bg-white dark:bg-[#0F1B26] border border-slate-200/80 dark:border-slate-800 rounded-3xl w-full max-w-3xl max-h-[90vh] flex flex-col overflow-hidden shadow-2xl">
        <div className="flex items-center justify-between gap-3 px-5 py-4 border-b border-slate-200 dark:border-slate-800">
          <div className="flex items-center gap-2.5 min-w-0">
            <Database className="w-5 h-5 text-[#435BFF] dark:text-[#818CF8] shrink-0" />
            <h2
              id="setup-modal-title"
              className="text-base sm:text-lg font-bold text-[#071724] dark:text-white truncate"
            >
              Koneksi Google Spreadsheet &amp; Setup Apps Script
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-w-[40px] min-h-[40px] rounded-xl text-slate-500 dark:text-slate-400 hover:text-[#071724] dark:hover:text-white hover:bg-[#ECEFF4] dark:hover:bg-slate-800 flex items-center justify-center transition-colors shrink-0"
            aria-label="Tutup panduan setup"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-4 sm:p-6 space-y-6">
          {/* Status Koneksi Lintas Perangkat */}
          {currentGasUrl ? (
            <div className="bg-emerald-50 dark:bg-emerald-950/35 border border-emerald-200 dark:border-emerald-800/70 rounded-2xl p-4 space-y-2.5">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="w-5 h-5 text-emerald-700 dark:text-emerald-400 shrink-0 mt-0.5" />
                <div className="space-y-1 min-w-0">
                  <p className="text-sm font-semibold text-emerald-950 dark:text-emerald-100">
                    {configSource === 'env'
                      ? 'Terhubung Permanen ke Google Spreadsheet (Environment Server)'
                      : configSource === 'server'
                        ? 'Terhubung ke Google Spreadsheet (Aktif untuk Semua Perangkat)'
                        : 'Terhubung ke Google Spreadsheet (Browser Lokal)'}
                  </p>
                  <p className="text-xs text-emerald-800 dark:text-emerald-300/90 leading-relaxed">
                    Setiap warga yang membuka web ini dari HP atau perangkat lain otomatis mengirim
                    suara ke Google Spreadsheet yang sama melalui server aplikasi.
                  </p>
                </div>
              </div>

              {shareUrl && (
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1 border-t border-emerald-200/70 dark:border-emerald-800/50">
                  <span className="text-[11px] text-emerald-800 dark:text-emerald-300">
                    Opsional: salin tautan pemilih dengan auto-konek Spreadsheet untuk dibagikan ke
                    grup WhatsApp RT.
                  </span>
                  <button
                    type="button"
                    onClick={handleCopyShareLink}
                    className="min-h-[36px] px-3.5 py-1.5 text-xs font-semibold text-emerald-900 dark:text-emerald-100 bg-white dark:bg-emerald-900/50 border border-emerald-300 dark:border-emerald-700 hover:bg-emerald-100 dark:hover:bg-emerald-900 rounded-full inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0 transition-colors"
                  >
                    {copiedShareLink ? (
                      <>
                        <Check className="w-3.5 h-3.5" />
                        <span>Link Pemilih Tersalin</span>
                      </>
                    ) : (
                      <>
                        <Link2 className="w-3.5 h-3.5" />
                        <span>Salin Link Pemilih</span>
                      </>
                    )}
                  </button>
                </div>
              )}
            </div>
          ) : (
            <div className="bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 flex items-start gap-2.5">
              <AlertTriangle className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="text-sm font-semibold text-amber-950 dark:text-amber-100">
                  Mode Simulasi Lokal Aktif (Data Tidak Masuk ke Spreadsheet)
                </p>
                <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
                  Saat ini aplikasi belum dihubungkan ke Google Apps Script, sehingga data hanya
                  tersimpan di penyimpanan browser perangkat masing-masing. Tempel URL Web App di
                  bawah lalu klik <strong>Simpan &amp; Hubungkan</strong> agar seluruh perangkat
                  tersinkron ke Google Spreadsheet.
                </p>
              </div>
            </div>
          )}

          {/* Form URL Web App */}
          <form
            onSubmit={handleSave}
            className="space-y-3 bg-[#F4F6FA] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4"
          >
            <label
              htmlFor="gas-url-input"
              className="block text-sm font-semibold text-[#071724] dark:text-white"
            >
              URL Web App Google Apps Script
            </label>
            <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
              Tempel URL deployment Web App Anda (berawalan{' '}
              <code className="px-1 py-0.5 rounded bg-white dark:bg-slate-900 font-mono text-[11px]">
                https://script.google.com/macros/s/.../exec
              </code>
              ). Server akan langsung menguji koneksi dan menyimpannya untuk seluruh perangkat.
            </p>
            <input
              id="gas-url-input"
              type="url"
              disabled={saving}
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B1622] border border-slate-300 dark:border-slate-700 rounded-2xl text-[#071724] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] font-mono disabled:opacity-60"
            />

            {needsSheetAuth && (
              <div className="bg-white dark:bg-[#0B1622] border border-indigo-200 dark:border-indigo-800 rounded-2xl p-3.5 space-y-3">
                <p className="text-xs font-semibold text-[#071724] dark:text-white">
                  Verifikasi Akun Superadmin di Google Spreadsheet
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label
                      htmlFor="sheet-auth-user"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      Username Superadmin Spreadsheet
                    </label>
                    <input
                      id="sheet-auth-user"
                      type="text"
                      value={sheetUsername}
                      onChange={(e) => setSheetUsername(e.target.value)}
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F4F6FA] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-[#071724] dark:text-white"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="sheet-auth-pin"
                      className="block text-xs font-medium text-slate-600 dark:text-slate-300 mb-1"
                    >
                      PIN Superadmin Spreadsheet
                    </label>
                    <input
                      id="sheet-auth-pin"
                      type="password"
                      value={sheetPin}
                      onChange={(e) => setSheetPin(e.target.value)}
                      placeholder="Masukkan PIN di sheet AdminUsers"
                      className="w-full min-h-[40px] px-3 py-1.5 text-sm bg-[#F4F6FA] dark:bg-slate-800 border border-slate-300 dark:border-slate-700 rounded-xl text-[#071724] dark:text-white font-mono-tabular"
                    />
                  </div>
                </div>
              </div>
            )}

            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400 leading-relaxed">
                {errorMsg}
              </p>
            )}

            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                disabled={saving}
                className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors whitespace-nowrap inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {saving && <Loader2 className="w-4 h-4 animate-spin" />}
                <span>{saving ? 'Menguji & Menyimpan...' : 'Simpan & Hubungkan'}</span>
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={handleUseSimulation}
                className="min-h-[42px] px-5 py-2 text-sm font-medium text-[#071724] dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors whitespace-nowrap disabled:opacity-60"
              >
                Gunakan Mode Simulasi Lokal
              </button>
            </div>
          </form>

          {/* Langkah Setup Singkat */}
          <div className="space-y-3">
            <h3 className="text-base font-semibold text-slate-900 dark:text-slate-100">
              Langkah Setup Google Spreadsheet (5 Menit)
            </h3>
            <ol className="space-y-2.5 text-sm text-slate-700 dark:text-slate-300 list-decimal pl-5 leading-relaxed">
              <li>
                Buat file <strong>Google Spreadsheet</strong> baru di Google Drive (misalnya beri
                nama <em>Database Pemilihan RT 05</em>).
              </li>
              <li>
                Buka menu <strong>Extensions (Ekstensi)</strong> &rarr;{' '}
                <strong>Apps Script</strong>.
              </li>
              <li>
                Hapus isi default di file{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  Code.gs
                </code>
                , lalu salin dan tempel kode{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  Code.gs
                </code>{' '}
                di bawah ini. Simpan (<kbd className="px-1 py-0.5 rounded border border-slate-300 dark:border-slate-700 text-xs">Ctrl+S</kbd>).
              </li>
              <li>
                Pilih fungsi{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  setupSpreadsheet
                </code>{' '}
                di toolbar atas editor Apps Script, lalu klik <strong>Run</strong> (dan setujui izin
                akses Google Sheets &amp; Google Drive bila diminta) untuk membuat sheet{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  Kandidat
                </code>
                ,{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  Suara
                </code>
                ,{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  Pengaturan
                </code>
                , dan{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  AdminUsers
                </code>{' '}
                secara otomatis (akun awal:{' '}
                <code className="font-mono-tabular font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">
                  superadmin / 999999
                </code>{' '}
                dan{' '}
                <code className="font-mono-tabular font-semibold px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs">
                  admin / 123456
                </code>
                ).
              </li>
              <li>
                Klik <strong>Deploy</strong> &rarr; <strong>New deployment</strong> &rarr; pilih tipe{' '}
                <strong>Web app</strong>. Pada bagian <em>Execute as</em> pilih <strong>Me</strong>,
                dan pada <em>Who has access</em> pilih <strong>Anyone</strong>. Salin URL Web App
                yang muncul dan tempelkan pada kolom di atas.
              </li>
              <li>
                Saat Anda klik <strong>Simpan &amp; Hubungkan</strong> di mode preview, URL otomatis
                tersimpan ke file konfigurasi proyek sehingga saat web di-deploy sudah langsung
                terhubung tanpa perlu setting ulang. Anda juga dapat mengisi variabel{' '}
                <code className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-xs font-mono">
                  GAS_WEBAPP_URL
                </code>{' '}
                di menu Secrets/Environment bila diperlukan.
              </li>
            </ol>
          </div>

          {/* Code.gs Preview + Copy */}
          <div className="space-y-2.5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                Kode Google Apps Script (Code.gs)
              </span>
              <div className="flex flex-wrap items-center gap-2">
                <a
                  href="https://script.google.com/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="min-h-[38px] px-3 py-1.5 text-xs font-medium text-slate-700 dark:text-slate-200 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  <span>Buka Apps Script</span>
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={handleCopyCode}
                  className="min-h-[38px] px-4 py-1.5 text-xs font-semibold text-white bg-[#071724] dark:ref-disc-gradient hover:bg-[#102638] rounded-full inline-flex items-center gap-1.5 transition-colors whitespace-nowrap"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 dark:text-white" />
                      <span>Tersalin</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Salin Code.gs</span>
                    </>
                  )}
                </button>
              </div>
            </div>

            <pre className="bg-[#071724] dark:bg-[#050C14] border border-slate-800 text-slate-100 text-xs font-mono p-4 rounded-2xl overflow-x-auto max-h-72 leading-relaxed">
              <code>{CODE_GS_SOURCE}</code>
            </pre>
          </div>
        </div>
      </div>
    </div>
  );
}
