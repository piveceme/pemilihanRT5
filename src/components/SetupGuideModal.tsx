import { useState } from 'react';
import { Check, Copy, Database, ExternalLink, X } from 'lucide-react';
import { CODE_GS_SOURCE } from '../lib/codeGsTemplate';
import { getGasUrl, setGasUrl, validateGasUrl } from '../lib/electionService';

interface SetupGuideModalProps {
  open: boolean;
  onClose: () => void;
  onConnectionSaved: () => void;
}

export function SetupGuideModal({ open, onClose, onConnectionSaved }: SetupGuideModalProps) {
  const [urlInput, setUrlInput] = useState(() => getGasUrl());
  const [errorMsg, setErrorMsg] = useState('');
  const [copied, setCopied] = useState(false);

  if (!open) return null;

  const handleSave = (e: React.FormEvent) => {
    e.preventDefault();
    const check = validateGasUrl(urlInput);
    if (!check.valid) {
      setErrorMsg(check.error || 'URL tidak valid.');
      return;
    }
    setErrorMsg('');
    setGasUrl(check.cleanUrl);
    onConnectionSaved();
    onClose();
  };

  const handleUseSimulation = () => {
    setUrlInput('');
    setErrorMsg('');
    setGasUrl('');
    onConnectionSaved();
    onClose();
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
              Tempel URL deployment Web App Anda di bawah ini. Jika dikosongkan, aplikasi otomatis
              berjalan dalam <strong>Mode Simulasi Lokal</strong> menggunakan penyimpanan browser
              untuk uji coba.
            </p>
            <input
              id="gas-url-input"
              type="url"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="https://script.google.com/macros/s/AKfycb.../exec"
              className="w-full min-h-[44px] px-3.5 py-2.5 text-sm bg-white dark:bg-[#0B1622] border border-slate-300 dark:border-slate-700 rounded-2xl text-[#071724] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] font-mono"
            />
            {errorMsg && (
              <p className="text-xs font-medium text-rose-600 dark:text-rose-400">{errorMsg}</p>
            )}
            <div className="flex flex-col sm:flex-row sm:flex-wrap items-stretch sm:items-center gap-2.5 pt-1">
              <button
                type="submit"
                className="min-h-[42px] px-5 py-2 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-colors whitespace-nowrap"
              >
                Simpan &amp; Hubungkan
              </button>
              <button
                type="button"
                onClick={handleUseSimulation}
                className="min-h-[42px] px-5 py-2 text-sm font-medium text-[#071724] dark:text-slate-200 bg-white dark:bg-slate-900 border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors whitespace-nowrap"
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
