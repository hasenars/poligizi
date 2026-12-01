import type { KaderBalita, KaderPenimbanganRecord } from '@/types';

export const BALITA_STORAGE_KEY = 'poligizi:kader:balita';
export const PENIMBANGAN_STORAGE_KEY = 'poligizi:kader:penimbangan';

export const initialBalitaList: KaderBalita[] = [
  {
    id: '1',
    nik: '3271038491020001',
    nama: 'Muhammad Bilal Al-Fatih',
    gender: 'L',
    tglLahir: '12 Okt 2022',
    usia: '24 Bln',
    namaIbu: 'Ny. Rahmawati',
    nikIbu: '3271035510880002',
    rtRw: 'RT 02 / RW 04',
    bbTerakhir: '9.80 kg',
    tbTerakhir: '80.5 cm',
    lilaTerakhir: '12.8 cm',
    tglTimbangTerakhir: '12 Okt 2024',
    status: 'stunting',
  },
  {
    id: '2',
    nik: '3271035512210003',
    nama: 'Aisyah Putri Azzahra',
    gender: 'P',
    tglLahir: '15 Apr 2023',
    usia: '18 Bln',
    namaIbu: 'Ny. Nurul Hidayah',
    nikIbu: '3271036204900001',
    rtRw: 'RT 01 / RW 04',
    bbTerakhir: '10.20 kg',
    tbTerakhir: '82.0 cm',
    lilaTerakhir: '14.5 cm',
    tglTimbangTerakhir: '12 Okt 2024',
    status: 'normal',
  },
  {
    id: '3',
    nik: '3271031908220005',
    nama: 'Kenzo Alvaro Daniswara',
    gender: 'L',
    tglLahir: '10 Agt 2022',
    usia: '26 Bln',
    namaIbu: 'Ny. Dian Kusuma',
    nikIbu: '3271034109890004',
    rtRw: 'RT 03 / RW 04',
    bbTerakhir: '10.50 kg',
    tbTerakhir: '86.2 cm',
    lilaTerakhir: '13.0 cm',
    tglTimbangTerakhir: '10 Okt 2024',
    status: 'underweight',
  },
  {
    id: '4',
    nik: '3271034403230002',
    nama: 'Nathania Queensha',
    gender: 'P',
    tglLahir: '03 Mar 2023',
    usia: '19 Bln',
    namaIbu: 'Ny. Erna Susanti',
    nikIbu: '3271035212910003',
    rtRw: 'RT 01 / RW 04',
    bbTerakhir: '13.40 kg',
    tbTerakhir: '81.0 cm',
    lilaTerakhir: '16.2 cm',
    tglTimbangTerakhir: '08 Okt 2024',
    status: 'overweight',
  },
  {
    id: '5',
    nik: '3271032101230007',
    nama: 'Bagas Satria Wardhana',
    gender: 'L',
    tglLahir: '21 Jan 2023',
    usia: '21 Bln',
    namaIbu: 'Ny. Wulan Safitri',
    nikIbu: '3271034805920005',
    rtRw: 'RT 02 / RW 04',
    bbTerakhir: '11.60 kg',
    tbTerakhir: '85.0 cm',
    lilaTerakhir: '15.0 cm',
    tglTimbangTerakhir: '05 Okt 2024',
    status: 'normal',
  },
];

function isKaderBalita(value: unknown): value is KaderBalita {
  if (typeof value !== 'object' || value === null) return false;

  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.nik === 'string' &&
    typeof record.nama === 'string' &&
    (record.gender === 'L' || record.gender === 'P') &&
    typeof record.tglLahir === 'string' &&
    typeof record.usia === 'string' &&
    typeof record.namaIbu === 'string' &&
    typeof record.nikIbu === 'string' &&
    typeof record.rtRw === 'string' &&
    typeof record.bbTerakhir === 'string' &&
    typeof record.tbTerakhir === 'string' &&
    typeof record.lilaTerakhir === 'string' &&
    typeof record.tglTimbangTerakhir === 'string' &&
    ['normal', 'stunting', 'wasting', 'underweight', 'overweight'].includes(
      String(record.status),
    )
  );
}

export function readKaderBalita(): KaderBalita[] {
  const saved = window.localStorage.getItem(BALITA_STORAGE_KEY);
  if (!saved) return initialBalitaList;

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isKaderBalita)) {
    throw new Error('Data balita tersimpan tidak valid.');
  }

  return parsed;
}

export function saveKaderBalita(records: KaderBalita[]) {
  window.localStorage.setItem(BALITA_STORAGE_KEY, JSON.stringify(records));
}

function isKaderPenimbanganRecord(
  value: unknown,
): value is KaderPenimbanganRecord {
  if (typeof value !== 'object' || value === null) return false;

  const record = value as Record<string, unknown>;
  return (
    typeof record.id === 'string' &&
    typeof record.balitaId === 'string' &&
    typeof record.tanggal === 'string' &&
    typeof record.bb === 'string' &&
    typeof record.tb === 'string' &&
    typeof record.lila === 'string' &&
    typeof record.lk === 'string' &&
    (record.posisi === 'terlentang' || record.posisi === 'berdiri') &&
    (record.edema === 'tidak' || record.edema === 'ada')
  );
}

export function readKaderPenimbangan(): KaderPenimbanganRecord[] {
  const saved = window.localStorage.getItem(PENIMBANGAN_STORAGE_KEY);
  if (!saved) return [];

  const parsed: unknown = JSON.parse(saved);
  if (!Array.isArray(parsed) || !parsed.every(isKaderPenimbanganRecord)) {
    throw new Error('Data penimbangan tersimpan tidak valid.');
  }

  return parsed;
}

export function saveKaderPenimbangan(records: KaderPenimbanganRecord[]) {
  window.localStorage.setItem(PENIMBANGAN_STORAGE_KEY, JSON.stringify(records));
}
