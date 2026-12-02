"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Calculator,
  Search,
  ShieldCheck,
  Trash2,
} from "lucide-react";
import type { Balita, CatatanPenimbangan, StatusGizi } from "@/types";

interface BalitaDenganZScore extends Balita {
  catatanTerbaru: CatatanPenimbangan;
}

const dataAwal: BalitaDenganZScore[] = [
  {
    id: "BLT-101",
    nik: "3307014501240001",
    nama: "Aisyah Putri Maharani",
    jenisKelamin: "P",
    tglLahir: "2024-05-10",
    namaOrangTua: "Ratna Sari",
    posyandu: "Posyandu Mawar 04",
    bbTerakhir: 10.6,
    tbTerakhir: 81.0,
    statusGiziTerakhir: "normal",
    catatanTerbaru: {
      id: "PNB-201",
      balitaId: "BLT-101",
      tglTimbang: "2026-11-28",
      umurBulan: 18,
      bb: 10.6,
      tb: 81.0,
      lk: 46.8,
      lila: 14.5,
      zscoreTbu: 0.2,
      zscoreBbu: 0.35,
      zscoreBbtb: 0.25,
      statusGizi: "normal",
      catatanKader: "Tumbuh kembang baik sesuai grafik.",
    },
  },
  {
    id: "BLT-102",
    nik: "3307014501240002",
    nama: "Raka Pratama Wijaya",
    jenisKelamin: "L",
    tglLahir: "2024-01-18",
    namaOrangTua: "Dewi Lestari",
    posyandu: "Posyandu Mawar 04",
    bbTerakhir: 9.2,
    tbTerakhir: 75.5,
    statusGiziTerakhir: "stunting",
    catatanTerbaru: {
      id: "PNB-202",
      balitaId: "BLT-102",
      tglTimbang: "2026-11-27",
      umurBulan: 22,
      bb: 9.2,
      tb: 75.5,
      lk: 46.9,
      lila: 12.5,
      zscoreTbu: -2.4,
      zscoreBbu: -1.9,
      zscoreBbtb: -1.1,
      statusGizi: "stunting",
      catatanKader: "Perlu PMT protein hewani & tindak lanjut.",
    },
  },
  {
    id: "BLT-103",
    nik: "3307014501240003",
    nama: "Nadia Khairunnisa",
    jenisKelamin: "P",
    tglLahir: "2024-08-02",
    namaOrangTua: "Yuniarti",
    posyandu: "Posyandu Melati 02",
    bbTerakhir: 7.4,
    tbTerakhir: 72.0,
    statusGiziTerakhir: "wasting",
    catatanTerbaru: {
      id: "PNB-203",
      balitaId: "BLT-103",
      tglTimbang: "2026-11-26",
      umurBulan: 15,
      bb: 7.4,
      tb: 72.0,
      lk: 45.0,
      lila: 11.7,
      zscoreTbu: -1.3,
      zscoreBbu: -2.15,
      zscoreBbtb: -2.3,
      statusGizi: "wasting",
      catatanKader: "Rujukan pemantauan gizi akut ke Puskesmas.",
    },
  },
  {
    id: "BLT-104",
    nik: "3307014501240004",
    nama: "Zayn Malik Alfarizi",
    jenisKelamin: "L",
    tglLahir: "2023-11-12",
    namaOrangTua: "Mega Utami",
    posyandu: "Posyandu Anggrek 01",
    bbTerakhir: 10.2,
    tbTerakhir: 85.0,
    statusGiziTerakhir: "underweight",
    catatanTerbaru: {
      id: "PNB-204",
      balitaId: "BLT-104",
      tglTimbang: "2026-11-25",
      umurBulan: 24,
      bb: 10.2,
      tb: 85.0,
      lk: 48.0,
      lila: 13.4,
      zscoreTbu: -0.8,
      zscoreBbu: -2.1,
      zscoreBbtb: -1.5,
      statusGizi: "underweight",
      catatanKader: "Edukasi frekuensi makan utama & selingan.",
    },
  },
];

function klasifikasiDariZScore(
  tbu: number,
  bbu: number,
  bbtb: number
): StatusGizi {
  if (tbu < -2) return "stunting";
  if (bbtb < -2) return "wasting";
  if (bbu < -2) return "underweight";
  if (bbtb > 2) return "overweight";
  return "normal";
}

function StatusGiziBadge({ status }: { status?: StatusGizi }) {
  const s = status ?? "normal";
  const map: Record<StatusGizi, string> = {
    normal: "bg-emerald-50 text-emerald-700",
    stunting: "bg-rose-50 text-rose-700",
    wasting: "bg-amber-50 text-amber-700",
    underweight: "bg-orange-50 text-orange-700",
    overweight: "bg-purple-50 text-purple-700",
  };
  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${map[s]}`}
    >
      {s}
    </span>
  );
}

export default function AdminDataBalitaPage() {
  const [items, setItems] = useState<BalitaDenganZScore[]>(dataAwal);
  const [pencarian, setPencarian] = useState("");
  const [filterPosyandu, setFilterPosyandu] = useState("Semua");
  const [filterStatus, setFilterStatus] = useState<"semua" | StatusGizi>(
    "semua"
  );

  // Kalkulator Z-Score cepat untuk pengujian admin
  const [umurBln, setUmurBln] = useState("24");
  const [bbInput, setBbInput] = useState("9.5");
  const [tbInput, setTbInput] = useState("77.5");

  const hasilKalkulasi = useMemo(() => {
    const usia = Math.max(1, parseFloat(umurBln) || 1);
    const bb = parseFloat(bbInput) || 0;
    const tb = parseFloat(tbInput) || 0;
    const medianTb = 75 + usia * 0.45;
    const medianBb = 8.5 + usia * 0.16;

    const zscoreTbu = Number(((tb - medianTb) / 3.4).toFixed(2));
    const zscoreBbu = Number(((bb - medianBb) / 1.35).toFixed(2));
    const zscoreBbtb = Number(
      (((bb / Math.max(45, tb)) - 0.125) / 0.014).toFixed(2)
    );
    const status = klasifikasiDariZScore(zscoreTbu, zscoreBbu, zscoreBbtb);

    return { zscoreTbu, zscoreBbu, zscoreBbtb, status };
  }, [umurBln, bbInput, tbInput]);

  const filtered = useMemo(() => {
    const q = pencarian.trim().toLowerCase();
    return items.filter((item) => {
      const okPos =
        filterPosyandu === "Semua" || item.posyandu === filterPosyandu;
      const okSt =
        filterStatus === "semua" || item.statusGiziTerakhir === filterStatus;
      const okQ =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        item.nik.includes(q) ||
        item.namaOrangTua.toLowerCase().includes(q) ||
        item.posyandu.toLowerCase().includes(q);
      return okPos && okSt && okQ;
    });
  }, [items, pencarian, filterPosyandu, filterStatus]);

  return (
    <div className="space-y-6">
      {/* Top Bar */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
        <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
          <Link
            className="font-semibold text-[#008f80] hover:underline"
            href="/admin/dashboard"
          >
            PoliGizi Admin
          </Link>
          <span>/</span>
          <span>Pusat Data</span>
          <span>/</span>
          <span className="font-semibold text-slate-700">Data Balita</span>
        </div>

        <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Lintas Posyandu</span>
        </span>
      </div>

      {/* Header */}
      <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
        <div className="min-w-0">
          <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
            Data Balita Terpadu & Evaluasi Z-Score
          </h1>
          <p className="mt-1 text-xs text-slate-500 sm:text-sm">
            Pusat data balita seluruh posyandu beserta ringkasan{" "}
            <code className="rounded bg-slate-100 px-1.5 py-0.5 text-xs font-semibold text-slate-700">
              CatatanPenimbangan
            </code>{" "}
            dan simulasi hitung Z-Score.
          </p>
        </div>

        <Link
          className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
          href="/admin/laporan"
        >
          <span>Rekap Laporan</span>
        </Link>
      </div>

      {/* Kalkulator Z-Score Cepat */}
      <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
        <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
              <Calculator className="h-4 w-4" />
            </span>
            <div>
              <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                Kalkulator Z-Score & Klasifikasi Cepat
              </h2>
              <p className="text-xs text-slate-500">
                Estimasi cepat TB/U, BB/U, dan BB/TB untuk verifikasi data
              </p>
            </div>
          </div>
          <StatusGiziBadge status={hasilKalkulasi.status} />
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 md:grid-cols-12">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 md:col-span-7">
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Umur (Bulan)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                min="0"
                onChange={(e) => setUmurBln(e.target.value)}
                type="number"
                value={umurBln}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Berat Badan (kg)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                min="0"
                onChange={(e) => setBbInput(e.target.value)}
                step="0.1"
                type="number"
                value={bbInput}
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Tinggi / PB (cm)
              </label>
              <input
                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                min="0"
                onChange={(e) => setTbInput(e.target.value)}
                step="0.1"
                type="number"
                value={tbInput}
              />
            </div>
          </div>

          <div className="grid grid-cols-3 gap-2.5 rounded-xl border border-slate-100 bg-slate-50/80 p-3.5 text-center md:col-span-5">
            <div>
              <p className="text-[11px] font-semibold text-slate-400">
                Z-Score TB/U
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {hasilKalkulasi.zscoreTbu}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400">
                Z-Score BB/U
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {hasilKalkulasi.zscoreBbu}
              </p>
            </div>
            <div>
              <p className="text-[11px] font-semibold text-slate-400">
                Z-Score BB/TB
              </p>
              <p className="mt-1 text-sm font-bold text-slate-900">
                {hasilKalkulasi.zscoreBbtb}
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Tabel Data Balita Terpadu */}
      <section className="min-w-0 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
        <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
          <div className="relative md:col-span-6">
            <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              aria-label="Cari balita"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none"
              onChange={(e) => setPencarian(e.target.value)}
              placeholder="Cari nama balita, NIK, orang tua, atau posyandu..."
              type="text"
              value={pencarian}
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter posyandu"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none"
              onChange={(e) => setFilterPosyandu(e.target.value)}
              value={filterPosyandu}
            >
              <option value="Semua">Semua Posyandu</option>
              <option value="Posyandu Mawar 04">Posyandu Mawar 04</option>
              <option value="Posyandu Melati 02">Posyandu Melati 02</option>
              <option value="Posyandu Anggrek 01">Posyandu Anggrek 01</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Filter status gizi"
              className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none"
              onChange={(e) =>
                setFilterStatus(e.target.value as "semua" | StatusGizi)
              }
              value={filterStatus}
            >
              <option value="semua">Semua Status Gizi</option>
              <option value="normal">Normal</option>
              <option value="stunting">Stunting</option>
              <option value="wasting">Wasting</option>
              <option value="underweight">Underweight</option>
              <option value="overweight">Overweight</option>
            </select>
          </div>
        </div>

        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-[780px] text-left text-sm">
            <thead>
              <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                <th className="py-3 pr-3">Balita & NIK</th>
                <th className="px-3 py-3">Posyandu / Ortu</th>
                <th className="px-3 py-3">Pengukuran Terakhir</th>
                <th className="px-3 py-3">Z-Score (TB/U · BB/U · BB/TB)</th>
                <th className="px-3 py-3">Status Gizi</th>
                <th className="py-3 pl-3 text-right">Aksi</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {filtered.length === 0 ? (
                <tr>
                  <td
                    className="py-8 text-center text-sm text-slate-500"
                    colSpan={6}
                  >
                    Tidak ada data balita yang sesuai dengan filter.
                  </td>
                </tr>
              ) : (
                filtered.map((item) => (
                  <tr
                    className="transition hover:bg-slate-50/80"
                    key={item.id}
                  >
                    <td className="py-3.5 pr-3">
                      <p className="font-bold text-slate-900">{item.nama}</p>
                      <p className="text-xs text-slate-400">
                        {item.jenisKelamin} · NIK {item.nik}
                      </p>
                    </td>
                    <td className="px-3 py-3.5 text-xs text-slate-600">
                      <p className="font-semibold text-slate-800">
                        {item.posyandu}
                      </p>
                      <p>Ortu: {item.namaOrangTua}</p>
                    </td>
                    <td className="px-3 py-3.5 text-xs font-semibold text-slate-800 whitespace-nowrap">
                      {item.bbTerakhir ?? "-"} kg · {item.tbTerakhir ?? "-"} cm
                      <span className="block text-[11px] font-normal text-slate-400">
                        {item.catatanTerbaru.tglTimbang} (
                        {item.catatanTerbaru.umurBulan} bln)
                      </span>
                    </td>
                    <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                      {item.catatanTerbaru.zscoreTbu ?? "-"} ·{" "}
                      {item.catatanTerbaru.zscoreBbu ?? "-"} ·{" "}
                      {item.catatanTerbaru.zscoreBbtb ?? "-"}
                    </td>
                    <td className="px-3 py-3.5 whitespace-nowrap">
                      <StatusGiziBadge status={item.statusGiziTerakhir} />
                    </td>
                    <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                      <button
                        aria-label={`Hapus ${item.nama}`}
                        className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                        onClick={() =>
                          setItems((prev) =>
                            prev.filter((row) => row.id !== item.id)
                          )
                        }
                        type="button"
                      >
                        <Trash2 className="h-4 w-4" />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </section>
    </div>
  );
}