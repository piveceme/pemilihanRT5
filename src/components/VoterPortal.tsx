import { useEffect, useState } from 'react';
import {
  AlertCircle,
  ArrowDown,
  Check,
  CheckCircle2,
  Clock,
  Edit3,
  Lock,
  Moon,
  Plus,
  Send,
  Sun,
} from 'lucide-react';
import {
  checkDeviceVoteStatus,
  getOrCreateDeviceId,
  getStoredDeviceVote,
  submitVote,
  updateDeviceVote,
  VOTE_EDIT_WINDOW_MS,
} from '../lib/electionService';
import type {
  PublicElectionData,
  ToastMessage,
  VoteReceipt,
} from '../types/election';
import { CandidateAvatar } from './CandidateAvatar';
import { PublicRecapPanel } from './PublicRecapPanel';

interface VoterPortalProps {
  data: PublicElectionData;
  loading: boolean;
  isDark: boolean;
  onToggleTheme: () => void;
  onRefresh: () => void;
  onDataUpdated: (nextData: PublicElectionData) => void;
  onNotify: (toast: Omit<ToastMessage, 'id'>) => void;
}

const QUICK_BLOKS = ['A', 'B', 'C', 'D', 'E'];

const BACKPLATE_GRADIENTS = [
  'bg-gradient-to-br from-[#FF7A2F] to-[#FF4D2D]', // Coral Orange
  'bg-gradient-to-br from-[#9333EA] to-[#6D28D9]', // Electric Violet
  'bg-gradient-to-br from-[#F43F5E] to-[#E11D48]', // Vivid Rose
  'bg-gradient-to-br from-[#435BFF] to-[#6D28D9]', // Royal Indigo
  'bg-gradient-to-br from-[#0EA5E9] to-[#2563EB]', // Azure Blue
  'bg-gradient-to-br from-[#10B981] to-[#0D9488]', // Emerald Teal
];

function formatCountdown(ms: number): string {
  const totalSec = Math.max(0, Math.ceil(ms / 1000));
  const mins = Math.floor(totalSec / 60);
  const secs = totalSec % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

export function VoterPortal({
  data,
  loading,
  isDark,
  onToggleTheme,
  onRefresh,
  onDataUpdated,
  onNotify,
}: VoterPortalProps) {
  const [deviceId] = useState(() => getOrCreateDeviceId());
  const [nama, setNama] = useState('');
  const [blok, setBlok] = useState('');
  const [nomorRumah, setNomorRumah] = useState('');
  const [selectedKandidatId, setSelectedKandidatId] = useState('');
  const [formError, setFormError] = useState('');
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);

  const [receipt, setReceipt] = useState<VoteReceipt | null>(() => getStoredDeviceVote());
  const [remainingMs, setRemainingMs] = useState<number>(() => {
    const initial = getStoredDeviceVote();
    if (!initial) return 0;
    return Math.max(0, new Date(initial.timestamp).getTime() + VOTE_EDIT_WINDOW_MS - Date.now());
  });

  // Mode ubah pilihan selama masa tunggu 10 menit
  const [editMode, setEditMode] = useState(false);
  const [editKandidatId, setEditKandidatId] = useState('');
  const [updatingVote, setUpdatingVote] = useState(false);
  const [editError, setEditError] = useState('');

  const isClosed = data.meta.status === 'Ditutup';
  const selectedCandidate = data.candidates.find((c) => c.id === selectedKandidatId) || null;

  useEffect(() => {
    let active = true;
    checkDeviceVoteStatus(deviceId).then((serverReceipt) => {
      if (!active) return;
      setReceipt(serverReceipt);
      if (serverReceipt) {
        const left = Math.max(
          0,
          new Date(serverReceipt.timestamp).getTime() + VOTE_EDIT_WINDOW_MS - Date.now()
        );
        setRemainingMs(left);
      } else {
        setRemainingMs(0);
        setEditMode(false);
      }
    });
    return () => {
      active = false;
    };
  }, [deviceId, data.mode]);

  useEffect(() => {
    if (!receipt) {
      setRemainingMs(0);
      return;
    }

    const computeLeft = () =>
      Math.max(0, new Date(receipt.timestamp).getTime() + VOTE_EDIT_WINDOW_MS - Date.now());

    const initialLeft = computeLeft();
    setRemainingMs(initialLeft);
    if (initialLeft <= 0) {
      setEditMode(false);
      return;
    }

    const timer = setInterval(() => {
      const next = computeLeft();
      setRemainingMs(next);
      if (next <= 0) {
        setEditMode(false);
        clearInterval(timer);
      }
    }, 1000);

    return () => clearInterval(timer);
  }, [receipt]);

  const canEditVote = Boolean(receipt) && remainingMs > 0 && !isClosed;

  const handleCandidatePick = (candidateId: string) => {
    if (isClosed) return;
    if (receipt) {
      if (editMode && canEditVote) {
        setEditKandidatId(candidateId);
        setEditError('');
      }
      return;
    }
    setSelectedKandidatId(candidateId);
    setFormError('');
  };

  const handleOpenConfirm = (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (isClosed) {
      setFormError('Pemungutan suara saat ini sedang ditutup oleh panitia RT.');
      return;
    }
    if (!nama.trim()) {
      setFormError('Silakan masukkan nama lengkap Anda.');
      return;
    }
    if (!blok.trim()) {
      setFormError('Silakan isi atau pilih Blok tempat tinggal Anda.');
      return;
    }
    if (!nomorRumah.trim()) {
      setFormError('Silakan masukkan nomor rumah Anda.');
      return;
    }
    if (!selectedCandidate) {
      setFormError('Silakan pilih salah satu kandidat Ketua RT pada kartu di atas.');
      return;
    }

    setConfirmOpen(true);
  };

  const handleConfirmSubmit = async () => {
    if (!selectedCandidate) return;
    setSubmitting(true);
    setFormError('');

    try {
      const result = await submitVote({
        nama,
        blok,
        nomorRumah,
        kandidatId: selectedCandidate.id,
        deviceId,
      });

      onDataUpdated(result.publicData);
      setReceipt(result.receipt);
      setConfirmOpen(false);
      onNotify({
        type: 'success',
        title: 'Suara berhasil tercatat',
        description: `Pilihan untuk ${result.receipt.kandidatNama} masih dapat diubah selama 10 menit.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengirim suara. Silakan coba lagi.';
      setFormError(msg);
      setConfirmOpen(false);
      onNotify({
        type: 'error',
        title: 'Pengiriman suara gagal',
        description: msg,
      });
    } finally {
      setSubmitting(false);
    }
  };

  const handleStartEditVote = () => {
    if (!receipt || !canEditVote) return;
    setEditKandidatId(receipt.kandidatId);
    setEditError('');
    setEditMode(true);
  };

  const handleSubmitEditVote = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!receipt || !editKandidatId) return;
    setUpdatingVote(true);
    setEditError('');

    try {
      const result = await updateDeviceVote(deviceId, editKandidatId);
      onDataUpdated(result.publicData);
      setReceipt(result.receipt);
      setEditMode(false);
      onNotify({
        type: 'success',
        title: 'Pilihan kandidat diperbarui',
        description: `Pilihan Anda kini tercatat untuk ${result.receipt.kandidatNama}.`,
      });
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Gagal mengubah pilihan kandidat.';
      setEditError(msg);
      if (msg.toLowerCase().includes('terkunci') || msg.toLowerCase().includes('10 menit')) {
        setRemainingMs(0);
        setEditMode(false);
      }
      onNotify({
        type: 'error',
        title: 'Perubahan pilihan gagal',
        description: msg,
      });
    } finally {
      setUpdatingVote(false);
    }
  };

  return (
    <main className="max-w-6xl mx-auto px-4 sm:px-6 py-6 sm:py-12 space-y-10 sm:space-y-14">
      {/* Hero Split — Headline Kiri & Signature 3-Layer Gradient Disc Kanan */}
      <section className="grid grid-cols-1 lg:grid-cols-12 gap-8 lg:gap-10 items-center">
        <div className="lg:col-span-7 space-y-4">
          <h1 className="text-3xl sm:text-5xl font-bold text-[#071724] dark:text-white tracking-tight leading-[1.12] text-balance">
            {data.meta.judul}
          </h1>

          <p className="text-sm sm:text-base font-medium text-slate-600 dark:text-slate-300">
            {data.meta.periode} <span className="mx-1.5 text-slate-400">/</span>{' '}
            <span
              className={
                isClosed
                  ? 'text-amber-700 dark:text-amber-400'
                  : 'text-[#071724] dark:text-slate-100'
              }
            >
              {isClosed ? 'Pemungutan Suara Ditutup' : 'Pemungutan Suara Dibuka'}
            </span>
          </p>

          <p className="text-sm text-slate-600 dark:text-slate-400 max-w-xl leading-relaxed">
            Satu perangkat dan satu rumah hanya dapat memilih satu kali. Setelah mengirim pilihan,
            tersedia batas waktu 10 menit untuk mengubah pilihan sebelum dikunci permanen.
          </p>

          <div className="flex flex-wrap items-center gap-3 pt-1">
            <button
              type="button"
              onClick={() =>
                document.getElementById('bilik-suara')?.scrollIntoView({ behavior: 'smooth' })
              }
              className="min-h-[42px] px-5 py-2 text-xs sm:text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] dark:hover:bg-slate-200 rounded-full transition-colors whitespace-nowrap"
            >
              {receipt ? 'Lihat Status Suara' : 'Masuk Bilik Suara'}
            </button>

            <button
              type="button"
              onClick={onToggleTheme}
              aria-label={isDark ? 'Ubah ke mode terang' : 'Ubah ke mode gelap'}
              className="min-h-[42px] px-4 py-2 text-xs sm:text-sm font-medium text-[#071724] dark:text-slate-200 bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 hover:bg-slate-100 dark:hover:bg-slate-800 rounded-full transition-colors inline-flex items-center gap-2 whitespace-nowrap"
            >
              {isDark ? (
                <>
                  <Sun className="w-4 h-4 text-amber-400" />
                  <span>Mode Terang</span>
                </>
              ) : (
                <>
                  <Moon className="w-4 h-4 text-slate-600" />
                  <span>Mode Gelap</span>
                </>
              )}
            </button>
          </div>
        </div>

        {/* 3-Layer Overlapping Disc Hero Cluster */}
        <div className="lg:col-span-5 flex justify-center lg:justify-end">
          <div className="relative w-60 h-60 sm:w-68 sm:h-68 flex items-center justify-center">
            {/* Back Light Stone Disc */}
            <div
              className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-[#D7DBE2] dark:bg-[#162230] -translate-x-10 sm:-translate-x-12 transition-colors"
              aria-hidden="true"
            />
            {/* Middle Deep Obsidian Disc */}
            <div
              className="absolute w-52 h-52 sm:w-60 sm:h-60 rounded-full bg-[#071724] dark:bg-[#02060B] -translate-x-5 sm:-translate-x-6 shadow-xl transition-colors"
              aria-hidden="true"
            />
            {/* Front Vibrant Multi-Stop Gradient Disc */}
            <div className="relative w-52 h-52 sm:w-60 sm:h-60 rounded-full ref-disc-gradient text-white shadow-2xl flex flex-col items-center justify-center text-center p-6 translate-x-3">
              <div className="relative inline-flex items-start">
                <span className="font-display text-6xl sm:text-7xl font-bold font-mono-tabular tracking-tight leading-none">
                  {data.summary.totalSuara}
                </span>
                <span className="ml-1 -mt-1 w-7 h-7 rounded-full bg-white text-[#071724] text-[10px] font-bold flex items-center justify-center shadow-sm">
                  RT
                </span>
              </div>

              <p className="text-[11px] text-white/90 leading-snug mt-3 max-w-[160px]">
                Total suara warga masuk secara transparan dan langsung tercatat.
              </p>

              <button
                type="button"
                onClick={() =>
                  document.getElementById('rekapitulasi')?.scrollIntoView({ behavior: 'smooth' })
                }
                className="mt-3 text-xs font-semibold text-white underline underline-offset-4 hover:text-white/80 transition-colors"
              >
                Lihat Rekap
              </button>
            </div>
          </div>
        </div>
      </section>

      {/* Bilik Suara: Daftar Kandidat + Formulir Pemilih & Rekapitulasi */}
      <section id="bilik-suara" className="space-y-10 sm:space-y-12">
        {/* Pilihan Kandidat Langsung di dalam Bilik Suara */}
        <div id="daftar-kandidat" className="space-y-8">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <h2 className="text-xl sm:text-2xl font-bold text-[#071724] dark:text-white tracking-tight">
                Bilik Suara · Pilih Kandidat Ketua RT
              </h2>
              <ArrowDown className="w-5 h-5 text-[#FF4D2D]" aria-hidden="true" />
            </div>

          {/* Quick-Select Gradient Mini Tiles */}
          {data.candidates.length > 0 && (
            <div className="flex flex-wrap items-center gap-2.5">
              {data.candidates.map((cand, idx) => {
                const activeId = editMode ? editKandidatId : receipt?.kandidatId || selectedKandidatId;
                const isActive = cand.id === activeId;
                const gradClass = BACKPLATE_GRADIENTS[idx % BACKPLATE_GRADIENTS.length];
                return (
                  <button
                    key={cand.id}
                    type="button"
                    disabled={isClosed || (Boolean(receipt) && !editMode)}
                    onClick={() => handleCandidatePick(cand.id)}
                    title={`Pilih No. ${cand.nomorUrut} — ${cand.nama}`}
                    className={`w-12 h-11 rounded-xl ${gradClass} text-white font-mono-tabular text-xs font-bold flex items-center justify-center shadow-md transition-transform active:scale-95 disabled:opacity-60 ${
                      isActive
                        ? 'ring-2 ring-offset-2 ring-[#071724] dark:ring-white dark:ring-offset-[#07111A] scale-105'
                        : 'opacity-90 hover:opacity-100'
                    }`}
                  >
                    #{String(cand.nomorUrut).padStart(2, '0')}
                  </button>
                );
              })}
            </div>
          )}
        </div>

        {data.candidates.length === 0 ? (
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-3xl p-8 text-center text-sm text-slate-500 dark:text-slate-400 ref-card-shadow">
            Belum ada kandidat yang ditambahkan oleh panitia.
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-8 pt-4">
            {data.candidates.map((cand, idx) => {
              const activeId = editMode
                ? editKandidatId
                : receipt
                  ? receipt.kandidatId
                  : selectedKandidatId;
              const isSelected = cand.id === activeId;
              const backplateGrad = BACKPLATE_GRADIENTS[idx % BACKPLATE_GRADIENTS.length];
              const canPickCard = !isClosed && (!receipt || (editMode && canEditVote));

              return (
                <div
                  key={cand.id}
                  onClick={() => {
                    if (canPickCard) handleCandidatePick(cand.id);
                  }}
                  className={`relative pt-6 group ${canPickCard ? 'cursor-pointer' : ''}`}
                >
                  {/* Signature Angled Colored Backplate */}
                  <div
                    className={`absolute top-1 right-2 w-[62%] h-[68%] rounded-3xl ${backplateGrad} -skew-y-6 shadow-lg transition-transform duration-200 ${
                      canPickCard ? 'group-hover:-translate-y-1' : ''
                    }`}
                    aria-hidden="true"
                  />

                  {/* White / Obsidian Front Card */}
                  <div
                    className={`relative bg-white dark:bg-[#0F1B26] rounded-3xl p-5 sm:p-6 ref-card-shadow border transition-all flex flex-col justify-between min-h-[270px] ${
                      isSelected
                        ? 'border-[#071724] dark:border-white ring-2 ring-[#071724] dark:ring-white'
                        : 'border-white/80 dark:border-slate-800'
                    }`}
                  >
                    <div className="space-y-4">
                      {/* Portrait Rising Into Backplate */}
                      <div className="flex items-end justify-between gap-3 -mt-9">
                        <CandidateAvatar
                          nama={cand.nama}
                          nomorUrut={cand.nomorUrut}
                          fotoUrl={cand.fotoUrl}
                          size="xl"
                        />
                        <span className="font-mono-tabular text-xs font-bold text-slate-400 dark:text-slate-500 pb-1">
                          No. {String(cand.nomorUrut).padStart(2, '0')}
                        </span>
                      </div>

                      <div className="space-y-1">
                        <h3 className="text-lg font-bold text-[#071724] dark:text-white leading-snug">
                          {cand.nama}
                        </h3>
                        <p className="text-xs text-slate-500 dark:text-slate-400">
                          Calon Ketua RT · Nomor Urut {String(cand.nomorUrut).padStart(2, '0')}
                        </p>
                      </div>

                      <p className="text-xs sm:text-sm text-slate-600 dark:text-slate-300 leading-relaxed line-clamp-3">
                        {cand.visiMisi}
                      </p>
                    </div>

                    <div className="pt-5 flex items-center justify-between gap-3">
                      <button
                        type="button"
                        disabled={!canPickCard}
                        onClick={(e) => {
                          e.stopPropagation();
                          if (canPickCard) handleCandidatePick(cand.id);
                        }}
                        className={`min-h-[38px] px-4 py-1.5 text-xs font-semibold rounded-full inline-flex items-center gap-1.5 transition-colors whitespace-nowrap disabled:opacity-60 ${
                          isSelected
                            ? 'ref-disc-gradient text-white shadow-md'
                            : 'bg-[#071724] hover:bg-[#102638] text-white dark:bg-white dark:text-[#071724] dark:hover:bg-slate-200'
                        }`}
                      >
                        {isSelected ? (
                          <>
                            <Check className="w-3.5 h-3.5" />
                            <span>{receipt && !editMode ? 'Pilihan Anda' : 'Dipilih'}</span>
                          </>
                        ) : (
                          <>
                            <Plus className="w-3.5 h-3.5" />
                            <span>Pilih</span>
                          </>
                        )}
                      </button>

                      <span
                        className={`h-0.5 w-8 rounded-full ${
                          isSelected ? 'bg-[#FF4D2D]' : 'bg-slate-200 dark:bg-slate-700'
                        }`}
                        aria-hidden="true"
                      />
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
        </div>

        {/* Grid Bawah: Form Identitas / Bukti Suara (Kiri) & Rekapitulasi Publik (Kanan) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-start">
          <div id="form-pemilih" className="lg:col-span-7 space-y-6">
          {receipt ? (
            <div className="bg-white dark:bg-[#0F1B26] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-8 space-y-6 ref-card-shadow transition-colors">
              <div className="flex items-start gap-3.5">
                <div
                  className={`w-11 h-11 rounded-2xl border flex items-center justify-center shrink-0 ${
                    canEditVote
                      ? 'bg-indigo-50 dark:bg-indigo-950/60 border-indigo-200 dark:border-indigo-800 text-[#435BFF] dark:text-indigo-400'
                      : 'bg-slate-100 dark:bg-slate-800 border-slate-200 dark:border-slate-700 text-[#071724] dark:text-slate-300'
                  }`}
                >
                  {canEditVote ? (
                    <CheckCircle2 className="w-6 h-6" />
                  ) : (
                    <Lock className="w-6 h-6" />
                  )}
                </div>
                <div className="space-y-1 min-w-0">
                  <h2 className="text-lg sm:text-xl font-bold text-[#071724] dark:text-white">
                    {canEditVote
                      ? 'Suara Anda Sudah Tercatat'
                      : 'Pilihan Anda Telah Terkunci Permanen'}
                  </h2>
                  <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Perangkat ini telah digunakan untuk memilih atas nama{' '}
                    <span className="font-semibold text-[#071724] dark:text-white">
                      {receipt.namaPemilih}
                    </span>{' '}
                    (
                    <span className="font-mono-tabular font-medium">
                      Blok {receipt.blok} No. {receipt.nomorRumah}
                    </span>
                    ) pada{' '}
                    <span className="font-mono-tabular">
                      {new Date(receipt.timestamp).toLocaleString('id-ID')}
                    </span>
                    .
                  </p>
                </div>
              </div>

              {/* Status Countdown 10 Menit / Terkunci */}
              {canEditVote ? (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="flex items-start gap-2.5 text-amber-900 dark:text-amber-200">
                    <Clock className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                    <div className="space-y-0.5">
                      <p className="text-sm font-semibold">
                        Masa Ubah Pilihan:{' '}
                        <span className="font-mono-tabular text-base text-amber-950 dark:text-amber-100">
                          {formatCountdown(remainingMs)}
                        </span>
                      </p>
                      <p className="text-xs text-amber-800 dark:text-amber-300/90 leading-relaxed">
                        Anda masih dapat mengganti kandidat sebelum waktu habis. Setelah lewat 10
                        menit, pilihan akan dikunci otomatis.
                      </p>
                    </div>
                  </div>
                  {!editMode && (
                    <button
                      type="button"
                      onClick={handleStartEditVote}
                      className="w-full sm:w-auto min-h-[42px] px-4 py-2 text-xs sm:text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:bg-white dark:text-[#071724] rounded-full transition-colors inline-flex items-center justify-center gap-1.5 whitespace-nowrap shrink-0"
                    >
                      <Edit3 className="w-4 h-4" />
                      <span>Ubah Pilihan</span>
                    </button>
                  )}
                </div>
              ) : (
                <div className="bg-[#ECEFF4] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 flex items-start gap-2.5 text-slate-700 dark:text-slate-300">
                  <Lock className="w-5 h-5 text-slate-600 dark:text-slate-400 shrink-0 mt-0.5" />
                  <div className="space-y-0.5">
                    <p className="text-sm font-semibold text-[#071724] dark:text-white">
                      Batas Waktu Ubah Pilihan Berakhir (Terkunci)
                    </p>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {isClosed
                        ? 'Pemungutan suara telah ditutup oleh panitia RT.'
                        : 'Masa 10 menit untuk mengubah pilihan telah selesai. Satu perangkat hanya dapat memilih satu kali.'}
                    </p>
                  </div>
                </div>
              )}

              {/* Form Konfirmasi Ubah Pilihan atau Ringkasan */}
              {editMode && canEditVote ? (
                <form onSubmit={handleSubmitEditVote} className="space-y-4 pt-1">
                  <div className="border-b border-slate-100 dark:border-slate-800 pb-2">
                    <h3 className="text-base font-bold text-[#071724] dark:text-white">
                      Simpan Perubahan Pilihan
                    </h3>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Klik kandidat pengganti pada kartu di atas atau pilih di bawah ini.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                    {data.candidates.map((cand) => {
                      const isSelected = cand.id === editKandidatId;
                      return (
                        <button
                          key={cand.id}
                          type="button"
                          onClick={() => {
                            setEditKandidatId(cand.id);
                            setEditError('');
                          }}
                          className={`p-3 rounded-2xl border text-left transition-all flex items-center gap-3 ${
                            isSelected
                              ? 'border-[#435BFF] bg-indigo-50/50 dark:bg-indigo-950/40 ring-1 ring-[#435BFF]'
                              : 'border-slate-200 dark:border-slate-800 bg-[#F4F6FA] dark:bg-slate-800/50 hover:border-slate-300'
                          }`}
                        >
                          <CandidateAvatar
                            nama={cand.nama}
                            nomorUrut={cand.nomorUrut}
                            fotoUrl={cand.fotoUrl}
                            size="sm"
                          />
                          <div className="min-w-0">
                            <p className="text-[11px] font-mono-tabular text-slate-500 dark:text-slate-400">
                              No. {String(cand.nomorUrut).padStart(2, '0')}
                            </p>
                            <p className="text-sm font-semibold text-[#071724] dark:text-white truncate">
                              {cand.nama}
                            </p>
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  {editError && (
                    <div
                      role="alert"
                      className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl p-3 text-sm text-rose-800 dark:text-rose-200 flex items-start gap-2"
                    >
                      <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                      <span>{editError}</span>
                    </div>
                  )}

                  <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2">
                    <button
                      type="button"
                      disabled={updatingVote}
                      onClick={() => setEditMode(false)}
                      className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-sm font-medium text-[#071724] dark:text-slate-200 bg-[#ECEFF4] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
                    >
                      Batal
                    </button>
                    <button
                      type="submit"
                      disabled={updatingVote || !editKandidatId}
                      className="w-full sm:w-auto min-h-[44px] px-6 py-2 text-sm font-semibold text-white ref-disc-gradient hover:opacity-95 rounded-full transition-opacity disabled:opacity-60"
                    >
                      {updatingVote ? 'Menyimpan...' : 'Simpan Perubahan'}
                    </button>
                  </div>
                </form>
              ) : (
                <div className="bg-[#F4F6FA] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 flex items-center justify-between gap-4">
                  <div className="min-w-0">
                    <p className="text-xs text-slate-500 dark:text-slate-400">
                      Kandidat Pilihan Anda
                    </p>
                    <p className="text-base font-bold text-[#071724] dark:text-white mt-0.5 truncate">
                      {String(receipt.nomorUrut).padStart(2, '0')}. {receipt.kandidatNama}
                    </p>
                    {receipt.updatedAt && (
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">
                        Diperbarui pada{' '}
                        <span className="font-mono-tabular">
                          {new Date(receipt.updatedAt).toLocaleTimeString('id-ID')}
                        </span>
                      </p>
                    )}
                  </div>
                  <span
                    className={`text-xs font-semibold shrink-0 ${
                      canEditVote
                        ? 'text-[#435BFF] dark:text-[#818CF8]'
                        : 'text-slate-600 dark:text-slate-300'
                    }`}
                  >
                    {canEditVote ? 'Dapat Diubah' : 'Terkunci'}
                  </span>
                </div>
              )}
            </div>
          ) : (
            <form
              onSubmit={handleOpenConfirm}
              className="bg-white dark:bg-[#0F1B26] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-7 space-y-6 ref-card-shadow transition-colors"
            >
              {isClosed && (
                <div className="bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/70 rounded-2xl p-4 flex items-start gap-3 text-sm text-amber-900 dark:text-amber-200">
                  <Lock className="w-5 h-5 text-amber-700 dark:text-amber-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-semibold">Pemungutan Suara Ditutup</p>
                    <p className="text-xs text-amber-800 dark:text-amber-300/90 mt-0.5 leading-relaxed">
                      Panitia RT telah menutup formulir suara. Anda tetap dapat melihat hasil
                      rekapitulasi suara di samping.
                    </p>
                  </div>
                </div>
              )}

              {/* Data Pemilih */}
              <div className="space-y-4">
                <div className="border-b border-slate-100 dark:border-slate-800 pb-3 flex items-end justify-between gap-3">
                  <div>
                    <h2 className="text-lg font-bold text-[#071724] dark:text-white">
                      Identitas Pemilih
                    </h2>
                    <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
                      Isi data diri Anda, lalu pastikan kandidat pilihan di atas sudah sesuai.
                    </p>
                  </div>
                  <span className="h-0.5 w-10 bg-[#FF4D2D] rounded-full shrink-0 mb-1" />
                </div>

                <div className="space-y-4">
                  <div>
                    <label
                      htmlFor="voter-name"
                      className="block text-sm font-medium text-[#071724] dark:text-slate-200 mb-1.5"
                    >
                      Nama Lengkap Warga
                    </label>
                    <input
                      id="voter-name"
                      type="text"
                      required
                      disabled={isClosed}
                      value={nama}
                      onChange={(e) => setNama(e.target.value)}
                      placeholder="Contoh: Budi Hartono"
                      maxLength={100}
                      className="w-full min-h-[44px] px-4 py-2.5 text-sm bg-[#F4F6FA] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-[#071724] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] disabled:opacity-60"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    <div>
                      <label
                        htmlFor="voter-blok"
                        className="block text-sm font-medium text-[#071724] dark:text-slate-200 mb-1.5"
                      >
                        Blok
                      </label>
                      <input
                        id="voter-blok"
                        type="text"
                        required
                        disabled={isClosed}
                        value={blok}
                        onChange={(e) => setBlok(e.target.value.toUpperCase())}
                        placeholder="Contoh: A atau C2"
                        maxLength={25}
                        className="w-full min-h-[44px] px-4 py-2.5 text-sm bg-[#F4F6FA] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-[#071724] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] disabled:opacity-60 font-mono-tabular uppercase"
                      />
                      <div className="grid grid-cols-5 sm:flex sm:flex-wrap gap-1.5 mt-2">
                        {QUICK_BLOKS.map((b) => (
                          <button
                            key={b}
                            type="button"
                            disabled={isClosed}
                            onClick={() => setBlok(b)}
                            className={`min-h-[36px] px-2.5 py-1 text-xs font-semibold rounded-xl border transition-colors whitespace-nowrap ${
                              blok.trim().toUpperCase() === b
                                ? 'bg-[#071724] dark:bg-white text-white dark:text-[#071724] border-[#071724] dark:border-white'
                                : 'bg-[#F4F6FA] dark:bg-slate-800 text-slate-700 dark:text-slate-300 border-slate-200 dark:border-slate-700 hover:bg-slate-200 dark:hover:bg-slate-700'
                            }`}
                          >
                            {b}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="voter-house"
                        className="block text-sm font-medium text-[#071724] dark:text-slate-200 mb-1.5"
                      >
                        Nomor Rumah
                      </label>
                      <input
                        id="voter-house"
                        type="text"
                        required
                        disabled={isClosed}
                        value={nomorRumah}
                        onChange={(e) => setNomorRumah(e.target.value.toUpperCase())}
                        placeholder="Contoh: 12 atau 12A"
                        maxLength={15}
                        className="w-full min-h-[44px] px-4 py-2.5 text-sm bg-[#F4F6FA] dark:bg-slate-800/80 border border-slate-200 dark:border-slate-700 rounded-2xl text-[#071724] dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 focus:outline-none focus:ring-2 focus:ring-[#435BFF] dark:focus:ring-[#818CF8] disabled:opacity-60 font-mono-tabular uppercase"
                      />
                      <p className="text-[11px] text-slate-500 dark:text-slate-400 mt-2 leading-relaxed">
                        1 perangkat &amp; 1 kombinasi Blok + No. Rumah hanya dapat memilih 1 kali.
                      </p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Ringkasan Kandidat Terpilih */}
              <div className="bg-[#F4F6FA] dark:bg-slate-800/60 border border-slate-200/80 dark:border-slate-700 rounded-2xl p-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <p className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    Kandidat Terpilih
                  </p>
                  <p className="text-sm font-bold text-[#071724] dark:text-white truncate mt-0.5">
                    {selectedCandidate
                      ? `${String(selectedCandidate.nomorUrut).padStart(2, '0')}. ${selectedCandidate.nama}`
                      : 'Belum memilih kandidat — ketuk kartu kandidat di atas'}
                  </p>
                </div>
                {!selectedCandidate && data.candidates.length > 0 && (
                  <button
                    type="button"
                    onClick={() =>
                      document.getElementById('daftar-kandidat')?.scrollIntoView({ behavior: 'smooth' })
                    }
                    className="text-xs font-semibold text-[#435BFF] dark:text-[#818CF8] hover:underline whitespace-nowrap shrink-0"
                  >
                    Pilih Kandidat
                  </button>
                )}
              </div>

              {formError && (
                <div
                  role="alert"
                  className="bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800 rounded-2xl p-3.5 flex items-start gap-2.5 text-sm text-rose-800 dark:text-rose-200"
                >
                  <AlertCircle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-1 flex flex-col sm:flex-row sm:items-center justify-end gap-3">
                <button
                  type="submit"
                  disabled={isClosed || data.candidates.length === 0 || submitting}
                  className="w-full sm:w-auto min-h-[48px] px-7 py-3 text-sm font-semibold text-white bg-[#071724] hover:bg-[#102638] dark:ref-disc-gradient rounded-full transition-all inline-flex items-center justify-center gap-2 whitespace-nowrap disabled:opacity-50 disabled:cursor-not-allowed shadow-md"
                >
                  <Send className="w-4 h-4" />
                  <span>Kirim Pilihan Saya</span>
                </button>
              </div>
            </form>
          )}
          </div>

          {/* Kolom Rekapitulasi Publik */}
          <div className="lg:col-span-5 lg:sticky lg:top-6">
            <PublicRecapPanel data={data} loading={loading} onRefresh={onRefresh} />
          </div>
        </div>
      </section>

      {/* Modal Konfirmasi Sebelum Mengirim Suara */}
      {confirmOpen && selectedCandidate && (
        <div
          className="fixed inset-0 z-50 bg-[#07111A]/65 backdrop-blur-xs flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
          aria-labelledby="confirm-vote-title"
        >
          <div className="bg-white dark:bg-[#0F1B26] border border-slate-200 dark:border-slate-800 rounded-3xl w-full max-w-md p-5 sm:p-6 space-y-5 shadow-2xl">
            <div className="space-y-1">
              <h2
                id="confirm-vote-title"
                className="text-lg font-bold text-[#071724] dark:text-white"
              >
                Konfirmasi Pilihan Anda
              </h2>
              <p className="text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                Perangkat ini hanya bisa memilih satu kali. Setelah dikirim, Anda masih memiliki
                waktu 10 menit untuk mengubah pilihan sebelum dikunci permanen.
              </p>
            </div>

            <div className="bg-[#F4F6FA] dark:bg-slate-800/70 border border-slate-200 dark:border-slate-700 rounded-2xl p-4 space-y-2.5 text-sm">
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Nama Pemilih</span>
                <span className="font-medium text-[#071724] dark:text-white text-right">
                  {nama.trim()}
                </span>
              </div>
              <div className="flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Alamat Rumah</span>
                <span className="font-mono-tabular font-medium text-[#071724] dark:text-white">
                  Blok {blok.trim().toUpperCase()} No. {nomorRumah.trim().toUpperCase()}
                </span>
              </div>
              <div className="border-t border-slate-200 dark:border-slate-700 pt-2.5 flex justify-between gap-4">
                <span className="text-slate-500 dark:text-slate-400">Kandidat Pilihan</span>
                <span className="font-bold text-[#435BFF] dark:text-[#818CF8] text-right">
                  {String(selectedCandidate.nomorUrut).padStart(2, '0')}. {selectedCandidate.nama}
                </span>
              </div>
            </div>

            <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setConfirmOpen(false)}
                className="w-full sm:w-auto min-h-[44px] px-5 py-2 text-sm font-medium text-[#071724] dark:text-slate-200 bg-[#ECEFF4] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors"
              >
                Periksa Kembali
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={handleConfirmSubmit}
                className="w-full sm:w-auto min-h-[44px] px-6 py-2 text-sm font-semibold text-white ref-disc-gradient hover:opacity-95 rounded-full transition-opacity inline-flex items-center justify-center gap-2 disabled:opacity-60"
              >
                {submitting ? 'Mengirim...' : 'Ya, Kirim Suara'}
              </button>
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
