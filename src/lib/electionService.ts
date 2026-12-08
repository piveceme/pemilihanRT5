import type {
  AdminCredentials,
  AdminDashboardData,
  AdminSessionUser,
  AdminUser,
  BlokTally,
  Candidate,
  CandidateTally,
  ConnectionMode,
  ElectionMeta,
  PublicElectionData,
  VoteReceipt,
  VoteRecord,
  VoteSubmission,
} from '../types/election';
import gasConfig from '../../gas-config.json';

const STORAGE_GAS_URL = 'pemilu_rt_gas_url';
const STORAGE_SIM_DATA = 'pemilu_rt_simulation_store_v1';
const STORAGE_DEVICE_ID = 'pemilu_rt_device_id';
const STORAGE_DEVICE_VOTE = 'pemilu_rt_device_vote_v1';

export const VOTE_EDIT_WINDOW_MS = 10 * 60 * 1000; // 10 menit

export const PRESET_PORTRAITS = [
  {
    label: 'Potret Kandidat 1 (Batik Biru)',
    url: '/src/assets/images/kandidat_budi_1796483646854.jpg',
  },
  {
    label: 'Potret Kandidat 2 (Batik Hijau)',
    url: '/src/assets/images/kandidat_siti_1796483646114.jpg',
  },
  {
    label: 'Potret Kandidat 3 (Kemeja Putih)',
    url: '/src/assets/images/kandidat_hendra_1796483647590.jpg',
  },
];

interface StoredAdminUser extends AdminUser {
  pin: string;
}

interface SimulationStore {
  meta: ElectionMeta;
  adminUsers: StoredAdminUser[];
  candidates: Candidate[];
  votes: VoteRecord[];
}

function createDefaultAdminUsers(): StoredAdminUser[] {
  return [
    {
      id: 'ADM-01',
      username: 'superadmin',
      nama: 'Ketua Panitia (Superadmin)',
      role: 'superadmin',
      pin: '999999',
      aktif: true,
    },
    {
      id: 'ADM-02',
      username: 'admin',
      nama: 'Panitia Pemungutan Suara',
      role: 'admin',
      pin: '123456',
      aktif: true,
    },
  ];
}

function createInitialSimulationStore(): SimulationStore {
  const now = Date.now();
  const minsAgo = (m: number) => new Date(now - m * 60_000).toISOString();

  const candidates: Candidate[] = [
    {
      id: 'KND-01',
      nama: 'H. Budi Santoso',
      nomorUrut: 1,
      visiMisi:
        'Mewujudkan lingkungan RT yang aman, rukun, dan transparan melalui laporan kas digital bulanan, peremajaan pos ronda, serta perbaikan saluran drainase utama.',
      fotoUrl: PRESET_PORTRAITS[0].url,
    },
    {
      id: 'KND-02',
      nama: 'Ibu Siti Rahmawati',
      nomorUrut: 2,
      visiMisi:
        'Menggerakkan program bank sampah terpadu, penghijauan jalan warga, posyandu lansia & balita aktif, serta ruang komunikasi cepat antarwarga.',
      fotoUrl: PRESET_PORTRAITS[1].url,
    },
    {
      id: 'KND-03',
      nama: 'Mas Hendra Wijaya',
      nomorUrut: 3,
      visiMisi:
        'Membangun tata kelola surat pengantar RT serba cepat, penerangan jalan LED hemat energi di tiap gang, dan kegiatan olahraga rutin akhir pekan.',
      fotoUrl: PRESET_PORTRAITS[2].url,
    },
  ];

  const votes: VoteRecord[] = [
    {
      timestamp: minsAgo(15),
      namaPemilih: 'Ahmad Fauzi',
      blok: 'A',
      nomorRumah: '3',
      kandidatId: 'KND-01',
      kandidatNama: 'H. Budi Santoso',
      deviceId: 'sim-device-01',
    },
    {
      timestamp: minsAgo(25),
      namaPemilih: 'Ratna Sari Dewi',
      blok: 'A',
      nomorRumah: '7',
      kandidatId: 'KND-02',
      kandidatNama: 'Ibu Siti Rahmawati',
      deviceId: 'sim-device-02',
    },
    {
      timestamp: minsAgo(38),
      namaPemilih: 'Dedi Kurniawan',
      blok: 'B',
      nomorRumah: '11',
      kandidatId: 'KND-01',
      kandidatNama: 'H. Budi Santoso',
      deviceId: 'sim-device-03',
    },
    {
      timestamp: minsAgo(52),
      namaPemilih: 'Nurul Hidayah',
      blok: 'B',
      nomorRumah: '4',
      kandidatId: 'KND-02',
      kandidatNama: 'Ibu Siti Rahmawati',
      deviceId: 'sim-device-04',
    },
    {
      timestamp: minsAgo(64),
      namaPemilih: 'Rizky Pratama',
      blok: 'C',
      nomorRumah: '9',
      kandidatId: 'KND-03',
      kandidatNama: 'Mas Hendra Wijaya',
      deviceId: 'sim-device-05',
    },
    {
      timestamp: minsAgo(80),
      namaPemilih: 'Sri Wahyuni',
      blok: 'C',
      nomorRumah: '2',
      kandidatId: 'KND-02',
      kandidatNama: 'Ibu Siti Rahmawati',
      deviceId: 'sim-device-06',
    },
    {
      timestamp: minsAgo(95),
      namaPemilih: 'Agus Setiawan',
      blok: 'D',
      nomorRumah: '15',
      kandidatId: 'KND-01',
      kandidatNama: 'H. Budi Santoso',
      deviceId: 'sim-device-07',
    },
    {
      timestamp: minsAgo(112),
      namaPemilih: 'Yusuf Maulana',
      blok: 'D',
      nomorRumah: '6',
      kandidatId: 'KND-03',
      kandidatNama: 'Mas Hendra Wijaya',
      deviceId: 'sim-device-08',
    },
    {
      timestamp: minsAgo(130),
      namaPemilih: 'Lestari Putri',
      blok: 'A',
      nomorRumah: '14',
      kandidatId: 'KND-02',
      kandidatNama: 'Ibu Siti Rahmawati',
      deviceId: 'sim-device-09',
    },
    {
      timestamp: minsAgo(148),
      namaPemilih: 'Heri Susanto',
      blok: 'B',
      nomorRumah: '18',
      kandidatId: 'KND-01',
      kandidatNama: 'H. Budi Santoso',
      deviceId: 'sim-device-10',
    },
    {
      timestamp: minsAgo(170),
      namaPemilih: 'Dewi Anggraini',
      blok: 'C',
      nomorRumah: '5',
      kandidatId: 'KND-03',
      kandidatNama: 'Mas Hendra Wijaya',
      deviceId: 'sim-device-11',
    },
    {
      timestamp: minsAgo(195),
      namaPemilih: 'Bambang Hermanto',
      blok: 'D',
      nomorRumah: '1',
      kandidatId: 'KND-01',
      kandidatNama: 'H. Budi Santoso',
      deviceId: 'sim-device-12',
    },
  ];

  return {
    meta: {
      judul: 'Pemilihan Ketua RT 05 / RW 02',
      periode: 'Periode 2026–2029',
      status: 'Dibuka',
    },
    adminUsers: createDefaultAdminUsers(),
    candidates,
    votes,
  };
}

function readSimStore(): SimulationStore {
  try {
    const raw = localStorage.getItem(STORAGE_SIM_DATA);
    if (!raw) {
      const initial = createInitialSimulationStore();
      localStorage.setItem(STORAGE_SIM_DATA, JSON.stringify(initial));
      return initial;
    }
    const parsed = JSON.parse(raw) as Partial<SimulationStore> & { adminPin?: string };
    // Migrasi otomatis jika store versi sebelumnya belum punya adminUsers
    if (!Array.isArray(parsed.adminUsers) || parsed.adminUsers.length === 0) {
      const defaults = createDefaultAdminUsers();
      if (parsed.adminPin) {
        defaults[1].pin = parsed.adminPin;
      }
      const migrated: SimulationStore = {
        meta: parsed.meta || createInitialSimulationStore().meta,
        adminUsers: defaults,
        candidates: parsed.candidates || createInitialSimulationStore().candidates,
        votes: parsed.votes || [],
      };
      localStorage.setItem(STORAGE_SIM_DATA, JSON.stringify(migrated));
      return migrated;
    }
    return parsed as SimulationStore;
  } catch {
    return createInitialSimulationStore();
  }
}

function writeSimStore(store: SimulationStore): void {
  localStorage.setItem(STORAGE_SIM_DATA, JSON.stringify(store));
}

function authenticateSimUser(
  store: SimulationStore,
  creds: AdminCredentials
): StoredAdminUser {
  const cleanUser = creds.username.trim().toLowerCase();
  const cleanPin = creds.pin.trim();
  const matched = store.adminUsers.find(
    (u) => u.aktif && u.username.toLowerCase() === cleanUser && u.pin === cleanPin
  );
  if (!matched) {
    throw new Error('Username atau PIN tidak valid.');
  }
  return matched;
}

function requireSuperadmin(user: StoredAdminUser): void {
  if (user.role !== 'superadmin') {
    throw new Error('Akses ditolak. Fitur ini khusus Superadmin.');
  }
}

export function getOrCreateDeviceId(): string {
  try {
    const existing = localStorage.getItem(STORAGE_DEVICE_ID);
    if (existing && existing.trim().length >= 8) {
      return existing.trim();
    }
    const nextId =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? `dev-${crypto.randomUUID()}`
        : `dev-${Date.now()}-${Math.random().toString(36).slice(2, 11)}`;
    localStorage.setItem(STORAGE_DEVICE_ID, nextId);
    return nextId;
  } catch {
    return `dev-session-${Date.now()}`;
  }
}

export function getStoredDeviceVote(): VoteReceipt | null {
  try {
    const raw = localStorage.getItem(STORAGE_DEVICE_VOTE);
    if (!raw) return null;
    return JSON.parse(raw) as VoteReceipt;
  } catch {
    return null;
  }
}

export function saveStoredDeviceVote(receipt: VoteReceipt): void {
  try {
    localStorage.setItem(STORAGE_DEVICE_VOTE, JSON.stringify(receipt));
  } catch {
    // ignore storage errors
  }
}

export function clearStoredDeviceVote(): void {
  try {
    localStorage.removeItem(STORAGE_DEVICE_VOTE);
  } catch {
    // ignore
  }
}

export function normalizeBlok(blok: string): string {
  return String(blok || '')
    .trim()
    .toUpperCase()
    .replace(/^BLOK\s+/i, '')
    .replace(/\s+/g, '');
}

export function normalizeHouseNumber(nomor: string): string {
  return String(nomor || '')
    .trim()
    .toUpperCase()
    .replace(/^NO\.?\s*/i, '')
    .replace(/^0+(\d)/, '$1')
    .replace(/\s+/g, '');
}

export function normalizeHouseKey(blok: string, nomorRumah: string): string {
  return `${normalizeBlok(blok)}|${normalizeHouseNumber(nomorRumah)}`;
}

export function isSafeImageUrl(url: string): boolean {
  const trimmed = String(url || '').trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('/src/assets/')) return true;
  if (/^data:image\/(jpeg|png|webp|gif);base64,[A-Za-z0-9+/=]+$/i.test(trimmed)) {
    return true;
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

let serverGasUrl = '';
let serverConfigSource: 'env' | 'server' | 'none' = 'none';
let serverApiAvailable = false;

export function validateGasUrl(url: string): { valid: boolean; cleanUrl: string; error?: string } {
  const trimmed = String(url || '').trim();
  if (!trimmed) {
    return { valid: true, cleanUrl: '' };
  }
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:') {
      return {
        valid: false,
        cleanUrl: '',
        error: 'URL Web App Google Apps Script wajib menggunakan protokol https://.',
      };
    }
    if (
      parsed.hostname !== 'script.google.com' ||
      (!parsed.pathname.startsWith('/macros/') && !/^\/a\/[^/]+\/macros\//.test(parsed.pathname))
    ) {
      return {
        valid: false,
        cleanUrl: '',
        error:
          'URL harus berasal dari Google Apps Script resmi (https://script.google.com/macros/s/.../exec).',
      };
    }
    return { valid: true, cleanUrl: parsed.toString() };
  } catch {
    return { valid: false, cleanUrl: '', error: 'Format URL Google Apps Script tidak valid.' };
  }
}

export async function initElectionConfig(): Promise<void> {
  // 1. Cek apakah link dibagikan dengan parameter ?gas=...
  let paramGasUrl = '';
  try {
    const params = new URLSearchParams(window.location.search);
    const rawParam = params.get('gas');
    if (rawParam) {
      const check = validateGasUrl(rawParam);
      if (check.valid && check.cleanUrl) {
        paramGasUrl = check.cleanUrl;
        localStorage.setItem(STORAGE_GAS_URL, paramGasUrl);
      }
      params.delete('gas');
      const nextSearch = params.toString();
      const cleanPath = `${window.location.pathname}${nextSearch ? `?${nextSearch}` : ''}${window.location.hash}`;
      window.history.replaceState({}, '', cleanPath);
    }
  } catch {
    // ignore URL/storage errors
  }

  // 2. Ambil konfigurasi bersama dari backend Express (/api/config)
  try {
    const res = await fetch(`/api/config?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
    });
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = (await res.json()) as {
        ok?: boolean;
        gasUrl?: string;
        source?: 'env' | 'server' | 'none';
      };
      if (data.ok) {
        serverApiAvailable = true;
        serverGasUrl = String(data.gasUrl || '').trim();
        serverConfigSource = data.source || 'none';
        try {
          if (serverGasUrl) {
            localStorage.setItem(STORAGE_GAS_URL, serverGasUrl);
          } else if (!paramGasUrl) {
            localStorage.removeItem(STORAGE_GAS_URL);
          }
        } catch {
          // ignore
        }
      }
    }
  } catch {
    serverApiAvailable = false;
  }
}

export function getGasUrl(): string {
  if (serverGasUrl) return serverGasUrl;
  const envUrl = (import.meta.env.VITE_GAS_WEBAPP_URL as string | undefined) || '';
  if (envUrl.trim()) return envUrl.trim();
  const bundledUrl = String((gasConfig as { gasUrl?: string }).gasUrl || '').trim();
  if (bundledUrl) return bundledUrl;
  try {
    const stored = localStorage.getItem(STORAGE_GAS_URL);
    if (stored && stored.trim()) return stored.trim();
  } catch {
    // ignore storage restrictions
  }
  return '';
}

export function getConfigSource(): 'env' | 'server' | 'local' | 'none' {
  if (serverGasUrl) return serverConfigSource === 'env' ? 'env' : 'server';
  if (getGasUrl()) return 'local';
  return 'none';
}

export function setGasUrl(url: string): void {
  const clean = url.trim();
  if (clean) {
    localStorage.setItem(STORAGE_GAS_URL, clean);
  } else {
    localStorage.removeItem(STORAGE_GAS_URL);
  }
}

export async function saveGasConnection(
  url: string,
  creds: AdminCredentials
): Promise<{ gasUrl: string; source: 'env' | 'server' | 'local' | 'none' }> {
  const check = validateGasUrl(url);
  if (!check.valid) {
    throw new Error(check.error || 'URL Google Apps Script tidak valid.');
  }

  if (serverApiAvailable) {
    const res = await fetch('/api/config', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        gasUrl: check.cleanUrl,
        username: creds.username,
        pin: creds.pin,
      }),
    });

    const data = (await res.json()) as {
      ok?: boolean;
      code?: string;
      message?: string;
      gasUrl?: string;
      source?: 'env' | 'server' | 'none';
    };

    if (!res.ok || !data.ok) {
      const err = new Error(
        data.message || 'Gagal menyimpan koneksi Google Apps Script di server.'
      ) as Error & { code?: string };
      if (data.code) err.code = data.code;
      throw err;
    }

    serverGasUrl = String(data.gasUrl || '').trim();
    serverConfigSource = data.source || 'none';
    setGasUrl(serverGasUrl);
    return {
      gasUrl: serverGasUrl,
      source: getConfigSource(),
    };
  }

  // Fallback jika dijalankan secara statis tanpa Express server
  if (check.cleanUrl) {
    const separator = check.cleanUrl.includes('?') ? '&' : '?';
    const testRes = await fetch(`${check.cleanUrl}${separator}action=public&t=${Date.now()}`, {
      method: 'GET',
      redirect: 'follow',
    });
    if (!testRes.ok) {
      throw new Error(`Gagal terhubung ke Apps Script (HTTP ${testRes.status}).`);
    }
    const testJson = (await testRes.json()) as { ok?: boolean; message?: string };
    if (!testJson.ok) {
      throw new Error(testJson.message || 'Respons Apps Script tidak valid.');
    }
  }
  setGasUrl(check.cleanUrl);
  return {
    gasUrl: check.cleanUrl,
    source: check.cleanUrl ? 'local' : 'none',
  };
}

export function getConnectionMode(): ConnectionMode {
  return getGasUrl() ? 'sheets' : 'simulation';
}

function buildTallies(candidates: Candidate[], votes: VoteRecord[]): CandidateTally[] {
  const sorted = [...candidates].sort((a, b) => a.nomorUrut - b.nomorUrut);
  const countMap: Record<string, number> = {};
  for (const c of sorted) countMap[c.id] = 0;
  for (const v of votes) {
    if (Object.prototype.hasOwnProperty.call(countMap, v.kandidatId)) {
      countMap[v.kandidatId] += 1;
    }
  }
  const total = votes.length;
  return sorted.map((c) => {
    const jumlahSuara = countMap[c.id] || 0;
    const persentase = total > 0 ? Math.round((jumlahSuara / total) * 1000) / 10 : 0;
    return {
      id: c.id,
      nama: c.nama,
      nomorUrut: c.nomorUrut,
      jumlahSuara,
      persentase,
    };
  });
}

function buildBlokTallies(votes: VoteRecord[]): BlokTally[] {
  const map: Record<string, number> = {};
  for (const v of votes) {
    const b = v.blok || 'Lainnya';
    map[b] = (map[b] || 0) + 1;
  }
  return Object.keys(map)
    .sort()
    .map((blok) => ({ blok, jumlahSuara: map[blok] }));
}

async function postToGas<T>(payload: Record<string, unknown>): Promise<T> {
  const url = getGasUrl();
  if (!url) {
    throw new Error('URL Google Apps Script belum diatur.');
  }

  let res: Response;
  try {
    if (serverApiAvailable) {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (!serverGasUrl && url) {
        headers['X-Gas-Url'] = url;
      }
      res = await fetch('/api/gas', {
        method: 'POST',
        headers,
        body: JSON.stringify(payload),
      });
    } else {
      res = await fetch(url, {
        method: 'POST',
        redirect: 'follow',
        headers: {
          'Content-Type': 'text/plain;charset=utf-8',
        },
        body: JSON.stringify(payload),
      });
    }
  } catch {
    throw new Error(
      'Gagal terhubung ke Google Apps Script. Pastikan deployment Web App diset "Who has access: Anyone" dan izin Google Drive sudah disetujui.'
    );
  }

  const rawText = await res.text();
  let data: ({ ok?: boolean; message?: string } & T) | null = null;
  try {
    data = JSON.parse(rawText) as { ok?: boolean; message?: string } & T;
  } catch {
    if (!res.ok) {
      throw new Error(`Koneksi server gagal (HTTP ${res.status}).`);
    }
    throw new Error(
      'Apps Script mengembalikan halaman error/otorisasi (bukan JSON). Buka editor Apps Script, jalankan setupSpreadsheet() untuk menyetujui izin Google Drive, lalu Deploy → New version.'
    );
  }

  if (!res.ok && !data?.message) {
    throw new Error(`Koneksi server gagal (HTTP ${res.status}).`);
  }

  if (!data.ok) {
    const msg = data.message || 'Permintaan ditolak oleh server Google Apps Script.';
    if (msg.includes('Aksi tidak dikenal: uploadCandidatePhoto')) {
      throw new Error(
        'Deployment Code.gs Anda masih versi lama. Salin kode Code.gs terbaru lalu klik Deploy → Manage deployments → Edit → Version: New version.'
      );
    }
    throw new Error(msg);
  }
  return data;
}

export async function fetchPublicSummary(): Promise<PublicElectionData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const candidates = [...store.candidates].sort((a, b) => a.nomorUrut - b.nomorUrut);
    return {
      mode: 'simulation',
      meta: store.meta,
      candidates,
      summary: {
        totalSuara: store.votes.length,
        perKandidat: buildTallies(candidates, store.votes),
      },
      updatedAt: new Date().toISOString(),
    };
  }

  let res: Response;
  if (serverApiAvailable) {
    const headers: Record<string, string> = {};
    if (!serverGasUrl && url) {
      headers['X-Gas-Url'] = url;
    }
    res = await fetch(`/api/gas?t=${Date.now()}`, {
      method: 'GET',
      cache: 'no-store',
      headers,
    });
  } else {
    const separator = url.includes('?') ? '&' : '?';
    res = await fetch(`${url}${separator}action=public&t=${Date.now()}`, {
      method: 'GET',
      redirect: 'follow',
    });
  }

  const data = await res.json();
  if (!res.ok || !data.ok) {
    throw new Error(data.message || `Gagal memuat data dari Google Spreadsheet (HTTP ${res.status}).`);
  }
  return {
    mode: 'sheets',
    meta: data.meta,
    candidates: data.candidates || [],
    summary: data.summary || { totalSuara: 0, perKandidat: [] },
    updatedAt: data.updatedAt || new Date().toISOString(),
  };
}

export async function checkDeviceVoteStatus(deviceId: string): Promise<VoteReceipt | null> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const found = store.votes.find((v) => v.deviceId === deviceId);
    if (!found) {
      clearStoredDeviceVote();
      return null;
    }
    const cand = store.candidates.find((c) => c.id === found.kandidatId);
    const receipt: VoteReceipt = {
      deviceId,
      timestamp: found.timestamp,
      updatedAt: found.updatedAt,
      namaPemilih: found.namaPemilih,
      kandidatId: found.kandidatId,
      kandidatNama: found.kandidatNama,
      nomorUrut: cand?.nomorUrut || 0,
      blok: found.blok,
      nomorRumah: found.nomorRumah,
    };
    saveStoredDeviceVote(receipt);
    return receipt;
  }

  try {
    const res = await postToGas<{ hasVoted: boolean; receipt?: VoteReceipt }>({
      action: 'deviceStatus',
      deviceId,
    });
    if (!res.hasVoted || !res.receipt) {
      clearStoredDeviceVote();
      return null;
    }
    saveStoredDeviceVote(res.receipt);
    return res.receipt;
  } catch {
    // Jika server versi lama belum punya deviceStatus, fallback ke local receipt
    return getStoredDeviceVote();
  }
}

export async function submitVote(
  submission: VoteSubmission
): Promise<{ publicData: PublicElectionData; receipt: VoteReceipt }> {
  const cleanNama = submission.nama.trim();
  const cleanBlok = normalizeBlok(submission.blok);
  const cleanNomor = normalizeHouseNumber(submission.nomorRumah);
  const deviceId = submission.deviceId.trim();

  if (!cleanNama || !cleanBlok || !cleanNomor || !submission.kandidatId || !deviceId) {
    throw new Error('Mohon lengkapi nama lengkap, blok, nomor rumah, dan kandidat pilihan.');
  }

  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    if (store.meta.status === 'Ditutup') {
      throw new Error('Pemungutan suara saat ini telah ditutup oleh panitia RT.');
    }

    const existingDevice = store.votes.find((v) => v.deviceId === deviceId);
    if (existingDevice) {
      throw new Error(
        'Perangkat ini sudah digunakan untuk memilih (1 perangkat hanya dapat memilih 1 kali).'
      );
    }

    const houseKey = normalizeHouseKey(cleanBlok, cleanNomor);
    const duplicate = store.votes.find(
      (v) => normalizeHouseKey(v.blok, v.nomorRumah) === houseKey
    );
    if (duplicate) {
      throw new Error(
        `Rumah Blok ${cleanBlok} No. ${cleanNomor} sudah tercatat menggunakan hak pilihnya.`
      );
    }

    const selected = store.candidates.find((c) => c.id === submission.kandidatId);
    if (!selected) {
      throw new Error('Kandidat yang dipilih tidak ditemukan.');
    }

    const timestamp = new Date().toISOString();
    const newVote: VoteRecord = {
      timestamp,
      namaPemilih: cleanNama,
      blok: cleanBlok,
      nomorRumah: cleanNomor,
      kandidatId: selected.id,
      kandidatNama: selected.nama,
      deviceId,
      updatedAt: '',
    };

    store.votes = [newVote, ...store.votes];
    writeSimStore(store);

    const receipt: VoteReceipt = {
      deviceId,
      timestamp,
      updatedAt: '',
      namaPemilih: cleanNama,
      kandidatId: selected.id,
      kandidatNama: selected.nama,
      nomorUrut: selected.nomorUrut,
      blok: cleanBlok,
      nomorRumah: cleanNomor,
    };
    saveStoredDeviceVote(receipt);

    const candidates = [...store.candidates].sort((a, b) => a.nomorUrut - b.nomorUrut);
    return {
      publicData: {
        mode: 'simulation',
        meta: store.meta,
        candidates,
        summary: {
          totalSuara: store.votes.length,
          perKandidat: buildTallies(candidates, store.votes),
        },
        updatedAt: timestamp,
      },
      receipt,
    };
  }

  const res = await postToGas<{
    meta: ElectionMeta;
    candidates: Candidate[];
    summary: { totalSuara: number; perKandidat: CandidateTally[] };
    receipt: VoteReceipt;
  }>({
    action: 'vote',
    nama: cleanNama,
    blok: cleanBlok,
    nomorRumah: cleanNomor,
    kandidatId: submission.kandidatId,
    deviceId,
  });

  saveStoredDeviceVote(res.receipt);
  return {
    publicData: {
      mode: 'sheets',
      meta: res.meta,
      candidates: res.candidates,
      summary: res.summary,
      updatedAt: new Date().toISOString(),
    },
    receipt: res.receipt,
  };
}

export async function updateDeviceVote(
  deviceId: string,
  kandidatId: string
): Promise<{ publicData: PublicElectionData; receipt: VoteReceipt }> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    if (store.meta.status === 'Ditutup') {
      throw new Error('Pemungutan suara telah ditutup sehingga pilihan tidak dapat diubah.');
    }

    const voteIdx = store.votes.findIndex((v) => v.deviceId === deviceId);
    if (voteIdx === -1) {
      clearStoredDeviceVote();
      throw new Error('Data suara perangkat ini tidak ditemukan.');
    }

    const vote = store.votes[voteIdx];
    const elapsed = Date.now() - new Date(vote.timestamp).getTime();
    if (Number.isNaN(elapsed) || elapsed > VOTE_EDIT_WINDOW_MS) {
      throw new Error('Batas waktu 10 menit telah berakhir. Pilihan Anda sudah terkunci permanen.');
    }

    const selected = store.candidates.find((c) => c.id === kandidatId);
    if (!selected) {
      throw new Error('Kandidat pilihan tidak ditemukan.');
    }

    const updatedAt = new Date().toISOString();
    store.votes[voteIdx] = {
      ...vote,
      kandidatId: selected.id,
      kandidatNama: selected.nama,
      updatedAt,
    };
    writeSimStore(store);

    const receipt: VoteReceipt = {
      deviceId,
      timestamp: vote.timestamp,
      updatedAt,
      namaPemilih: vote.namaPemilih,
      kandidatId: selected.id,
      kandidatNama: selected.nama,
      nomorUrut: selected.nomorUrut,
      blok: vote.blok,
      nomorRumah: vote.nomorRumah,
    };
    saveStoredDeviceVote(receipt);

    const candidates = [...store.candidates].sort((a, b) => a.nomorUrut - b.nomorUrut);
    return {
      publicData: {
        mode: 'simulation',
        meta: store.meta,
        candidates,
        summary: {
          totalSuara: store.votes.length,
          perKandidat: buildTallies(candidates, store.votes),
        },
        updatedAt,
      },
      receipt,
    };
  }

  const res = await postToGas<{
    meta: ElectionMeta;
    candidates: Candidate[];
    summary: { totalSuara: number; perKandidat: CandidateTally[] };
    receipt: VoteReceipt;
  }>({
    action: 'updateVote',
    deviceId,
    kandidatId,
  });

  saveStoredDeviceVote(res.receipt);
  return {
    publicData: {
      mode: 'sheets',
      meta: res.meta,
      candidates: res.candidates,
      summary: res.summary,
      updatedAt: new Date().toISOString(),
    },
    receipt: res.receipt,
  };
}

function buildSimDashboardResponse(
  store: SimulationStore,
  user: StoredAdminUser
): AdminDashboardData {
  const candidates = [...store.candidates].sort((a, b) => a.nomorUrut - b.nomorUrut);
  return {
    mode: 'simulation',
    currentUser: {
      id: user.id,
      username: user.username,
      nama: user.nama,
      role: user.role,
    },
    meta: store.meta,
    candidates,
    summary: {
      totalSuara: store.votes.length,
      perKandidat: buildTallies(candidates, store.votes),
      perBlok: buildBlokTallies(store.votes),
    },
    votes: store.votes,
    adminUsers:
      user.role === 'superadmin'
        ? store.adminUsers.map(({ pin: _pin, ...rest }) => rest)
        : undefined,
    updatedAt: new Date().toISOString(),
  };
}

function parseGasDashboardResponse(res: {
  currentUser: AdminSessionUser;
  meta: ElectionMeta;
  candidates: Candidate[];
  summary: { totalSuara: number; perKandidat: CandidateTally[]; perBlok: BlokTally[] };
  votes: VoteRecord[];
  adminUsers?: AdminUser[];
  updatedAt: string;
}): AdminDashboardData {
  return {
    mode: 'sheets',
    currentUser: res.currentUser,
    meta: res.meta,
    candidates: res.candidates || [],
    summary: res.summary,
    votes: res.votes || [],
    adminUsers: res.adminUsers,
    updatedAt: res.updatedAt || new Date().toISOString(),
  };
}

export async function fetchAdminDashboard(creds: AdminCredentials): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'adminDashboard',
    username: creds.username,
    pin: creds.pin,
  });
  return parseGasDashboardResponse(res);
}

export async function saveCandidateAdmin(
  creds: AdminCredentials,
  candidate: Partial<Candidate> & { nama: string; nomorUrut: number; visiMisi: string; fotoUrl: string }
): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);

    const cleanFoto = candidate.fotoUrl.trim();
    if (cleanFoto && !isSafeImageUrl(cleanFoto)) {
      throw new Error('URL foto harus diawali http:// atau https://.');
    }

    if (candidate.id) {
      store.candidates = store.candidates.map((c) =>
        c.id === candidate.id
          ? {
              ...c,
              nama: candidate.nama.trim(),
              nomorUrut: Number(candidate.nomorUrut) || c.nomorUrut,
              visiMisi: candidate.visiMisi.trim(),
              fotoUrl: cleanFoto,
            }
          : c
      );
      store.votes = store.votes.map((v) =>
        v.kandidatId === candidate.id ? { ...v, kandidatNama: candidate.nama.trim() } : v
      );
    } else {
      const newCand: Candidate = {
        id: `KND-${String(Date.now()).slice(-6)}`,
        nama: candidate.nama.trim(),
        nomorUrut: Number(candidate.nomorUrut) || store.candidates.length + 1,
        visiMisi: candidate.visiMisi.trim(),
        fotoUrl: cleanFoto,
      };
      store.candidates.push(newCand);
    }

    writeSimStore(store);
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'saveCandidate',
    username: creds.username,
    pin: creds.pin,
    candidate,
  });
  return parseGasDashboardResponse(res);
}

function readFileAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result);
      } else {
        reject(new Error('Gagal membaca data file gambar.'));
      }
    };
    reader.onerror = () => reject(new Error('Gagal membaca file gambar dari perangkat.'));
    reader.readAsDataURL(file);
  });
}

async function compressImageFile(file: File, maxSize = 640, quality = 0.82): Promise<{
  dataUrl: string;
  base64Data: string;
  mimeType: string;
}> {
  const hasImageMime = Boolean(file.type && file.type.startsWith('image/'));
  const hasImageExt = /\.(jpe?g|png|webp|gif|bmp|avif)$/i.test(file.name || '');

  if (!hasImageMime && !hasImageExt) {
    throw new Error('File yang dipilih bukan gambar. Gunakan JPG, PNG, WebP, atau GIF.');
  }

  if (/\.heic$|\.heif$/i.test(file.name || '') || /heic|heif/i.test(file.type || '')) {
    throw new Error(
      'Format HEIC/HEIF belum didukung langsung oleh browser. Silakan ubah ke JPG/PNG atau pilih gambar JPG/PNG.'
    );
  }

  const rawDataUrl = await readFileAsDataUrl(file);
  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const el = new Image();
    el.onload = () => resolve(el);
    el.onerror = () =>
      reject(new Error('Format gambar tidak dapat diproses browser. Gunakan file JPG atau PNG.'));
    el.src = rawDataUrl;
  });

  let { width, height } = img;
  if (width > maxSize || height > maxSize) {
    if (width >= height) {
      height = Math.round((height * maxSize) / width);
      width = maxSize;
    } else {
      width = Math.round((width * maxSize) / height);
      height = maxSize;
    }
  }

  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, width);
  canvas.height = Math.max(1, height);
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Browser tidak mendukung pemrosesan gambar.');
  }
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

  const outputMime = 'image/jpeg';
  const dataUrl = canvas.toDataURL(outputMime, quality);
  const base64Data = dataUrl.split('base64,')[1] || '';

  return {
    dataUrl,
    base64Data,
    mimeType: outputMime,
  };
}

export async function uploadCandidatePhotoAdmin(
  creds: AdminCredentials,
  file: File,
  candidateHintName?: string
): Promise<{
  fotoUrl: string;
  folderName?: string;
  fileName?: string;
  mode: ConnectionMode;
}> {
  const { dataUrl, base64Data, mimeType } = await compressImageFile(file);
  const url = getGasUrl();

  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);
    return {
      fotoUrl: dataUrl,
      folderName: 'Penyimpanan Simulasi Lokal',
      fileName: file.name,
      mode: 'simulation',
    };
  }

  const safeHint = (candidateHintName || 'kandidat')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '_')
    .replace(/^_+|_+$/g, '');

  const res = await postToGas<{
    fotoUrl: string;
    fileId: string;
    fileName: string;
    folderName: string;
  }>({
    action: 'uploadCandidatePhoto',
    username: creds.username,
    pin: creds.pin,
    fileName: safeHint || file.name,
    mimeType,
    base64Data,
  });

  return {
    fotoUrl: res.fotoUrl,
    folderName: res.folderName,
    fileName: res.fileName,
    mode: 'sheets',
  };
}

export async function deleteCandidateAdmin(
  creds: AdminCredentials,
  candidateId: string
): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);
    store.candidates = store.candidates.filter((c) => c.id !== candidateId);
    writeSimStore(store);
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'deleteCandidate',
    username: creds.username,
    pin: creds.pin,
    candidateId,
  });
  return parseGasDashboardResponse(res);
}

export async function deleteVoteAdmin(
  creds: AdminCredentials,
  vote: VoteRecord
): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);
    const targetKey = normalizeHouseKey(vote.blok, vote.nomorRumah);
    store.votes = store.votes.filter(
      (v) => !(v.timestamp === vote.timestamp && normalizeHouseKey(v.blok, v.nomorRumah) === targetKey)
    );
    writeSimStore(store);
    const localVote = getStoredDeviceVote();
    if (localVote && vote.deviceId && localVote.deviceId === vote.deviceId) {
      clearStoredDeviceVote();
    }
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'deleteVote',
    username: creds.username,
    pin: creds.pin,
    voteTimestamp: vote.timestamp,
    blok: vote.blok,
    nomorRumah: vote.nomorRumah,
  });
  return parseGasDashboardResponse(res);
}

export async function resetVotesAdmin(creds: AdminCredentials): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);
    store.votes = [];
    writeSimStore(store);
    clearStoredDeviceVote();
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'resetVotes',
    username: creds.username,
    pin: creds.pin,
  });
  clearStoredDeviceVote();
  return parseGasDashboardResponse(res);
}

export async function updateSettingsAdmin(
  creds: AdminCredentials,
  settings: ElectionMeta
): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const user = authenticateSimUser(store, creds);
    requireSuperadmin(user);
    store.meta = {
      judul: settings.judul.trim() || store.meta.judul,
      periode: settings.periode.trim() || store.meta.periode,
      status: settings.status,
    };
    writeSimStore(store);
    return buildSimDashboardResponse(store, user);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'updateSettings',
    username: creds.username,
    pin: creds.pin,
    settings,
  });
  return parseGasDashboardResponse(res);
}

export async function saveAdminUserAdmin(
  creds: AdminCredentials,
  adminUser: Partial<AdminUser> & {
    username: string;
    nama: string;
    role: 'superadmin' | 'admin';
    pin?: string;
    aktif: boolean;
  }
): Promise<{ dashboard: AdminDashboardData; updatedSelfCreds?: AdminCredentials }> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const current = authenticateSimUser(store, creds);
    requireSuperadmin(current);

    const cleanUsername = adminUser.username.trim().toLowerCase().replace(/\s+/g, '');
    const cleanNama = adminUser.nama.trim();
    const cleanPin = (adminUser.pin || '').trim();
    if (!cleanUsername || !cleanNama) {
      throw new Error('Username dan nama lengkap wajib diisi.');
    }

    const dup = store.adminUsers.find(
      (u) => u.username.toLowerCase() === cleanUsername && u.id !== adminUser.id
    );
    if (dup) {
      throw new Error(`Username "${cleanUsername}" sudah digunakan.`);
    }

    let updatedSelfCreds: AdminCredentials | undefined;

    if (adminUser.id) {
      const idx = store.adminUsers.findIndex((u) => u.id === adminUser.id);
      if (idx === -1) throw new Error('User admin tidak ditemukan.');
      const existing = store.adminUsers[idx];
      const nextPin = cleanPin || existing.pin;
      if (nextPin.length < 4) throw new Error('PIN minimal 4 karakter.');

      if (existing.role === 'superadmin' && (adminUser.role !== 'superadmin' || !adminUser.aktif)) {
        const otherActiveSuper = store.adminUsers.filter(
          (u) => u.role === 'superadmin' && u.aktif && u.id !== existing.id
        );
        if (otherActiveSuper.length === 0) {
          throw new Error('Minimal harus ada 1 akun Superadmin aktif.');
        }
      }

      store.adminUsers[idx] = {
        ...existing,
        username: cleanUsername,
        nama: cleanNama,
        role: adminUser.role,
        pin: nextPin,
        aktif: adminUser.aktif,
      };

      if (existing.id === current.id) {
        updatedSelfCreds = { username: cleanUsername, pin: nextPin };
      }
    } else {
      if (cleanPin.length < 4) {
        throw new Error('PIN baru wajib diisi minimal 4 karakter.');
      }
      store.adminUsers.push({
        id: `ADM-${String(Date.now()).slice(-6)}`,
        username: cleanUsername,
        nama: cleanNama,
        role: adminUser.role,
        pin: cleanPin,
        aktif: adminUser.aktif,
      });
    }

    writeSimStore(store);
    const refreshedCurrent = authenticateSimUser(store, updatedSelfCreds || creds);
    return {
      dashboard: buildSimDashboardResponse(store, refreshedCurrent),
      updatedSelfCreds,
    };
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'saveAdminUser',
    username: creds.username,
    pin: creds.pin,
    adminUser,
  });
  const dashboard = parseGasDashboardResponse(res);
  let updatedSelfCreds: AdminCredentials | undefined;
  if (adminUser.id && adminUser.id === dashboard.currentUser.id) {
    updatedSelfCreds = {
      username: adminUser.username.trim().toLowerCase(),
      pin: adminUser.pin?.trim() || creds.pin,
    };
  }
  return { dashboard, updatedSelfCreds };
}

export async function deleteAdminUserAdmin(
  creds: AdminCredentials,
  userId: string
): Promise<AdminDashboardData> {
  const url = getGasUrl();
  if (!url) {
    const store = readSimStore();
    const current = authenticateSimUser(store, creds);
    requireSuperadmin(current);
    if (userId === current.id) {
      throw new Error('Anda tidak dapat menghapus akun yang sedang digunakan.');
    }
    const target = store.adminUsers.find((u) => u.id === userId);
    if (!target) throw new Error('User admin tidak ditemukan.');
    if (target.role === 'superadmin') {
      const otherActiveSuper = store.adminUsers.filter(
        (u) => u.role === 'superadmin' && u.aktif && u.id !== userId
      );
      if (otherActiveSuper.length === 0) {
        throw new Error('Minimal harus ada 1 akun Superadmin aktif.');
      }
    }
    store.adminUsers = store.adminUsers.filter((u) => u.id !== userId);
    writeSimStore(store);
    return buildSimDashboardResponse(store, current);
  }

  const res = await postToGas<AdminDashboardData>({
    action: 'deleteAdminUser',
    username: creds.username,
    pin: creds.pin,
    userId,
  });
  return parseGasDashboardResponse(res);
}

export function resetSimulationDemo(creds: AdminCredentials): AdminDashboardData {
  const currentStore = readSimStore();
  const user = authenticateSimUser(currentStore, creds);
  requireSuperadmin(user);

  const fresh = createInitialSimulationStore();
  fresh.adminUsers = currentStore.adminUsers;
  writeSimStore(fresh);
  clearStoredDeviceVote();
  return buildSimDashboardResponse(fresh, user);
}
