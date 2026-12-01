'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { 
  Users, 
  PlusCircle, 
  Search, 
  Eye, 
  Trash2, 
  Download, 
  X, 
  Bell,
  Baby, 
  Activity, 
} from 'lucide-react';
import { SidebarKader } from '@/components/SidebarKader';
import { BadgeStatus } from '@/components/ui/Badge';
import type { KaderBalita, StatusGizi } from '@/types';
import { initialBalitaList, readKaderBalita, saveKaderBalita } from './data';

const statusOptions: { value: StatusGizi; label: string }[] = [
  { value: 'normal', label: 'Normal' },
  { value: 'stunting', label: 'Stunting' },
  { value: 'wasting', label: 'Wasting' },
  { value: 'underweight', label: 'Underweight' },
  { value: 'overweight', label: 'Overweight' },
];

function getAgeInMonths(dateOfBirth: string) {
  const birthDate = new Date(`${dateOfBirth}T00:00:00`);
  const today = new Date();
  return Math.max(
    0,
    (today.getFullYear() - birthDate.getFullYear()) * 12 +
      today.getMonth() -
      birthDate.getMonth() -
      (today.getDate() < birthDate.getDate() ? 1 : 0),
  );
}

function formatIndonesianDate(date: string) {
  return new Intl.DateTimeFormat('id-ID', {
    day: '2-digit',
    month: 'short',
    year: 'numeric',
  }).format(new Date(`${date}T00:00:00`));
}

export default function DataBalitaKaderPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [isAddModalOpen, setIsAddModalOpen] = useState(false);
  const [balitaList, setBalitaList] = useState(initialBalitaList);
  const [selectedStatus, setSelectedStatus] = useState('');
  const [selectedRtRw, setSelectedRtRw] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const [notice, setNotice] = useState('');

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        setBalitaList(readKaderBalita());
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Data balita gagal dimuat.',
        );
      }
    });

    return () => {
      active = false;
    };
  }, []);

  const filteredBalita = useMemo(() => {
    const query = searchQuery.trim().toLocaleLowerCase('id-ID');
    return balitaList.filter((item) => {
      const matchesQuery = `${item.nama} ${item.nik} ${item.namaIbu}`
        .toLocaleLowerCase('id-ID')
        .includes(query);
      const matchesStatus = !selectedStatus || item.status === selectedStatus;
      const matchesRtRw = !selectedRtRw || item.rtRw === selectedRtRw;
      return matchesQuery && matchesStatus && matchesRtRw;
    });
  }, [balitaList, searchQuery, selectedRtRw, selectedStatus]);

  function handleAddBalita(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    const tglLahir = String(formData.get('tglLahir') ?? '');
    const usiaBulan = getAgeInMonths(tglLahir);
    const nik = String(formData.get('nik') ?? '').trim();
    if (balitaList.some((item) => item.nik === nik)) {
      setErrorMessage('NIK balita sudah terdaftar.');
      return;
    }

    const newBalita: KaderBalita = {
      id: `${Date.now()}`,
      nik,
      nama: String(formData.get('nama') ?? '').trim(),
      gender: formData.get('gender') === 'P' ? 'P' : 'L',
      tglLahir: formatIndonesianDate(tglLahir),
      usia: `${usiaBulan} Bln`,
      namaIbu: String(formData.get('namaIbu') ?? '').trim(),
      nikIbu: String(formData.get('nikIbu') ?? '').trim(),
      rtRw: String(formData.get('rtRw') ?? ''),
      bbTerakhir: '-',
      tbTerakhir: '-',
      lilaTerakhir: '-',
      tglTimbangTerakhir: '-',
      status: 'normal',
    };

    try {
      const nextList = [newBalita, ...balitaList];
      saveKaderBalita(nextList);
      setBalitaList(nextList);
      setIsAddModalOpen(false);
      setNotice('Data balita berhasil ditambahkan.');
      setErrorMessage('');
      event.currentTarget.reset();
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Data balita gagal disimpan.',
      );
    }
  }

  function handleDeleteBalita(balita: KaderBalita) {
    if (!window.confirm(`Hapus data ${balita.nama}?`)) return;

    try {
      const nextList = balitaList.filter((item) => item.id !== balita.id);
      saveKaderBalita(nextList);
      setBalitaList(nextList);
      setNotice('Data balita berhasil dihapus.');
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Data balita gagal dihapus.',
      );
    }
  }

  function handleExport() {
    const header = [
      'NIK',
      'Nama',
      'Jenis Kelamin',
      'Tanggal Lahir',
      'Nama Ibu',
      'Wilayah',
      'Status Gizi',
    ];
    const rows = filteredBalita.map((item) => [
      item.nik,
      item.nama,
      item.gender,
      item.tglLahir,
      item.namaIbu,
      item.rtRw,
      item.status,
    ]);
    const csv = [header, ...rows]
      .map((row) =>
        row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(','),
      )
      .join('\r\n');
    const url = URL.createObjectURL(
      new Blob([`\uFEFF${csv}`], { type: 'text/csv;charset=utf-8' }),
    );
    const link = document.createElement('a');
    link.href = url;
    link.download = 'data-balita-posyandu.csv';
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen bg-[#F9FAFB] flex font-sans text-slate-800">
      {/* Sidebar Role Kader */}
      <SidebarKader />

      {/* Main Content Area */}
      <main className="flex-1 flex flex-col min-w-0 overflow-y-auto">
        
        {/* Header Bar */}
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-8 py-4 shadow-sm">
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <span className="font-semibold text-[#00A896]">Posyandu Mawar 04, Kelurahan Sukamaju</span>
            <span>/</span>
            <span>Monitoring Balita</span>
            <span>/</span>
            <span className="font-semibold text-slate-800">Data Balita</span>
          </div>
          <div className="flex items-center gap-4">
            <div className="relative">
              <span className="absolute -right-0.5 -top-0.5 h-2.5 w-2.5 rounded-full bg-rose-500 ring-2 ring-white" />
              <button
                aria-label="Notifikasi"
                className="rounded-full p-2 text-slate-600 transition-colors hover:bg-slate-100"
                type="button"
              >
                <Bell aria-hidden="true" className="h-5 w-5" />
              </button>
            </div>
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00A896]/10 text-sm font-bold text-[#00A896]">
                SR
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Ibu Siti Rahayu</p>
                <p className="text-[11px] text-slate-500">Kader Posyandu Mawar 04</p>
              </div>
            </div>
          </div>
        </header>

        <div className="p-8 space-y-6">
          
          {/* Header Action */}
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
            <div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight">Data Balita Terdaftar</h1>
              <p className="text-xs text-slate-500 mt-1">
                Kelola informasi master data anak dan lihat riwayat tumbuh kembang balita di wilayah Posyandu Mawar 04.
              </p>
            </div>
            
            <div className="flex items-center gap-3">
              <button
                onClick={handleExport}
                type="button"
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-white border border-gray-200 hover:bg-gray-50 text-slate-700 text-xs font-semibold rounded-xl transition-all shadow-sm"
              >
                <Download className="w-4 h-4 text-slate-500" />
                Ekspor CSV
              </button>
              
              <button 
                onClick={() => {
                  setErrorMessage('');
                  setIsAddModalOpen(true);
                }}
                className="inline-flex items-center gap-2 px-4 py-2.5 bg-[#00A896] hover:bg-[#008f80] text-white text-xs font-semibold rounded-xl transition-all shadow-sm shadow-[#00A896]/20"
              >
                <PlusCircle className="w-4 h-4" />
                Tambah Balita Baru
              </button>
            </div>
          </div>

          {(errorMessage || notice) && (
            <p
              className={`rounded-xl border p-3 text-xs ${
                errorMessage
                  ? 'border-rose-200 bg-rose-50 text-rose-700'
                  : 'border-emerald-200 bg-emerald-50 text-emerald-700'
              }`}
              role={errorMessage ? 'alert' : 'status'}
            >
              {errorMessage || notice}
            </p>
          )}

          {/* Quick Info Cards */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Total Balita Terdaftar</p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{balitaList.length} <span className="text-xs font-normal text-slate-500">Anak</span></h3>
              </div>
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-[#00A896] flex items-center justify-center">
                <Users className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Laki-Laki / Perempuan</p>
                <h3 className="text-2xl font-extrabold text-slate-900 mt-1">{balitaList.filter((item) => item.gender === 'L').length} <span className="text-xs font-normal text-slate-500">L</span> / {balitaList.filter((item) => item.gender === 'P').length} <span className="text-xs font-normal text-slate-500">P</span></h3>
              </div>
              <div className="w-11 h-11 rounded-xl bg-sky-50 text-sky-600 flex items-center justify-center">
                <Baby className="w-5 h-5" />
              </div>
            </div>

            <div className="bg-white border border-gray-100 rounded-2xl p-5 shadow-sm flex items-center justify-between">
              <div>
                <p className="text-xs font-medium text-slate-400 uppercase tracking-wider">Balita Butuh Intervensi</p>
                <h3 className="text-2xl font-extrabold text-rose-600 mt-1">{balitaList.filter((item) => item.status !== 'normal').length} <span className="text-xs font-normal text-slate-500">Anak</span></h3>
              </div>
              <div className="w-11 h-11 rounded-xl bg-rose-50 text-rose-500 flex items-center justify-center">
                <Activity className="w-5 h-5" />
              </div>
            </div>
          </div>

          {/* Main Table Container */}
          <div className="bg-white border border-gray-100 rounded-2xl p-6 shadow-sm space-y-4">
            
            {/* Search & Filter Toolbar */}
            <div className="flex flex-col sm:flex-row items-center gap-3">
              <div className="relative flex-1 w-full">
                <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                <input 
                  type="text" 
                  aria-label="Cari balita berdasarkan NIK, nama, atau nama ibu"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari NIK / Nama Balita / Nama Ibu..." 
                  className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs focus:outline-none focus:border-[#00A896] transition-colors"
                />
              </div>
              <select
                aria-label="Filter status gizi"
                value={selectedStatus}
                onChange={(event) => setSelectedStatus(event.target.value)}
                className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-slate-600 focus:outline-none focus:border-[#00A896]"
              >
                <option value="">Semua Status Gizi</option>
                {statusOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <select
                aria-label="Filter RT/RW"
                value={selectedRtRw}
                onChange={(event) => setSelectedRtRw(event.target.value)}
                className="px-3 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-medium text-slate-600 focus:outline-none focus:border-[#00A896]"
              >
                <option value="">Semua RT/RW</option>
                {Array.from(new Set(balitaList.map((item) => item.rtRw))).map(
                  (rtRw) => (
                    <option key={rtRw} value={rtRw}>
                      {rtRw}
                    </option>
                  ),
                )}
              </select>
            </div>

            {/* Table */}
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-[11px] font-bold text-slate-400 uppercase tracking-wider bg-gray-50/50">
                    <th className="py-3 px-4">Nama Balita & NIK</th>
                    <th className="py-3 px-4">Usia</th>
                    <th className="py-3 px-4">Orang Tua (Ibu)</th>
                    <th className="py-3 px-4">Wilayah</th>
                    <th className="py-3 px-4">Pengukuran Terakhir</th>
                    <th className="py-3 px-4">Status Gizi</th>
                    <th className="py-3 px-4 text-center">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-gray-50 text-xs">
                  {filteredBalita.map((item) => (
                    <tr key={item.id} className="hover:bg-teal-50/20 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className={`w-8 h-8 rounded-full font-bold text-[10px] flex items-center justify-center shrink-0 ${item.gender === 'L' ? 'bg-sky-100 text-sky-700' : 'bg-pink-100 text-pink-700'}`}>
                            {item.gender}
                          </div>
                          <div>
                            <p className="font-bold text-slate-800">{item.nama}</p>
                            <p className="text-[11px] text-slate-400 font-mono">{item.nik}</p>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">{item.usia}</td>
                      <td className="py-3.5 px-4 text-slate-600">{item.namaIbu}</td>
                      <td className="py-3.5 px-4 text-slate-600">{item.rtRw}</td>
                      <td className="py-3.5 px-4">
                        <p className="font-semibold text-slate-800">{item.bbTerakhir} &bull; {item.tbTerakhir}</p>
                        <p className="text-[11px] text-slate-400">{item.tglTimbangTerakhir}</p>
                      </td>
                      <td className="py-3.5 px-4">
                        <BadgeStatus status={item.status} />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center justify-center gap-1.5">
                          <Link
                            href={`/kader/data-balita/${item.id}`}
                            title="Lihat Detail & Riwayat" 
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-teal-50 hover:bg-teal-100 text-[#00A896] font-semibold text-[11px] rounded-lg transition-colors"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Detail
                          </Link>
                          <button
                            aria-label={`Hapus data ${item.nama}`}
                            onClick={() => handleDeleteBalita(item)}
                            type="button"
                            title="Hapus Data"
                            className="p-1.5 text-slate-500 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                  {filteredBalita.length === 0 && (
                    <tr>
                      <td className="py-8 text-center text-slate-500" colSpan={7}>
                        Tidak ada data balita yang sesuai dengan pencarian atau filter.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Pagination */}
            <div className="pt-4 border-t border-gray-100 flex items-center justify-between text-xs text-slate-500">
              <span>
                Menampilkan {filteredBalita.length} dari {balitaList.length} data balita
              </span>
            </div>

          </div>

        </div>
      </main>

      {/* ========================================================================= */}
      {/* MODAL 2: REGISTRASI BALITA BARU                                          */}
      {/* ========================================================================= */}
      {isAddModalOpen && (
        <div className="fixed inset-0 z-50 bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full shadow-2xl border border-gray-100 overflow-hidden animate-in fade-in zoom-in-95 duration-200">
            
            <div className="bg-[#00A896] text-white px-6 py-4 flex items-center justify-between">
              <h3 className="font-bold text-base">Registrasi Data Balita Baru</h3>
              <button
                aria-label="Tutup formulir"
                onClick={() => setIsAddModalOpen(false)}
                type="button"
                className="text-teal-100 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleAddBalita} className="p-6 space-y-4 text-xs">
              {errorMessage && (
                <p className="rounded-lg border border-rose-200 bg-rose-50 p-3 text-rose-700" role="alert">
                  {errorMessage}
                </p>
              )}
              <div className="space-y-1">
                <label className="font-semibold text-slate-700" htmlFor="balita-nik">NIK Balita (16 Digit)</label>
                <input id="balita-nik" name="nik" type="text" inputMode="numeric" pattern="[0-9]{16}" maxLength={16} required placeholder="Masukkan 16 digit NIK balita" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]" />
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700" htmlFor="balita-nama">Nama Lengkap Balita</label>
                <input id="balita-nama" name="nama" type="text" required placeholder="Nama lengkap balita" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]" />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700" htmlFor="balita-gender">Jenis Kelamin</label>
                  <select id="balita-gender" name="gender" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]">
                    <option value="L">Laki-Laki</option>
                    <option value="P">Perempuan</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700" htmlFor="balita-tgl-lahir">Tanggal Lahir</label>
                  <input id="balita-tgl-lahir" name="tglLahir" type="date" required max={new Date().toISOString().slice(0, 10)} className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]" />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700" htmlFor="balita-nama-ibu">Nama Ibu Kandung</label>
                  <input id="balita-nama-ibu" name="namaIbu" type="text" required placeholder="Nama Ibu" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]" />
                </div>
                <div className="space-y-1">
                  <label className="font-semibold text-slate-700" htmlFor="balita-nik-ibu">NIK Ibu (16 Digit)</label>
                  <input id="balita-nik-ibu" name="nikIbu" type="text" inputMode="numeric" pattern="[0-9]{16}" maxLength={16} required placeholder="NIK ibu balita" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]" />
                </div>
              </div>

              <div className="space-y-1">
                <label className="font-semibold text-slate-700" htmlFor="balita-rt-rw">Wilayah (RT/RW)</label>
                <select id="balita-rt-rw" name="rtRw" className="w-full px-3 py-2 bg-gray-50 border border-gray-200 rounded-xl focus:outline-none focus:border-[#00A896]">
                  <option>RT 01 / RW 04</option>
                  <option>RT 02 / RW 04</option>
                  <option>RT 03 / RW 04</option>
                  </select>
              </div>

              <div className="pt-4 flex items-center justify-end gap-2 border-t border-gray-100">
                <button type="button" onClick={() => setIsAddModalOpen(false)} className="px-4 py-2 bg-gray-100 text-slate-700 rounded-xl font-semibold">Batal</button>
                <button type="submit" className="px-4 py-2 bg-[#00A896] text-white rounded-xl font-semibold shadow-sm">Simpan Data Balita</button>
              </div>
            </form>

          </div>
        </div>
      )}

    </div>
  );
}