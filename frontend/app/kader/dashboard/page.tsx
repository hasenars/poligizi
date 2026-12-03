"use client";

import { useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Baby,
  Bell,
  CalendarDays,
  CheckCircle2,
  Scale,
  UserCheck,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";
import type { BalitaPenimbanganDashboard, StatusGizi } from "@/types";

const daftarPenimbanganTerbaru: BalitaPenimbanganDashboard[] = [
  {
    id: "BLT-101",
    nik: "3307014501240001",
    nama: "Aisyah Putri Maharani",
    usia: "18 bln",
    gender: "P",
    tglTimbang: "28 Nov 2026",
    bb: "10.6 kg",
    tb: "81.0 cm",
    lila: "14.5 cm",
    status: "normal",
    rtRw: "RT 02 / RW 04",
  },
  {
    id: "BLT-102",
    nik: "3307014501240002",
    nama: "Raka Pratama Wijaya",
    usia: "22 bln",
    gender: "L",
    tglTimbang: "27 Nov 2026",
    bb: "9.2 kg",
    tb: "75.5 cm",
    lila: "12.5 cm",
    status: "stunting",
    rtRw: "RT 01 / RW 04",
  },
  {
    id: "BLT-103",
    nik: "3307014501240003",
    nama: "Nadia Khairunnisa",
    usia: "15 bln",
    gender: "P",
    tglTimbang: "26 Nov 2026",
    bb: "7.4 kg",
    tb: "72.0 cm",
    lila: "11.7 cm",
    status: "wasting",
    rtRw: "RT 03 / RW 04",
  },
];

function StatusBadge({ status }: { status: StatusGizi }) {
  const styles: Record<StatusGizi, string> = {
    normal: "bg-[#00A896]/10 text-[#008f80]",
    stunting: "bg-rose-50 text-rose-700",
    wasting: "bg-amber-50 text-amber-700",
    underweight: "bg-orange-50 text-orange-700",
    overweight: "bg-teal-50 text-teal-700",
  };

  return (
    <span
      className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold capitalize ${styles[status]}`}
    >
      {status}
    </span>
  );
}

export default function KaderDashboardPage() {
  const [filterStatus, setFilterStatus] = useState<"semua" | StatusGizi>(
    "semua"
  );

  const dataTampil =
    filterStatus === "semua"
      ? daftarPenimbanganTerbaru
      : daftarPenimbanganTerbaru.filter((item) => item.status === filterStatus);

  const totalTerdaftar = daftarPenimbanganTerbaru.length + 93;
  const sudahDitimbang = daftarPenimbanganTerbaru.length + 81;
  const perluAtensi = daftarPenimbanganTerbaru.filter(
    (item) => item.status !== "normal"
  ).length;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="w-full min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-12">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="font-semibold text-[#008f80]">
                PoliGizi Kader
              </span>
              <span>/</span>
              <span>Posyandu Mawar 04</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Dashboard</span>
            </div>

            <div className="flex items-center gap-3">
              <button
                aria-label="Notifikasi"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-100 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
                type="button"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-[#00A896]" />
              </button>
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Kader Posyandu</span>
              </span>
            </div>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Dashboard Operasional Posyandu
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Ringkasan balita terdaftar, capaian penimbangan bulan ini, dan
                jadwal kegiatan posyandu.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                href="/kader/jadwal"
              >
                <CalendarDays className="h-4 w-4 text-slate-500" />
                <span>Lihat Jadwal</span>
              </Link>
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                href="/kader/penimbangan"
              >
                <Scale className="h-4 w-4" />
                <span>Input Penimbangan</span>
              </Link>
            </div>
          </div>

          {/* Kartu Statistik */}
          <section
            aria-label="Ringkasan kegiatan posyandu"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Baby className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  Wilayah Binaan
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Balita Terdaftar
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {totalTerdaftar}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Data master RT 01 – RT 04
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  {Math.round((sudahDitimbang / totalTerdaftar) * 100)}%
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Sudah Ditimbang
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {sudahDitimbang}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Periode penimbangan bulan berjalan
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  Pantauan
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Perlu Perhatian Gizi
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {perluAtensi + 6}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Koordinasi lanjutan dengan Nakes
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Activity className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  Aktif
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Posyandu Berikutnya
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900 sm:text-xl">
                  12 Des 2026
                </span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Balai Posyandu Mawar 04 · 08.00 WIB
              </p>
            </div>
          </section>

          {/* Riwayat Penimbangan Terbaru */}
          <section className="min-w-0 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Penimbangan Terbaru
                </h2>
                <p className="text-xs text-slate-500">
                  Hasil pengukuran antropometri balita yang baru diinput
                </p>
              </div>

              <select
                aria-label="Filter status gizi penimbangan"
                className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                onChange={(e) =>
                  setFilterStatus(e.target.value as "semua" | StatusGizi)
                }
                value={filterStatus}
              >
                <option value="semua">Semua Status</option>
                <option value="normal">Normal</option>
                <option value="stunting">Stunting</option>
                <option value="wasting">Wasting</option>
                <option value="underweight">Underweight</option>
                <option value="overweight">Overweight</option>
              </select>
            </div>

            {/* Card di Layar Kecil */}
            <div className="space-y-3 lg:hidden">
              {dataTampil.map((item) => (
                <div
                  className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                  key={item.id}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <p className="text-sm font-bold text-slate-900">
                        {item.nama}
                      </p>
                      <p className="text-xs text-slate-500">
                        {item.usia} · {item.rtRw} · {item.tglTimbang}
                      </p>
                    </div>
                    <StatusBadge status={item.status} />
                  </div>
                  <p className="mt-2.5 text-xs font-semibold text-slate-700">
                    BB: {item.bb} · TB: {item.tb} · LiLA: {item.lila}
                  </p>
                </div>
              ))}
            </div>

            {/* Tabel di Desktop */}
            <div className="hidden w-full overflow-x-auto lg:block">
              <table className="w-full min-w-[680px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Nama Balita</th>
                    <th className="px-3 py-3">Usia & RT/RW</th>
                    <th className="px-3 py-3">BB / TB / LiLA</th>
                    <th className="px-3 py-3">Tanggal</th>
                    <th className="py-3 pl-3 text-right">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {dataTampil.map((item) => (
                    <tr className="hover:bg-slate-50/80" key={item.id}>
                      <td className="py-3.5 pr-3 font-bold text-slate-900">
                        {item.nama}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-600">
                        {item.usia} · {item.rtRw}
                      </td>
                      <td className="px-3 py-3.5 text-xs font-semibold text-slate-800">
                        {item.bb} · {item.tb} · {item.lila}
                      </td>
                      <td className="px-3 py-3.5 text-xs text-slate-500">
                        {item.tglTimbang}
                      </td>
                      <td className="py-3.5 pl-3 text-right">
                        <StatusBadge status={item.status} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}