import { useEffect, useState } from 'react';
import { isSafeImageUrl } from '../lib/electionService';

interface CandidateAvatarProps {
  nama: string;
  nomorUrut: number;
  fotoUrl?: string;
  size?: 'sm' | 'md' | 'lg' | 'xl';
}

function getInitials(name: string): string {
  const parts = name
    .replace(/^(H\.|Hj\.|Ibu|Bapak|Pak|Mas|Mbak)\s+/i, '')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'RT';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[parts.length - 1][0]).toUpperCase();
}

export function CandidateAvatar({
  nama,
  nomorUrut,
  fotoUrl = '',
  size = 'md',
}: CandidateAvatarProps) {
  const [imgFailed, setImgFailed] = useState(false);

  useEffect(() => {
    setImgFailed(false);
  }, [fotoUrl]);

  const canRenderImg = Boolean(fotoUrl) && isSafeImageUrl(fotoUrl) && !imgFailed;

  const sizeClass =
    size === 'sm'
      ? 'w-11 h-11 text-sm rounded-xl'
      : size === 'lg'
        ? 'w-20 h-20 sm:w-24 sm:h-24 text-xl rounded-2xl'
        : size === 'xl'
          ? 'w-32 h-40 sm:w-36 sm:h-44 text-2xl rounded-2xl'
          : 'w-16 h-16 sm:w-18 sm:h-18 text-base rounded-2xl';

  if (canRenderImg) {
    return (
      <div
        className={`${sizeClass} shrink-0 overflow-hidden bg-slate-100 dark:bg-slate-800 border border-white/80 dark:border-slate-700 shadow-md relative`}
      >
        <img
          src={fotoUrl}
          alt={`Foto ${nama}`}
          referrerPolicy="no-referrer"
          onError={() => setImgFailed(true)}
          className="w-full h-full object-cover"
        />
      </div>
    );
  }

  return (
    <div
      aria-label={`Inisial ${nama}`}
      className={`${sizeClass} shrink-0 bg-gradient-to-br from-slate-100 to-indigo-50 dark:from-slate-800 dark:to-indigo-950/60 border border-slate-200 dark:border-slate-700 flex flex-col items-center justify-center text-[#071724] dark:text-slate-100 font-display font-bold select-none`}
    >
      <span>{getInitials(nama)}</span>
      <span className="text-[11px] font-mono-tabular text-[#6D28D9] dark:text-indigo-400 leading-none mt-1">
        #{String(nomorUrut).padStart(2, '0')}
      </span>
    </div>
  );
}
