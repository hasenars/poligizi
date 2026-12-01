'use client';

import React, { useState } from 'react';
import { 
  Scale, 
  Calendar, 
  CheckCircle2, 
  RotateCcw,
  Bell
} from 'lucide-react';
import { SidebarKader } from '@/components/SidebarKader';
import type { KaderBalita, KaderPenimbanganRecord } from '@/types';
import {
  initialBalitaList,
  readKaderBalita,
  readKaderPenimbangan,
  saveKaderPenimbangan,
} from '../data-balita/data';

const draftStorageKey = 'poligizi:kader:penimbangan-draft';

function getTodayDate() {
  const today = new Date();
  return `${today.getFullYear()}-${String(today.getMonth() + 1).padStart(2, '0')}-${String(today.getDate()).padStart(2, '0')}`;
}

function formatPeriod(date: string) {
  if (!date) return '';
  return new Intl.DateTimeFormat('id-ID', {
    month: 'long',
    year: 'numeric',
    timeZone: 'UTC',
  }).format(new Date(`${date}T00:00:00Z`));
}

export default function PenimbanganKaderPage() {
  const [balitaList, setBalitaList] = useState<KaderBalita[]>(initialBalitaList);
  const [selectedBalitaId, setSelectedBalitaId] = useState('1');
  const [tanggal, setTanggal] = useState(getTodayDate);
  const [bb, setBb] = useState('');
  const [tb, setTb] = useState('');
  const [lila, setLila] = useState('');
  const [lk, setLk] = useState('');
  const [posisi, setPosisi] = useState<'terlentang' | 'berdiri'>('terlentang');
  const [edema, setEdema] = useState<'tidak' | 'ada'>('tidak');
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [message, setMessage] = useState('');
  const [errorMessage, setErrorMessage] = useState('');
  const selectedBalita = balitaList.find((item) => item.id === selectedBalitaId);

  React.useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const savedBalita = readKaderBalita();
        setBalitaList(savedBalita);
        setSelectedBalitaId((current) =>
          savedBalita.some((item) => item.id === current)
            ? current
            : savedBalita[0]?.id ?? '',
        );

        const savedDraft = window.localStorage.getItem(draftStorageKey);
        if (savedDraft) {
          const draft: unknown = JSON.parse(savedDraft);
          if (typeof draft === 'object' && draft !== null) {
            const record = draft as Record<string, unknown>;
            if (
              typeof record.balitaId === 'string' &&
              typeof record.tanggal === 'string' &&
              typeof record.bb === 'string' &&
              typeof record.tb === 'string' &&
              typeof record.lila === 'string' &&
              typeof record.lk === 'string'
            ) {
              setSelectedBalitaId(record.balitaId);
              setTanggal(record.tanggal);
              setBb(record.bb);
              setTb(record.tb);
              setLila(record.lila);
              setLk(record.lk);
              setPosisi(record.posisi === 'berdiri' ? 'berdiri' : 'terlentang');
              setEdema(record.edema === 'ada' ? 'ada' : 'tidak');
              setMessage('Draft pengukuran sebelumnya berhasil dimuat.');
            }
          }
        }
      } catch (error) {
        setErrorMessage(
          error instanceof Error ? error.message : 'Data formulir gagal dimuat.',
        );
      }
    });

    return () => {
      active = false;
    };
  }, []);

  function resetForm() {
    setSelectedBalitaId(balitaList[0]?.id ?? '');
    setTanggal(getTodayDate());
    setBb('');
    setTb('');
    setLila('');
    setLk('');
    setPosisi('terlentang');
    setEdema('tidak');
    setIsSubmitted(false);
    setMessage('');
    setErrorMessage('');
    try {
      window.localStorage.removeItem(draftStorageKey);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Draft gagal dihapus.',
      );
    }
  }

  function saveDraft() {
    try {
      window.localStorage.setItem(
        draftStorageKey,
        JSON.stringify({
          balitaId: selectedBalitaId,
          tanggal,
          bb,
          tb,
          lila,
          lk,
          posisi,
          edema,
        }),
      );
      setMessage('Draft pengukuran berhasil disimpan di perangkat ini.');
      setErrorMessage('');
      setIsSubmitted(false);
    } catch (error) {
      setErrorMessage(
        error instanceof Error ? error.message : 'Draft gagal disimpan.',
      );
    }
  }

  function submitMeasurement(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selectedBalita) {
      setErrorMessage('Pilih balita yang akan ditimbang.');
      return;
    }

    const record: KaderPenimbanganRecord = {
      id: `${Date.now()}`,
      balitaId: selectedBalita.id,
      tanggal,
      bb,
      tb,
      lila,
      lk,
      posisi,
      edema,
    };

    try {
      const nextRecords = [...readKaderPenimbangan(), record];
      saveKaderPenimbangan(nextRecords);
      window.localStorage.removeItem(draftStorageKey);
      setIsSubmitted(true);
      setMessage('Data penimbangan berhasil disimpan di perangkat ini.');
      setErrorMessage('');
    } catch (error) {
      setErrorMessage(
        error instanceof Error
          ? error.message
          : 'Data penimbangan gagal disimpan.',
      );
    }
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
            <span className="font-semibold text-slate-800">Pencatatan Penimbangan</span>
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

        <div className="p-8 max-w-5xl mx-auto w-full space-y-6">
          
          {/* Page Title & Context */}
          <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-4">
            <div>
              <div className="flex items-center gap-2">
                <span className="text-[11px] font-bold text-[#00A896] bg-teal-50 px-2.5 py-0.5 rounded-full border border-teal-100">
                  Modul Antropometri Lapangan
                </span>
                <span className="text-xs text-slate-400">&bull; Standar Kemenkes RI & WHO</span>
              </div>
              <h1 className="text-2xl font-bold text-slate-900 tracking-tight mt-1">
                Formulir Entry Pengukuran & Deteksi Gizi
              </h1>
              <p className="text-xs text-slate-500 mt-0.5">
                Masukkan hasil pengukuran fisik bulanan balita untuk analisis Z-Score otomatis dan rujukan dini.
              </p>
            </div>
            
            <div className="flex items-center gap-2">
              <span className="text-xs text-slate-500 bg-white border border-gray-200 px-3 py-2 rounded-xl shadow-sm font-medium">
                Periode: {formatPeriod(tanggal)}
              </span>
            </div>
          </div>

          {errorMessage && (
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
              role="alert"
            >
              {errorMessage}
            </p>
          )}
          {message && !isSubmitted && (
            <p
              className="rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs text-emerald-700"
              role="status"
            >
              {message}
            </p>
          )}

          {/* Success Banner Notice if submitted */}
          {isSubmitted && (
            <div className="p-4 bg-emerald-50 border border-emerald-200 rounded-2xl flex items-center justify-between animate-in fade-in zoom-in-95 duration-200">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-xl bg-emerald-500 text-white flex items-center justify-center">
                  <CheckCircle2 className="w-5 h-5" />
                </div>
                <div>
                  <h4 className="text-xs font-bold text-emerald-900">Pengukuran berhasil disimpan</h4>
                  <p className="text-[11px] text-emerald-700">{message}</p>
                </div>
              </div>
              <button 
                onClick={resetForm}
                type="button"
                className="text-xs font-semibold text-emerald-800 hover:underline px-3 py-1 bg-white rounded-lg border border-emerald-200"
              >
                Input Baru
              </button>
            </div>
          )}

          {/* Main Form Container */}
          <div className="bg-white border border-gray-100 rounded-2xl shadow-sm overflow-hidden">
            
            {/* Form Header Steps */}
            <div className="bg-teal-50/60 px-6 py-3.5 border-b border-teal-100/50 flex items-center gap-6 text-xs">
              <div className="flex items-center gap-2 text-[#00A896] font-bold">
                <span className="w-5 h-5 rounded-full bg-[#00A896] text-white flex items-center justify-center text-[10px]">1</span>
                <span>Identifikasi Balita & Petugas</span>
              </div>
              <span className="text-teal-300">/</span>
              <div className="flex items-center gap-2 text-[#00A896] font-bold">
                <span className="w-5 h-5 rounded-full bg-[#00A896] text-white flex items-center justify-center text-[10px]">2</span>
                <span>Parameter Antropometri & Klinis</span>
              </div>
            </div>

            <form onSubmit={submitMeasurement} className="p-8 space-y-8">
              
              {/* SECTION 1: Identifikasi Balita */}
              <div className="space-y-4">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#00A896]"></span>
                  1. Pilih Balita & Tanggal Pemeriksaan
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="md:col-span-2 space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Pilih Balita (Nama / NIK)</label>
                    <select 
                      value={selectedBalitaId}
                      onChange={(e) => setSelectedBalitaId(e.target.value)}
                      required
                      className="w-full px-3.5 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A896] transition-colors"
                    >
                      <option value="">Pilih balita...</option>
                      {balitaList.map((item) => (
                        <option key={item.id} value={item.id}>
                          {item.nama} (NIK: {item.nik})
                        </option>
                      ))}
                    </select>
                  </div>

                  <div className="space-y-1.5">
                    <label className="text-xs font-semibold text-slate-700">Tanggal Pengukuran</label>
                    <div className="relative">
                      <Calendar className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                      <input 
                        type="date" 
                        value={tanggal}
                        onChange={(event) => setTanggal(event.target.value)}
                        max={getTodayDate()}
                        required
                        className="w-full pl-10 pr-4 py-2.5 bg-gray-50 border border-gray-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-[#00A896]" 
                      />
                    </div>
                  </div>
                </div>

                {/* Info Chip Balita Terpilih */}
                <div className="p-3 bg-teal-50/40 rounded-xl border border-teal-100 flex items-center justify-between text-xs">
                  <div className="flex items-center gap-3">
                    <div className={`w-8 h-8 rounded-full font-bold flex items-center justify-center text-[10px] ${selectedBalita?.gender === 'P' ? 'bg-pink-100 text-pink-700' : 'bg-sky-100 text-sky-700'}`}>
                      {selectedBalita?.gender ?? '-'}
                    </div>
                    <div>
                      <p className="font-bold text-slate-800">
                        {selectedBalita?.nama ?? 'Pilih balita'}
                        {selectedBalita && <> &bull; <span className="text-slate-500 font-normal">{selectedBalita.usia}</span></>}
                      </p>
                      <p className="text-[11px] text-slate-500">
                        Ibu: {selectedBalita?.namaIbu ?? '-'} &bull; Wilayah: {selectedBalita?.rtRw ?? '-'}
                      </p>
                    </div>
                  </div>
                  <span className="text-[11px] text-[#00A896] font-semibold bg-white px-2.5 py-1 rounded-lg border border-teal-200 shadow-sm">
                    NIK Terverifikasi Dukcapil
                  </span>
                </div>
              </div>

              {/* SECTION 2: Parameter Antropometri */}
              <div className="space-y-4 pt-6 border-t border-gray-100">
                <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#00A896]"></span>
                  2. Parameter Pengukuran Antropometri Fisik
                </h3>

                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                  
                  {/* Berat Badan */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Berat Badan (BB)</label>
                      <span className="text-[10px] bg-teal-100 text-[#00A896] px-2 py-0.5 rounded-md font-bold">BB/U</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        step="0.01" 
                        min="0.1"
                        required
                        value={bb}
                        onChange={(e) => setBb(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-lg font-extrabold text-slate-900 focus:outline-none focus:border-[#00A896]" 
                      />
                      <span className="text-xs font-bold text-slate-500">kg</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Timbangan digital 2 desimal</p>
                  </div>

                  {/* Panjang / Tinggi Badan */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Tinggi / PB</label>
                      <span className="text-[10px] bg-sky-100 text-sky-700 px-2 py-0.5 rounded-md font-bold">PB/U</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        step="0.1" 
                        min="1"
                        required
                        value={tb}
                        onChange={(e) => setTb(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-lg font-extrabold text-slate-900 focus:outline-none focus:border-[#00A896]" 
                      />
                      <span className="text-xs font-bold text-slate-500">cm</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Stadiometer standar WHO</p>
                  </div>

                  {/* Lingkar Lengan Atas */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Lingkar Lengan (LiLA)</label>
                      <span className="text-[10px] bg-amber-100 text-amber-700 px-2 py-0.5 rounded-md font-bold">Wasting</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        step="0.1" 
                        min="1"
                        required
                        value={lila}
                        onChange={(e) => setLila(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-lg font-extrabold text-slate-900 focus:outline-none focus:border-[#00A896]" 
                      />
                      <span className="text-xs font-bold text-slate-500">cm</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Pita LiLA 3 warna Kemenkes</p>
                  </div>

                  {/* Lingkar Kepala */}
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <div className="flex items-center justify-between">
                      <label className="text-xs font-bold text-slate-800">Lingkar Kepala</label>
                      <span className="text-[10px] bg-purple-100 text-purple-700 px-2 py-0.5 rounded-md font-bold">LK</span>
                    </div>
                    <div className="flex items-center gap-2">
                      <input 
                        type="number" 
                        step="0.1" 
                        min="1"
                        required
                        value={lk}
                        onChange={(e) => setLk(e.target.value)}
                        className="w-full px-3 py-2 bg-white border border-gray-200 rounded-xl text-lg font-extrabold text-slate-900 focus:outline-none focus:border-[#00A896]" 
                      />
                      <span className="text-xs font-bold text-slate-500">cm</span>
                    </div>
                    <p className="text-[10px] text-slate-400">Pita non-elastis kepala</p>
                  </div>

                </div>

                {/* Sub Options: Posisi & Edema */}
                <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-2">
                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <label className="text-xs font-bold text-slate-800">Posisi Pengukuran Tinggi/Panjang Badan</label>
                    <div className="flex items-center gap-6 text-xs font-medium pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="posisi_ukur" checked={posisi === 'terlentang'} onChange={() => setPosisi('terlentang')} className="text-[#00A896] focus:ring-[#00A896]" />
                        <span>Terlentang (Recumbent &lt; 2 Thn)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="posisi_ukur" checked={posisi === 'berdiri'} onChange={() => setPosisi('berdiri')} className="text-[#00A896] focus:ring-[#00A896]" />
                        <span>Berdiri (Standing &ge; 2 Thn)</span>
                      </label>
                    </div>
                  </div>

                  <div className="p-4 bg-gray-50 rounded-2xl border border-gray-100 space-y-2">
                    <label className="text-xs font-bold text-slate-800">Status Edema Bilateral (Pitting Oedema)</label>
                    <div className="flex items-center gap-6 text-xs font-medium pt-1">
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="edema_status" checked={edema === 'tidak'} onChange={() => setEdema('tidak')} className="text-[#00A896] focus:ring-[#00A896]" />
                        <span className="text-emerald-700 font-semibold">Tidak Ada Edema (Normal)</span>
                      </label>
                      <label className="flex items-center gap-2 cursor-pointer">
                        <input type="radio" name="edema_status" checked={edema === 'ada'} onChange={() => setEdema('ada')} className="text-rose-600 focus:ring-rose-500" />
                        <span className="text-rose-600 font-semibold">Ada Pitting (+/++/+++)</span>
                      </label>
                    </div>
                  </div>
                </div>
              </div>

              {/* Live form values are shown without claiming an unsupported clinical assessment. */}
              <div className="p-5 bg-teal-50 rounded-2xl border border-teal-100 space-y-3 shadow-sm">
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2 text-slate-800 font-bold text-xs">
                    <Scale className="w-4 h-4 text-[#00A896]" />
                    <span>Ringkasan Pengukuran</span>
                  </div>
                  <span className="text-[10px] bg-white text-slate-600 px-2.5 py-1 rounded-full font-semibold border border-gray-200 shadow-sm">
                    {selectedBalita?.nama ?? 'Belum memilih balita'}
                  </span>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs pt-1">
                  <div className="p-2.5 bg-white/80 rounded-xl border border-teal-100">
                    <span className="text-slate-400 font-medium text-[11px]">Berat Badan:</span>
                    <p className="font-extrabold text-slate-800 text-sm mt-0.5">{bb || '-'} kg</p>
                  </div>
                  <div className="p-2.5 bg-white/80 rounded-xl border border-teal-100">
                    <span className="text-slate-400 font-medium text-[11px]">Tinggi / Panjang:</span>
                    <p className="font-extrabold text-slate-800 text-sm mt-0.5">{tb || '-'} cm</p>
                  </div>
                  <div className="p-2.5 bg-white/80 rounded-xl border border-teal-100">
                    <span className="text-slate-400 font-medium text-[11px]">LiLA / Lingkar Kepala:</span>
                    <p className="font-extrabold text-slate-800 text-sm mt-0.5">{lila || '-'} / {lk || '-'} cm</p>
                  </div>
                </div>

                <p className="text-xs text-slate-700 pt-1">
                  Hasil Z-Score dan rekomendasi klinis belum tersedia pada formulir demo ini.
                </p>
              </div>

              {/* Form Action Footer Buttons */}
              <div className="pt-6 border-t border-gray-100 flex flex-col sm:flex-row items-center justify-between gap-4">
                <button 
                  type="button" 
                  onClick={resetForm}
                  className="w-full sm:w-auto px-5 py-3 bg-gray-100 hover:bg-gray-200 text-slate-700 text-xs font-semibold rounded-xl transition-colors flex items-center justify-center gap-2"
                >
                  <RotateCcw className="w-4 h-4" />
                  Reset Formulir
                </button>

                <div className="flex items-center gap-3 w-full sm:w-auto">
                  <button 
                    type="button" 
                    onClick={saveDraft}
                    className="flex-1 sm:flex-none px-5 py-3 bg-sky-50 hover:bg-sky-100 text-sky-700 text-xs font-semibold rounded-xl transition-colors"
                  >
                    Simpan Draft Sementara
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 sm:flex-none px-6 py-3 bg-[#00A896] hover:bg-[#008f80] text-white text-xs font-semibold rounded-xl transition-all shadow-md shadow-[#00A896]/20 flex items-center justify-center gap-2"
                  >
                    <CheckCircle2 className="w-4 h-4" />
                    Simpan Pengukuran
                  </button>
                </div>
              </div>

            </form>

          </div>

        </div>
      </main>
    </div>
  );
}