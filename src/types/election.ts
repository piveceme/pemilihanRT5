export type ConnectionMode = 'sheets' | 'simulation';

export type ElectionStatus = 'Dibuka' | 'Ditutup';

export type AdminRole = 'superadmin' | 'admin';

export interface AdminUser {
  id: string;
  username: string;
  nama: string;
  role: AdminRole;
  pin?: string;
  aktif: boolean;
}

export interface AdminCredentials {
  username: string;
  pin: string;
}

export interface AdminSessionUser {
  id: string;
  username: string;
  nama: string;
  role: AdminRole;
}

export interface ElectionMeta {
  judul: string;
  periode: string;
  status: ElectionStatus;
}

export interface Candidate {
  id: string;
  nama: string;
  nomorUrut: number;
  visiMisi: string;
  fotoUrl: string;
}

export interface CandidateTally {
  id: string;
  nama: string;
  nomorUrut: number;
  jumlahSuara: number;
  persentase: number;
}

export interface BlokTally {
  blok: string;
  jumlahSuara: number;
}

export interface PublicElectionData {
  mode: ConnectionMode;
  meta: ElectionMeta;
  candidates: Candidate[];
  summary: {
    totalSuara: number;
    perKandidat: CandidateTally[];
  };
  updatedAt: string;
}

export interface VoteRecord {
  timestamp: string;
  namaPemilih: string;
  blok: string;
  nomorRumah: string;
  kandidatId: string;
  kandidatNama: string;
  deviceId?: string;
  updatedAt?: string;
}

export interface AdminDashboardData {
  mode: ConnectionMode;
  currentUser: AdminSessionUser;
  meta: ElectionMeta;
  candidates: Candidate[];
  summary: {
    totalSuara: number;
    perKandidat: CandidateTally[];
    perBlok: BlokTally[];
  };
  votes: VoteRecord[];
  adminUsers?: AdminUser[];
  updatedAt: string;
}

export interface VoteSubmission {
  nama: string;
  blok: string;
  nomorRumah: string;
  kandidatId: string;
  deviceId: string;
}

export interface VoteReceipt {
  deviceId: string;
  timestamp: string;
  updatedAt?: string;
  namaPemilih: string;
  kandidatId: string;
  kandidatNama: string;
  nomorUrut: number;
  blok: string;
  nomorRumah: string;
}

export interface ToastMessage {
  id: string;
  type: 'success' | 'error' | 'info';
  title: string;
  description?: string;
}
