"use client";

import { useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowUpRight,
  Baby,
  Bell,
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
  rtRw: string;
  bbKg: number;
  tbCm: number;
  lilaCm: number;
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
    catatanKiri: "Target Posyandu 260 anak",
    catatanKanan: "94.2%",
    catatanKananClass: "text-slate-600",
  },
  {
    label: "Status Gizi Normal",
    nilai: "214",
    satuan: "Anak",
    badge: "86.3% Optimal",
    badgeClass: "bg-emerald-50 text-emerald-700",
    icon: CheckCircle2,
    catatanKiri: "Pita Hijau Buku KIA",
    catatanKanan: "+18 Bln Ini",
    catatanKananClass: "text-[#008f80]",
  },
  {
    label: "Risiko Stunting",
    nilai: "22",
    satuan: "Anak",
    badge: "Perlu Pemantauan",
    badgeClass: "bg-amber-50 text-amber-700",
    icon: TrendingUp,
    catatanKiri: "Edukasi MPASI & PMT rutin",
    catatanKanan: "8.9%",
    catatanKananClass: "text-amber-700",
  },
  {
    label: "Terindikasi Stunting",
    nilai: "12",
    satuan: "Anak",
    badge: "4.8% Prevalensi",
    badgeClass: "bg-rose-50 text-rose-700",
    icon: AlertTriangle,
    catatanKiri: "Standar Nasional < Kemenkes",
    catatanKanan: "14.0%",
    catatanKananClass: "text-rose-600",
  },
];

const dataBalitaAwal: BalitaTerpantau[] = [
  {
    id: "BLT-001",
    nama: "Aisyah Putri Maharani",
    usiaBulan: 18,
    namaOrangTua: "Ibu Ratna Sari",
    rtRw: "RT 02 / RW 04",
    bbKg: 10.8,
    tbCm: 81.2,
    lilaCm: 14.5,
    status: "Normal",
    tanggalPeriksa: "12 Okt 2026",
  },
  {
    id: "BLT-002",
    nama: "Raka Pratama Wijaya",
    usiaBulan: 24,
    namaOrangTua: "Ibu Dewi Lestari",
    rtRw: "RT 01 / RW 04",
    bbKg: 10.4,
    tbCm: 80.5,
    lilaCm: 13.8,
    status: "Risiko Stunting",
    tanggalPeriksa: "12 Okt 2026",
  },
  {
    id: "BLT-003",
    nama: "Nadia Khairunnisa",
    usiaBulan: 14,
    namaOrangTua: "Ibu Yuniarti",
    rtRw: "RT 04 / RW 04",
    bbKg: 7.2,
    tbCm: 69.5,
    lilaCm: 11.4,
    status: "Stunting",
    tanggalPeriksa: "11 Okt 2026",
  },
  {
    id: "BLT-004",
    nama: "Zayn Malik Alfarizi",
    usiaBulan: 30,
    namaOrangTua: "Ibu Mega Utami",
    rtRw: "RT 03 / RW 04",
    bbKg: 13.2,
    tbCm: 91.4,
    lilaCm: 15.2,
    status: "Normal",
    tanggalPeriksa: "10 Okt 2026",
  },
];

function StatusBadge({ status }: { status: StatusGiziLabel }) {
  if (status === "Normal") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
        Normal Gizi Baik
      </span>
    );
  }
  if (status === "Risiko Stunting") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Risiko Stunting
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
      <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
      Indikasi Stunting
    </span>
  );
}

export default function KaderDashboardPage() {
  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState<"Semua" | StatusGiziLabel>(
    "Semua"
  );
  const [filterWilayah, setFilterWilayah] = useState<string>("Semua");

  const daftarWilayah = ["Semua", "RT 01 / RW 04", "RT 02 / RW 04", "RT 03 / RW 04", "RT 04 / RW 04"];

  const hasilFilter = dataBalitaAwal.filter((item) => {
    const cocokStatus = filterStatus === "Semua" || item.status === filterStatus;
    const cocokWilayah =
      filterWilayah === "Semua" || item.rtRw === filterWilayah;
    const kataKunci = pencarian.trim().toLowerCase();
    const cocokNama =
      !kataKunci ||
      item.nama.toLowerCase().includes(kataKunci) ||
      item.namaOrangTua.toLowerCase().includes(kataKunci);
    return cocokStatus && cocokWilayah && cocokNama;
  });

  const persenNormal = Math.round((214 / 248) * 1000) / 10;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-[19rem] lg:pr-8 lg:pt-7 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          {/* Top Bar Breadcrumb & Info Kader */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="font-semibold text-[#008f80]">
                Posyandu Mawar 04
              </span>
              <span>/</span>
              <span>Monitoring Balita</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Dashboard Utama
              </span>
            </div>

            <div className="flex items-center gap-3">
              <button
                aria-label="Notifikasi"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-100 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
                type="button"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500" />
              </button>

              <div className="flex items-center gap-2.5">
                <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00A896]/15 text-xs font-bold text-[#008f80]">
                  SR
                </span>
                <div className="hidden min-w-0 sm:block">
                  <p className="truncate text-xs font-bold text-slate-800">
                    Ibu Siti Rahayu
                  </p>
                  <p className="truncate text-[11px] text-slate-400">
                    Kader Posyandu Mawar 04
                  </p>
                </div>
              </div>
            </div>
          </div>

          {/* Header Halaman & Tombol Aksi */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Dashboard Pemantauan Gizi Balita
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Posyandu Mawar 04, Kelurahan Sukamaju · Periode Penimbangan
                Oktober 2026
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={() => window.print()}
                type="button"
              >
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Unduh Rekap Bulanan</span>
              </button>
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                href="/kader/penimbangan"
              >
                <ClipboardPlus className="h-4 w-4 shrink-0" />
                <span>Input Penimbangan Baru</span>
              </Link>
            </div>
          </div>

          {/* Kartu Ringkasan Statistik */}
          <section
            aria-label="Ringkasan statistik gizi balita"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            {ringkasanStatistik.map((stat) => {
              const Icon = stat.icon;
              return (
                <div
                  className="flex min-w-0 flex-col justify-between rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs transition hover:border-slate-200"
                  key={stat.label}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span
                        className={`inline-flex shrink-0 items-center rounded-full px-2.5 py-1 text-xs font-semibold ${stat.badgeClass}`}
                      >
                        {stat.badge}
                      </span>
                    </div>

                    <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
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
                  </div>

                  <div className="mt-4 flex items-center justify-between gap-2 border-t border-slate-100 pt-3 text-xs">
                    <span className="truncate text-slate-500">
                      {stat.catatanKiri}
                    </span>
                    <span className={`shrink-0 font-semibold ${stat.catatanKananClass}`}>
                      {stat.catatanKanan}
                    </span>
                  </div>
                </div>
              );
            })}
          </section>

          {/* Grid Utama: Pemeriksaan Terkini + Distribusi Status Gizi */}
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Kolom Kiri: Daftar Pemeriksaan Terkini */}
            <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 xl:col-span-8">
              <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                      Pemeriksaan Terkini
                    </h2>
                    <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold text-slate-600">
                      248 Data Tercatat
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs text-slate-500 sm:text-sm">
                    Hasil pengukuran antropometri balita Posyandu Mawar 04
                  </p>
                </div>

                <Link
                  className="inline-flex shrink-0 items-center gap-1 text-sm font-semibold text-[#008f80] hover:underline"
                  href="/kader/data-balita"
                >
                  <span>Lihat semua</span>
                  <ArrowUpRight className="h-4 w-4" />
                </Link>
              </div>

              {/* Filter & Pencarian */}
              <div className="mt-4 flex flex-col gap-3">
                <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-3">
                  <div className="relative sm:col-span-1">
                    <Search className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-slate-400" />
                    <input
                      aria-label="Cari nama balita atau orang tua"
                      className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2 pr-3 pl-9 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                      onChange={(e) => setPencarian(e.target.value)}
                      placeholder="Cari nama balita / ibu..."
                      type="text"
                      value={pencarian}
                    />
                  </div>

                  <select
                    aria-label="Filter status gizi"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                    onChange={(e) =>
                      setFilterStatus(
                        e.target.value as "Semua" | StatusGiziLabel
                      )
                    }
                    value={filterStatus}
                  >
                    <option value="Semua">Semua Status Gizi</option>
                    <option value="Normal">Normal Gizi Baik</option>
                    <option value="Risiko Stunting">Risiko Stunting</option>
                    <option value="Stunting">Indikasi Stunting</option>
                  </select>

                  <select
                    aria-label="Filter wilayah RT/RW"
                    className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-xs font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                    onChange={(e) => setFilterWilayah(e.target.value)}
                    value={filterWilayah}
                  >
                    {daftarWilayah.map((wilayah) => (
                      <option key={wilayah} value={wilayah}>
                        {wilayah === "Semua" ? "Semua RT/RW" : wilayah}
                      </option>
                    ))}
                  </select>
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
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                      key={item.id}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="flex min-w-0 items-center gap-2.5">
                          <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#00A896]/10 text-[#008f80]">
                            <Baby className="h-4 w-4" />
                          </span>
                          <div className="min-w-0">
                            <Link
                              className="block truncate text-sm font-bold text-slate-900 hover:text-[#008f80]"
                              href={`/kader/data-balita/${item.id}`}
                            >
                              {item.nama}
                            </Link>
                            <p className="truncate text-xs text-slate-500">
                              {item.usiaBulan} bln · {item.namaOrangTua} ·{" "}
                              {item.rtRw}
                            </p>
                          </div>
                        </div>
                        <StatusBadge status={item.status} />
                      </div>

                      <div className="mt-3 grid grid-cols-3 gap-2 border-t border-slate-200/70 pt-3 text-center">
                        <div>
                          <p className="text-[11px] text-slate-400">BB / TB</p>
                          <p className="text-xs font-semibold text-slate-800">
                            {item.bbKg} kg · {item.tbCm} cm
                          </p>
                        </div>
                        <div>
                          <p className="text-[11px] text-slate-400">LiLA</p>
                          <p className="text-xs font-semibold text-slate-800">
                            {item.lilaCm} cm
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
              <div className="mt-4 hidden w-full overflow-x-auto md:block">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pr-3">Balita / Orang Tua</th>
                      <th className="px-3 py-3">Tgl Timbang</th>
                      <th className="px-3 py-3">Hasil Ukur (BB / TB / LiLA)</th>
                      <th className="py-3 pl-3 text-right">Status Gizi</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {hasilFilter.length === 0 ? (
                      <tr>
                        <td
                          className="py-8 text-center text-sm text-slate-500"
                          colSpan={4}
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
                          <td className="py-3.5 pr-3">
                            <Link
                              className="block font-semibold text-slate-900 hover:text-[#008f80]"
                              href={`/kader/data-balita/${item.id}`}
                            >
                              {item.nama}
                            </Link>
                            <span className="block text-xs text-slate-500">
                              {item.usiaBulan} bln · {item.namaOrangTua} (
                              {item.rtRw})
                            </span>
                          </td>
                          <td className="px-3 py-3.5 text-xs font-medium text-slate-600 whitespace-nowrap">
                            {item.tanggalPeriksa}
                          </td>
                          <td className="px-3 py-3.5">
                            <p className="text-xs font-bold text-slate-800">
                              {item.bbKg} kg · {item.tbCm} cm
                            </p>
                            <p className="text-xs text-slate-500">
                              LiLA {item.lilaCm} cm
                            </p>
                          </td>
                          <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                            <StatusBadge status={item.status} />
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </section>

            {/* Kolom Kanan: Distribusi Status Gizi & Jadwal */}
            <aside className="flex min-w-0 flex-col gap-6 xl:col-span-4">
              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Distribusi Status Gizi
                    </h2>
                    <p className="text-xs text-slate-500">
                      Standar Baku Antropometri WHO
                    </p>
                  </div>
                </div>

                <div className="my-6 flex flex-col items-center justify-center">
                  <div
                    className="flex h-40 w-40 items-center justify-center rounded-full p-3.5"
                    style={{
                      background: `conic-gradient(#00A896 ${persenNormal}%, #f59e0b ${persenNormal}% 95.2%, #f43f5e 95.2% 100%)`,
                    }}
                  >
                    <div className="flex h-full w-full flex-col items-center justify-center rounded-full bg-white text-center">
                      <span className="text-2xl font-bold text-slate-900">
                        248
                      </span>
                      <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-400">
                        Balita Terdata
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-2.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full bg-[#00A896]" />
                      Normal (Pita Hijau)
                    </span>
                    <span className="font-bold text-slate-900">
                      214 (86.3%)
                    </span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full bg-amber-400" />
                      Risiko Stunting
                    </span>
                    <span className="font-bold text-slate-900">22 (8.9%)</span>
                  </div>
                  <div className="flex items-center justify-between">
                    <span className="flex items-center gap-2 font-medium text-slate-600">
                      <span className="h-2.5 w-2.5 rounded-full bg-rose-500" />
                      Indikasi Stunting
                    </span>
                    <span className="font-bold text-slate-900">12 (4.8%)</span>
                  </div>
                </div>
              </div>

              <div className="rounded-2xl border border-[#00A896]/20 bg-[#00A896]/5 p-5">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896] text-white">
                    <CalendarDays className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      Posyandu Berikutnya
                    </p>
                    <p className="mt-0.5 text-xs font-medium text-[#008f80]">
                      Kamis, 12 November 2026 · 08.00 WIB
                    </p>
                    <p className="mt-1 text-xs text-slate-600">
                      Balai RW 04 Kelurahan Sukamaju
                    </p>
                  </div>
                </div>
                <Link
                  className="mt-4 inline-flex w-full items-center justify-center rounded-xl bg-white px-4 py-2 text-xs font-semibold text-[#008f80] shadow-2xs transition hover:bg-slate-50"
                  href="/kader/jadwal"
                >
                  Kelola Jadwal Posyandu
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}