import { RefreshCw, ShieldCheck } from 'lucide-react';
import type { PublicElectionData } from '../types/election';

interface PublicRecapPanelProps {
  data: PublicElectionData;
  loading: boolean;
  onRefresh: () => void;
}

export const CANDIDATE_ACCENT_COLORS = [
  '#FF5E2B', // vibrant coral-orange (Card 1)
  '#8B3DFF', // electric violet (Card 2)
  '#F43F5E', // vivid magenta-rose (Card 3)
  '#435BFF', // royal indigo-blue (Card 4)
  '#0EA5E9', // sky cyan
  '#10B981', // emerald
];

export function PublicRecapPanel({ data, loading, onRefresh }: PublicRecapPanelProps) {
  const { summary, meta, updatedAt } = data;
  const totalSuara = summary.totalSuara;
  const tallies = summary.perKandidat;

  const radius = 52;
  const circumference = 2 * Math.PI * radius;
  let cumulativeFraction = 0;

  const segments = tallies.map((item, idx) => {
    const fraction = totalSuara > 0 ? item.jumlahSuara / totalSuara : 0;
    const strokeDasharray = `${fraction * circumference} ${circumference}`;
    const strokeDashoffset = -cumulativeFraction * circumference;
    cumulativeFraction += fraction;
    return {
      ...item,
      color: CANDIDATE_ACCENT_COLORS[idx % CANDIDATE_ACCENT_COLORS.length],
      strokeDasharray,
      strokeDashoffset,
    };
  });

  const formattedTime = updatedAt
    ? new Date(updatedAt).toLocaleTimeString('id-ID', {
        hour: '2-digit',
        minute: '2-digit',
      })
    : '-';

  return (
    <aside
      id="rekapitulasi"
      className="bg-white dark:bg-[#0F1B26] border border-slate-200/80 dark:border-slate-800 rounded-3xl p-5 sm:p-6 flex flex-col gap-5 sm:gap-6 ref-card-shadow transition-colors"
    >
      <div className="flex items-start justify-between gap-3 border-b border-slate-100 dark:border-slate-800 pb-4">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#071724] dark:text-white tracking-tight">
            Rekapitulasi Suara Publik
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-1">
            Pembaruan pukul <span className="font-mono-tabular">{formattedTime}</span> ·{' '}
            <span>{meta.status === 'Dibuka' ? 'Pemilihan Berlangsung' : 'Pemilihan Ditutup'}</span>
          </p>
        </div>

        <button
          type="button"
          onClick={onRefresh}
          disabled={loading}
          className="min-h-[40px] px-3.5 py-2 text-xs font-semibold text-[#071724] dark:text-slate-100 bg-[#ECEFF4] dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-full transition-colors inline-flex items-center gap-1.5 whitespace-nowrap shrink-0 disabled:opacity-50"
          title="Muat ulang jumlah suara terbaru"
        >
          <RefreshCw className={`w-3.5 h-3.5 ${loading ? 'animate-spin' : ''}`} />
          <span>Muat Ulang</span>
        </button>
      </div>

      {/* Ringkasan Donut & Total Suara */}
      <div className="flex flex-col sm:flex-row lg:flex-col xl:flex-row items-center gap-5 sm:gap-6 py-1">
        <div className="relative w-36 h-36 shrink-0 flex items-center justify-center">
          <svg viewBox="0 0 132 132" className="w-full h-full -rotate-90" aria-hidden="true">
            <circle
              cx="66"
              cy="66"
              r={radius}
              fill="transparent"
              strokeWidth="16"
              className="stroke-slate-200 dark:stroke-slate-800"
            />
            {totalSuara > 0 &&
              segments.map((seg) => (
                <circle
                  key={seg.id}
                  cx="66"
                  cy="66"
                  r={radius}
                  fill="transparent"
                  stroke={seg.color}
                  strokeWidth="16"
                  strokeDasharray={seg.strokeDasharray}
                  strokeDashoffset={seg.strokeDashoffset}
                  className="transition-all duration-300"
                />
              ))}
          </svg>
          <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
            <span className="text-2xl font-display font-bold text-[#071724] dark:text-white font-mono-tabular leading-none">
              {totalSuara}
            </span>
            <span className="text-[11px] text-slate-500 dark:text-slate-400 mt-1">Total Suara</span>
          </div>
        </div>

        <div className="w-full flex-1 space-y-3 min-w-0">
          {tallies.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              Belum ada kandidat terdaftar.
            </p>
          ) : (
            segments.map((item) => (
              <div key={item.id} className="space-y-1.5">
                <div className="flex items-baseline justify-between gap-2 text-sm">
                  <div className="flex items-center gap-2 min-w-0">
                    <span
                      className="w-2.5 h-2.5 rounded-sm shrink-0"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="font-medium text-[#071724] dark:text-slate-200 truncate">
                      {String(item.nomorUrut).padStart(2, '0')}. {item.nama}
                    </span>
                  </div>
                  <div className="font-mono-tabular text-xs text-slate-600 dark:text-slate-300 whitespace-nowrap shrink-0">
                    <span className="font-semibold text-[#071724] dark:text-white">
                      {item.jumlahSuara}
                    </span>{' '}
                    suara · <span>{item.persentase.toFixed(1)}%</span>
                  </div>
                </div>
                <div className="w-full h-2 bg-[#ECEFF4] dark:bg-slate-800 rounded-full overflow-hidden">
                  <div
                    className="h-full rounded-full transition-all duration-300"
                    style={{
                      width: `${Math.max(item.persentase, item.jumlahSuara > 0 ? 4 : 0)}%`,
                      backgroundColor: item.color,
                    }}
                  />
                </div>
              </div>
            ))
          )}
        </div>
      </div>

      {/* Catatan Privasi Pemilih — Coral hairline underline accent */}
      <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
        <div className="flex items-start gap-2.5 text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
          <ShieldCheck className="w-4 h-4 text-[#435BFF] dark:text-[#818CF8] shrink-0 mt-0.5" />
          <p>
            Demi kerahasiaan warga, halaman publik hanya menampilkan total perolehan suara per
            kandidat. Identitas pemilih hanya dapat dilihat oleh panitia RT.
          </p>
        </div>
        <div className="h-0.5 w-16 bg-[#FF4D2D] rounded-full" aria-hidden="true" />
      </div>
    </aside>
  );
}
