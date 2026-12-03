"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Baby,
  CalendarDays,
  CheckCircle2,
  ClipboardPlus,
  Download,
  Search,
  TrendingUp,
  Users,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";

type StatusGiziLabel = "Normal" | "Risiko Stunting" | "Stunting";

interface BalitaTerpantau {
  id: string;
  nama: string;
  usiaBulan: number;
  namaOrangTua: string;
  bbKg: number;
  tbCm: number;
  status: StatusGiziLabel;
  tanggalPeriksa: string;
}

const ringkasanStatistik = [
  {
    label: "Total Balita Terpantau",
    nilai: "248",
    satuan: "Anak",
    badge: "+12 anak baru",
    badgeClass: "bg-[#00A896]/10 text-[#008f80]",
    icon: Users,
    catatan: "Target Posyandu 260 anak",
  },
  {
    label: "Status Gizi Normal",
    nilai: "214",
    satuan: "Anak",
    badge: "86.3%",
    badgeClass: "bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
    catatan: "Pertumbuhan sesuai kurva",
  },
  {
    label: "Risiko Stunting",
    nilai: "22",
    satuan: "Anak",
    badge: "Perlu Pemantauan",
    badgeClass: "bg-amber-50 text-amber-700",
    icon: TrendingUp,
    catatan: "Edukasi MPASI & PMT rutin",
  },
  {
    label: "Terindikasi Stunting",
    nilai: "12",
    satuan: "Anak",
    badge: "4.8% Prevalensi",
    badgeClass: "bg-rose-50 text-rose-700",
    icon: AlertTriangle,
    catatan: "Standar nasional < 14.0%",
  },
];

const dataBalitaAwal: BalitaTerpantau[] = [
  {
    id: "BLT-001",
    nama: "Aisyah Putri Maharani",
    usiaBulan: 18,
    namaOrangTua: "Ibu Ratna Sari",
    bbKg: 10.4,
    tbCm: 80.5,
    status: "Normal",
    tanggalPeriksa: "12 Okt 2026",
  },
  {
    id: "BLT-002",
    nama: "Raka Pratama Wijaya",
    usiaBulan: 24,
    namaOrangTua: "Ibu Dewi Lestari",
    bbKg: 10.8,
    tbCm: 81.2,
    status: "Risiko Stunting",
    tanggalPeriksa: "12 Okt 2026",
  },
  {
    id: "BLT-003",
    nama: "Nadia Khairunnisa",
    usiaBulan: 14,
    namaOrangTua: "Ibu Yuniarti",
    bbKg: 8.1,
    tbCm: 71.0,
    status: "Stunting",
    tanggalPeriksa: "11 Okt 2026",
  },
  {
    id: "BLT-004",
    nama: "Zayn Malik Alfarizi",
    usiaBulan: 30,
    namaOrangTua: "Ibu Mega Utami",
    bbKg: 13.2,
    tbCm: 91.4,
    status: "Normal",
    tanggalPeriksa: "10 Okt 2026",
  },
];

function StatusBadge({ status }: { status: StatusGiziLabel }) {
  if (status === "Normal") {
    return (
      <span className="inline-flex items-center rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
        Normal
      </span>
    );
  }
  if (status === "Risiko Stunting") {
    return (
      <span className="inline-flex items-center rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        Risiko Stunting
      </span>
    );
  }
  return (
    <span className="inline-flex items-center rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
      Stunting
    </span>
  );
}

export default function KaderDashboardPage() {
  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState<"Semua" | StatusGiziLabel>(
    "Semua"
  );

  const hasilFilter = dataBalitaAwal.filter((item) => {
    const cocokStatus = filterStatus === "Semua" || item.status === filterStatus;
    const kataKunci = pencarian.trim().toLowerCase();
    const cocokNama =
      !kataKunci ||
      item.nama.toLowerCase().includes(kataKunci) ||
      item.namaOrangTua.toLowerCase().includes(kataKunci);
    return cocokStatus && cocokNama;
  });

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-10">
        <div className="mx-auto max-w-6xl space-y-6">
          {/* Breadcrumb & Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="mb-1.5 flex flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
                <span className="text-[#008f80]">Posyandu Mawar 04</span>
                <span>/</span>
                <span>Monitoring Balita</span>
                <span>/</span>
                <span className="text-slate-600">Dashboard</span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Dashboard Pemantauan Gizi Balita
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Kelurahan Sukamaju · Periode Penimbangan Oktober 2026
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={() => window.print()}
                type="button"
              >
                <Download aria-hidden="true" className="h-4 w-4 text-slate-500" />
                <span>Unduh Rekap</span>
              </button>
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                href="/kader/penimbangan"
              >
                <ClipboardPlus aria-hidden="true" className="h-4 w-4" />
                <span>Input Penimbangan</span>
              </Link>
            </div>
          </div>

          {/* Kartu Statistik */}
          <section
            aria-label="Ringkasan statistik gizi balita"
            className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {ringkasanStatistik.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs transition hover:border-slate-200"
                  key={stat.label}
                >
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                      <Icon aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <span
                      className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${stat.badgeClass}`}
                    >
                      {stat.badge}
                    </span>
                  </div>

                  <p className="mt-4 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    {stat.label}
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                      {stat.nilai}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      {stat.satuan}
                    </span>
                  </div>
                  <p className="mt-2 truncate text-xs text-slate-500">
                    {stat.catatan}
                  </p>
                </div>
              );
            })}
          </section>

          {/* Daftar Pemeriksaan Terbaru */}
          <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Pemeriksaan Balita Terbaru
                </h2>
                <p className="text-xs text-slate-500 sm:text-sm">
                  Pantau hasil pengukuran antropometri dan status gizi balita
                </p>
              </div>
              <Link
                className="inline-flex items-center gap-1 text-sm font-semibold text-[#008f80] hover:underline"
                href="/kader/data-balita"
              >
                <span>Lihat semua data</span>
                <ArrowUpRight aria-hidden="true" className="h-4 w-4" />
              </Link>
            </div>

            {/* Filter & Pencarian */}
            <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
              <div className="relative w-full lg:max-w-xs">
                <Search
                  aria-hidden="true"
                  className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400"
                />
                <input
                  aria-label="Cari nama balita atau orang tua"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setPencarian(e.target.value)}
                  placeholder="Cari nama balita / ibu..."
                  type="text"
                  value={pencarian}
                />
              </div>

              <div className="flex flex-wrap gap-1.5">
                {(
                  ["Semua", "Normal", "Risiko Stunting", "Stunting"] as const
                ).map((status) => {
                  const aktif = filterStatus === status;
                  return (
                    <button
                      className={`rounded-xl px-3 py-1.5 text-xs font-semibold transition ${
                        aktif
                          ? "bg-[#00A896] text-white"
                          : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                      }`}
                      key={status}
                      onClick={() => setFilterStatus(status)}
                      type="button"
                    >
                      {status}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Tampilan Card di Layar Kecil / HP */}
            <div className="mt-4 space-y-3 md:hidden">
              {hasilFilter.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-6 text-center text-sm text-slate-500">
                  Tidak ada data balita yang sesuai dengan filter.
                </div>
              ) : (
                hasilFilter.map((item) => (
                  <div
                    className="rounded-xl border border-slate-100 bg-slate-50/60 p-4"
                    key={item.id}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex min-w-0 items-center gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00A896]/10 text-[#008f80]">
                          <Baby aria-hidden="true" className="h-4 w-4" />
                        </span>
                        <div className="min-w-0">
                          <p className="truncate text-sm font-semibold text-slate-900">
                            {item.nama}
                          </p>
                          <p className="truncate text-xs text-slate-500">
                            {item.usiaBulan} bln · {item.namaOrangTua}
                          </p>
                        </div>
                      </div>
                      <StatusBadge status={item.status} />
                    </div>

                    <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-3 text-center">
                      <div>
                        <p className="text-[11px] text-slate-400">BB</p>
                        <p className="text-xs font-semibold text-slate-800">
                          {item.bbKg} kg
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">TB</p>
                        <p className="text-xs font-semibold text-slate-800">
                          {item.tbCm} cm
                        </p>
                      </div>
                      <div>
                        <p className="text-[11px] text-slate-400">Tanggal</p>
                        <p className="text-xs font-semibold text-slate-800">
                          {item.tanggalPeriksa}
                        </p>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Tampilan Tabel di Tablet & Desktop */}
            <div className="mt-4 hidden overflow-x-auto md:block">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-xs font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Nama Balita</th>
                    <th className="px-4 py-3">Usia</th>
                    <th className="px-4 py-3">Orang Tua</th>
                    <th className="px-4 py-3">BB / TB</th>
                    <th className="px-4 py-3">Status Gizi</th>
                    <th className="py-3 pl-4 text-right">Tanggal</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hasilFilter.length === 0 ? (
                    <tr>
                      <td
                        className="py-8 text-center text-sm text-slate-500"
                        colSpan={6}
                      >
                        Tidak ada data balita yang sesuai dengan filter.
                      </td>
                    </tr>
                  ) : (
                    hasilFilter.map((item) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={item.id}
                      >
                        <td className="py-3.5 pr-4 font-semibold text-slate-900">
                          <Link
                            className="hover:text-[#008f80]"
                            href={`/kader/data-balita/${item.id}`}
                          >
                            {item.nama}
                          </Link>
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {item.usiaBulan} bulan
                        </td>
                        <td className="px-4 py-3.5 text-slate-600">
                          {item.namaOrangTua}
                        </td>
                        <td className="px-4 py-3.5 text-slate-700">
                          {item.bbKg} kg / {item.tbCm} cm
                        </td>
                        <td className="px-4 py-3.5">
                          <StatusBadge status={item.status} />
                        </td>
                        <td className="py-3.5 pl-4 text-right text-slate-500">
                          {item.tanggalPeriksa}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>

          {/* Info Jadwal Posyandu Berikutnya */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#00A896]/20 bg-[#00A896]/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="flex items-start gap-3 sm:items-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896] text-white">
                <CalendarDays aria-hidden="true" className="h-5 w-5" />
              </span>
              <div>
                <p className="text-sm font-bold text-slate-900">
                  Jadwal Posyandu Berikutnya: Kamis, 12 November 2026
                </p>
                <p className="text-xs text-slate-600 sm:text-sm">
                  Balai RW 04 Kelurahan Sukamaju · Pukul 08.00 – 11.00 WIB
                </p>
              </div>
            </div>
            <Link
              className="inline-flex shrink-0 items-center justify-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#008f80] shadow-2xs transition hover:bg-slate-50 sm:text-sm"
              href="/kader/jadwal"
            >
              Kelola Jadwal
            </Link>
          </div>
        </div>
      </main>
    </div>
  );
}