"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  Baby,
  Bell,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";

type StatusGiziBalita =
  | "Normal Gizi Baik"
  | "Risiko Stunting"
  | "Indikasi Stunting"
  | "Underweight (BB Kurang)"
  | "Overweight (Gizi Lebih)";

interface DataBalitaItem {
  id: string;
  nama: string;
  nik: string;
  jenisKelamin: "L" | "P";
  usiaBulan: number;
  namaOrangTua: string;
  rtRw: string;
  tanggalUkur: string;
  bbKg: number;
  tbCm: number;
  lilaCm: number;
  status: StatusGiziBalita;
}

const dataBalitaAwal: DataBalitaItem[] = [
  {
    id: "BLT-001",
    nama: "Muhammad Bilal Al-Fatih",
    nik: "3271038491020001",
    jenisKelamin: "L",
    usiaBulan: 24,
    namaOrangTua: "Ny. Rahmawati",
    rtRw: "RT 02 / RW 04",
    tanggalUkur: "12 Okt 2026",
    bbKg: 9.8,
    tbCm: 80.5,
    lilaCm: 13.9,
    status: "Indikasi Stunting",
  },
  {
    id: "BLT-002",
    nama: "Aisyah Putri Maharani",
    nik: "3271038491020002",
    jenisKelamin: "P",
    usiaBulan: 18,
    namaOrangTua: "Ny. Nurul Hidayah",
    rtRw: "RT 01 / RW 04",
    tanggalUkur: "12 Okt 2026",
    bbKg: 10.2,
    tbCm: 82.0,
    lilaCm: 14.5,
    status: "Normal Gizi Baik",
  },
  {
    id: "BLT-003",
    nama: "Raka Pratama Wijaya",
    nik: "3271038491020003",
    jenisKelamin: "L",
    usiaBulan: 26,
    namaOrangTua: "Ny. Dian Kusuma",
    rtRw: "RT 03 / RW 04",
    tanggalUkur: "10 Okt 2026",
    bbKg: 10.5,
    tbCm: 86.2,
    lilaCm: 13.6,
    status: "Underweight (BB Kurang)",
  },
  {
    id: "BLT-004",
    nama: "Nadia Khairunnisa",
    nik: "3271038491020004",
    jenisKelamin: "P",
    usiaBulan: 19,
    namaOrangTua: "Ny. Erna Susanti",
    rtRw: "RT 01 / RW 04",
    tanggalUkur: "08 Okt 2026",
    bbKg: 13.4,
    tbCm: 81.0,
    lilaCm: 15.8,
    status: "Overweight (Gizi Lebih)",
  },
  {
    id: "BLT-005",
    nama: "Zayn Malik Alfarizi",
    nik: "3271038491020005",
    jenisKelamin: "L",
    usiaBulan: 21,
    namaOrangTua: "Ny. Wulan Safitri",
    rtRw: "RT 02 / RW 04",
    tanggalUkur: "05 Okt 2026",
    bbKg: 11.6,
    tbCm: 85.0,
    lilaCm: 14.8,
    status: "Normal Gizi Baik",
  },
];

const daftarStatus: Array<"Semua" | StatusGiziBalita> = [
  "Semua",
  "Normal Gizi Baik",
  "Risiko Stunting",
  "Indikasi Stunting",
  "Underweight (BB Kurang)",
  "Overweight (Gizi Lebih)",
];

const daftarWilayah = [
  "Semua",
  "RT 01 / RW 04",
  "RT 02 / RW 04",
  "RT 03 / RW 04",
  "RT 04 / RW 04",
];

function BadgeStatusGizi({ status }: { status: StatusGiziBalita }) {
  switch (status) {
    case "Normal Gizi Baik":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Normal Gizi Baik
        </span>
      );
    case "Risiko Stunting":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Risiko Stunting
        </span>
      );
    case "Indikasi Stunting":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Indikasi Stunting
        </span>
      );
    case "Underweight (BB Kurang)":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
          Underweight (BB Kurang)
        </span>
      );
    case "Overweight (Gizi Lebih)":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
          <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
          Overweight (Gizi Lebih)
        </span>
      );
  }
}

export default function KaderDataBalitaPage() {
  const [daftarBalita, setDaftarBalita] =
    useState<DataBalitaItem[]>(dataBalitaAwal);
  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState<"Semua" | StatusGiziBalita>(
    "Semua"
  );
  const [filterWilayah, setFilterWilayah] = useState("Semua");

  const hasilFilter = useMemo(() => {
    const kata = pencarian.trim().toLowerCase();
    return daftarBalita.filter((item) => {
      const cocokStatus =
        filterStatus === "Semua" || item.status === filterStatus;
      const cocokWilayah =
        filterWilayah === "Semua" || item.rtRw === filterWilayah;
      const cocokPencarian =
        !kata ||
        item.nama.toLowerCase().includes(kata) ||
        item.namaOrangTua.toLowerCase().includes(kata) ||
        item.nik.includes(kata);
      return cocokStatus && cocokWilayah && cocokPencarian;
    });
  }, [daftarBalita, pencarian, filterStatus, filterWilayah]);

  const jumlahLaki = daftarBalita.filter((b) => b.jenisKelamin === "L").length;
  const jumlahPerempuan = daftarBalita.filter(
    (b) => b.jenisKelamin === "P"
  ).length;
  const jumlahIntervensi = daftarBalita.filter(
    (b) => b.status !== "Normal Gizi Baik"
  ).length;

  function handleHapus(id: string) {
    setDaftarBalita((prev) => prev.filter((item) => item.id !== id));
  }

  function handleEksporCsv() {
    const header = [
      "ID",
      "Nama Balita",
      "NIK",
      "JK",
      "Usia (Bulan)",
      "Orang Tua",
      "Wilayah",
      "Tanggal Ukur",
      "BB (kg)",
      "TB (cm)",
      "LiLA (cm)",
      "Status Gizi",
    ];
    const baris = hasilFilter.map((item) =>
      [
        item.id,
        `"${item.nama}"`,
        item.nik,
        item.jenisKelamin,
        item.usiaBulan,
        `"${item.namaOrangTua}"`,
        `"${item.rtRw}"`,
        `"${item.tanggalUkur}"`,
        item.bbKg,
        item.tbCm,
        item.lilaCm,
        `"${item.status}"`,
      ].join(",")
    );
    const blob = new Blob([[header.join(","), ...baris].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data-balita-posyandu.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-[19rem] lg:pr-8 lg:pt-7 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          {/* Top Bar Breadcrumb & Info Kader */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link
                className="font-semibold text-[#008f80] hover:underline"
                href="/kader/dashboard"
              >
                Posyandu Mawar 04
              </Link>
              <span>/</span>
              <span>Monitoring Balita</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Data Balita</span>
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

              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Kader: Ibu Siti Rahayu
              </span>
            </div>
          </div>

          {/* Header Halaman & Tombol Aksi */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Data Balita Terdaftar
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Kelola profil dan riwayat tumbuh kembang balita di wilayah
                Posyandu Mawar 04.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={handleEksporCsv}
                type="button"
              >
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Ekspor Data</span>
              </button>
              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                href="/kader/penimbangan"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Tambah Balita Baru</span>
              </Link>
            </div>
          </div>

          {/* Kartu Ringkasan */}
          <section
            aria-label="Ringkasan data balita"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3"
          >
            <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Balita Terdaftar
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {daftarBalita.length}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Anak
                  </span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                <Users className="h-5 w-5" />
              </span>
            </div>

            <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Laki-Laki / Perempuan
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {jumlahLaki}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">L</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {jumlahPerempuan}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">P</span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Baby className="h-5 w-5" />
              </span>
            </div>

            <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="min-w-0">
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Balita Butuh Intervensi
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-rose-600 sm:text-3xl">
                    {jumlahIntervensi}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Anak
                  </span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Activity className="h-5 w-5" />
              </span>
            </div>
          </section>

          {/* Filter & Tabel / Card Data Balita */}
          <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  aria-label="Cari nama balita, NIK, atau nama orang tua"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setPencarian(e.target.value)}
                  placeholder="Cari nama balita, NIK, atau nama ibu..."
                  type="text"
                  value={pencarian}
                />
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter status gizi"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) =>
                    setFilterStatus(
                      e.target.value as "Semua" | StatusGiziBalita
                    )
                  }
                  value={filterStatus}
                >
                  {daftarStatus.map((status) => (
                    <option key={status} value={status}>
                      {status === "Semua" ? "Semua Status Gizi" : status}
                    </option>
                  ))}
                </select>
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter wilayah RT/RW"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none"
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
            <div className="mt-5 space-y-3 lg:hidden">
              {hasilFilter.length === 0 ? (
                <div className="rounded-xl border border-dashed border-slate-200 p-8 text-center text-sm text-slate-500">
                  Tidak ada data balita yang sesuai dengan filter.
                </div>
              ) : (
                hasilFilter.map((item) => (
                  <div
                    className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                    key={item.id}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-bold text-slate-900">
                          {item.nama}
                        </p>
                        <p className="mt-0.5 truncate text-xs text-slate-500">
                          {item.usiaBulan} Bln · {item.namaOrangTua} ·{" "}
                          {item.rtRw}
                        </p>
                      </div>
                      <BadgeStatusGizi status={item.status} />
                    </div>

                    <div className="mt-3 flex items-center justify-between border-t border-slate-200/70 pt-3 text-xs">
                      <div>
                        <span className="font-semibold text-slate-800">
                          {item.bbKg.toFixed(2)} kg · {item.tbCm.toFixed(1)} cm
                        </span>
                        <span className="ml-2 text-slate-400">
                          ({item.tanggalUkur})
                        </span>
                      </div>

                      <div className="flex items-center gap-1.5">
                        <Link
                          aria-label={`Detail ${item.nama}`}
                          className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 font-semibold text-slate-700 hover:bg-slate-50"
                          href={`/kader/data-balita/${item.id}`}
                        >
                          <Eye className="h-3.5 w-3.5 text-[#008f80]" />
                          <span>Detail</span>
                        </Link>
                        <button
                          aria-label={`Hapus ${item.nama}`}
                          className="rounded-lg border border-slate-200 bg-white p-1.5 text-slate-500 hover:border-rose-200 hover:bg-rose-50 hover:text-rose-600"
                          onClick={() => handleHapus(item.id)}
                          type="button"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))
              )}
            </div>

            {/* Tampilan Tabel di Layar Lebar */}
            <div className="mt-5 hidden w-full overflow-x-auto lg:block">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Nama Balita</th>
                    <th className="px-3 py-3">Usia</th>
                    <th className="px-3 py-3">Orang Tua (Ibu)</th>
                    <th className="px-3 py-3">Wilayah</th>
                    <th className="px-3 py-3">Pengukuran Terakhir</th>
                    <th className="px-3 py-3">Status Gizi</th>
                    <th className="py-3 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {hasilFilter.length === 0 ? (
                    <tr>
                      <td
                        className="py-10 text-center text-sm text-slate-500"
                        colSpan={7}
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
                        <td className="py-3.5 pr-4">
                          <Link
                            className="block font-bold text-slate-900 hover:text-[#008f80]"
                            href={`/kader/data-balita/${item.id}`}
                          >
                            {item.nama}
                          </Link>
                          <span className="text-xs text-slate-400">
                            NIK: {item.nik}
                          </span>
                        </td>
                        <td className="px-3 py-3.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {item.usiaBulan} Bln
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {item.namaOrangTua}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {item.rtRw}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <p className="text-xs font-bold text-slate-800">
                            {item.bbKg.toFixed(2)} kg · {item.tbCm.toFixed(1)}{" "}
                            cm
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {item.tanggalUkur}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <BadgeStatusGizi status={item.status} />
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              className="inline-flex items-center gap-1 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80] transition hover:bg-[#00A896]/20"
                              href={`/kader/data-balita/${item.id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Detail</span>
                            </Link>
                            <Link
                              aria-label={`Edit ${item.nama}`}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              href={`/kader/penimbangan?balita=${item.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              aria-label={`Hapus ${item.nama}`}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              onClick={() => handleHapus(item.id)}
                              type="button"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>
    </div>
  );
}