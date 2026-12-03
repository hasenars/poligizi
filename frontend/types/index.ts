// frontend/types/index.ts

export type StatusGizi = 'normal' | 'stunting' | 'wasting' | 'underweight' | 'overweight';
export type RoleUser = 'kader' | 'orangtua' | 'admin';

export interface User {
  id: string;
  nama: string;
  email: string;
  role: RoleUser;
  posyandu?: string;
}

export interface Balita {
  id: string;
  nik: string;
  nama: string;
  jenisKelamin: 'L' | 'P';
  tglLahir: string;
  namaOrangTua: string;
  posyandu: string;
  bbTerakhir?: number;
  tbTerakhir?: number;
  statusGiziTerakhir?: StatusGizi;
}

export interface CatatanPenimbangan {
  id: string;
  balitaId: string;
  tglTimbang: string;
  umurBulan: number;
  bb: number; // kg
  tb: number; // cm
  lk?: number; // lingkar kepala (cm)
  lila?: number; // lingkar lengan atas (cm)
  zscoreTbu?: number;
  zscoreBbu?: number;
  zscoreBbtb?: number;
  statusGizi: StatusGizi;
  catatanKader?: string;
}

export interface BalitaPenimbanganDashboard {
  id: string;
  nik: string;
  nama: string;
  usia: string;
  gender: 'L' | 'P';
  tglTimbang: string;
  bb: string;
  tb: string;
  lila: string;
  status: StatusGizi;
  rtRw: string;
}

export interface KaderBalita {
  id: string;
  nik: string;
  nama: string;
  gender: 'L' | 'P';
  tglLahir: string;
  usia: string;
  namaIbu: string;
  nikIbu: string;
  rtRw: string;
  bbTerakhir: string;
  tbTerakhir: string;
  lilaTerakhir: string;
  tglTimbangTerakhir: string;
  status: StatusGizi;
}

export interface KaderPenimbanganRecord {
  id: string;
  balitaId: string;
  tanggal: string;
  bb: string;
  tb: string;
  lila: string;
  lk: string;
  posisi: 'terlentang' | 'berdiri';
  edema: 'tidak' | 'ada';
}
