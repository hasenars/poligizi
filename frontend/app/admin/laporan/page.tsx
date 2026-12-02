"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  Download,
  FileSpreadsheet,
  Printer,
  ShieldCheck,
} from "lucide-react";
import { SidebarAdmin } from "@/components/SidebarAdmin";
import type { StatusGizi } from "@/types";

interface LaporanWilayahRow {
  kode: string;
  posyandu: string;
  periode: string;
  totalBalita: number;
  normal: number;
  stunting: number;
  wasting: number;
  underweight: number;
  overweight: number;
  statusVerifikasi: "Terverifikasi" | "Menunggu Review";
}

const dataLaporanAwal: LaporanWilayahRow[] = [
  {
    kode: "LAP-2026-11-01",
    posyandu: "Posyandu Mawar 04",
    periode: "November 2026",
    totalBalita: 96,
    normal: 83,
    stunting: 5,
    wasting: 3,
    underweight: 3,
    overweight: 2,
    statusVerifikasi: "Terverifikasi",
  },
  {
    kode: "LAP-2026-11-02",
    posyandu: "Posyandu Melati 02",
    periode: "November 2026",
    totalBalita: 78,
    normal: 67,
    stunting: 4,
    wasting: 3,
    underweight: 2,
    overweight: 2,
    statusVerifikasi: "Terverifikasi",
  },
  {
    kode: "LAP-2026-11-03",
    posyandu: "Posyandu Anggrek 01",
    periode: "November 2026",
    totalBalita: 74,
    normal: 64,
    stunting: 3,
    wasting: 3,
    underweight: 3,
    overweight: 1,
    statusVerifikasi: "Menunggu Review",
  },
];

export default function AdminLaporanPage() {
  const [rows, setRows] = useState<LaporanWilayahRow[]>(dataLaporanAwal);
  const [periodeDipilih, setPeriodeDipilih] = useState("November 2026");
  const [fokusStatus, setFokusStatus] = useState<"semua" | StatusGizi>(
    "semua"
  );
  const [pesanEkspor, setPesanEkspor] = useState<string | null>(null);

  const filteredRows = useMemo(() => {
    return rows.filter((r) => r.periode === periodeDipilih);
  }, [rows, periodeDipilih]);

  function handleVerifikasi(kode: string) {
    setRows((prev) =>
      prev.map((r) =>
        r.kode === kode ? { ...r, statusVerifikasi: "Terverifikasi" } : r
      )
    );
  }

  function handleUnduhCsv() {
    const header = [
      "Kode Laporan",
      "Posyandu",
      "Periode",
      "Total Balita",
      "Normal",
      "Stunting",
      "Wasting",
      "Underweight",
      "Overweight",
      "Status Verifikasi",
    ];
    const csvLines = filteredRows.map((r) =>
      [
        r.kode,
        `"${r.posyandu}"`,
        `"${r.periode}"`,
        r.totalBalita,
        r.normal,
        r.stunting,
        r.wasting,
        r.underweight,
        r.overweight,
        `"${r.statusVerifikasi}"`,
      ].join(",")
    );

    const blob = new Blob([[header.join(","), ...csvLines].join("\n")], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `laporan-gizi-puskesmas-${periodeDipilih.toLowerCase().replace(/\s+/g, "-")}.csv`;
    link.click();
    URL.revokeObjectURL(url);

    setPesanEkspor(
      `Rekap CSV periode ${periodeDipilih} berhasil diunduh untuk kebutuhan pelaporan Puskesmas/Dinkes.`
    );
    setTimeout(() => setPesanEkspor(null), 3500);
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarAdmin />

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link
                className="font-semibold text-[#008f80] hover:underline"
                href="/admin/dashboard"
              >
                PoliGizi Admin
              </Link>
              <span>/</span>
              <span>Pelaporan</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Laporan</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Puskesmas & Dinkes</span>
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Rekapitulasi & Ekspor Laporan Gizi
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Siapkan ringkasan status gizi lintas posyandu untuk pelaporan
                berkala ke Puskesmas maupun Dinas Kesehatan.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={() => window.print()}
                type="button"
              >
                <Printer className="h-4 w-4 text-slate-500" />
                <span>Cetak Rekap</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={handleUnduhCsv}
                type="button"
              >
                <Download className="h-4 w-4" />
                <span>Unduh CSV</span>
              </button>
            </div>
          </div>

          {pesanEkspor && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#00A896]/30 bg-[#00A896]/10 px-4 py-3.5 text-xs font-semibold text-[#008f80] sm:px-5 sm:text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{pesanEkspor}</span>
            </div>
          )}

          {/* Filter Periode & Tabel Rekap */}
          <section className="min-w-0 space-y-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <FileSpreadsheet className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Tabel Rekapitulasi Bulanan
                  </h2>
                  <p className="text-xs text-slate-500">
                    Verifikasi kelengkapan data tiap posyandu sebelum ekspor resmi
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5">
                <select
                  aria-label="Pilih periode laporan"
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                  onChange={(e) => setPeriodeDipilih(e.target.value)}
                  value={periodeDipilih}
                >
                  <option value="November 2026">Periode: November 2026</option>
                  <option value="Oktober 2026">Periode: Oktober 2026</option>
                </select>

                <select
                  aria-label="Sorot kategori status gizi"
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                  onChange={(e) =>
                    setFokusStatus(e.target.value as "semua" | StatusGizi)
                  }
                  value={fokusStatus}
                >
                  <option value="semua">Semua Kolom Status</option>
                  <option value="normal">Fokus: Normal</option>
                  <option value="stunting">Fokus: Stunting</option>
                  <option value="wasting">Fokus: Wasting</option>
                  <option value="underweight">Fokus: Underweight</option>
                  <option value="overweight">Fokus: Overweight</option>
                </select>
              </div>
            </div>

            <div className="w-full overflow-x-auto">
              <table className="w-full min-w-[780px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Posyandu & Kode</th>
                    <th className="px-3 py-3">Total Balita</th>
                    <th className="px-3 py-3">Normal</th>
                    <th className="px-3 py-3">Stunting</th>
                    <th className="px-3 py-3">Wasting</th>
                    <th className="px-3 py-3">Under / Over</th>
                    <th className="px-3 py-3">Status</th>
                    <th className="py-3 pl-3 text-right">Verifikasi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        className="py-8 text-center text-sm text-slate-500"
                        colSpan={8}
                      >
                        Belum ada rekap laporan untuk periode {periodeDipilih}.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={row.kode}
                      >
                        <td className="py-3.5 pr-3">
                          <p className="font-bold text-slate-900">
                            {row.posyandu}
                          </p>
                          <p className="text-xs text-slate-400">
                            {row.kode} · {row.periode}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-xs font-bold text-slate-800 whitespace-nowrap">
                          {row.totalBalita}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap ${
                            fokusStatus === "normal"
                              ? "rounded-lg bg-[#00A896]/10 text-[#008f80]"
                              : "text-[#008f80]"
                          }`}
                        >
                          {row.normal}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap ${
                            fokusStatus === "stunting"
                              ? "rounded-lg bg-rose-50 text-rose-800"
                              : "text-rose-600"
                          }`}
                        >
                          {row.stunting}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap ${
                            fokusStatus === "wasting"
                              ? "rounded-lg bg-amber-50 text-amber-800"
                              : "text-amber-700"
                          }`}
                        >
                          {row.wasting}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {row.underweight} / {row.overweight}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold ${
                              row.statusVerifikasi === "Terverifikasi"
                                ? "bg-[#00A896]/10 text-[#008f80]"
                                : "bg-amber-50 text-amber-700"
                            }`}
                          >
                            {row.statusVerifikasi}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          {row.statusVerifikasi !== "Terverifikasi" ? (
                            <button
                              className="rounded-xl bg-[#00A896] px-3 py-1.5 text-xs font-semibold text-white transition hover:bg-[#008f80]"
                              onClick={() => handleVerifikasi(row.kode)}
                              type="button"
                            >
                              Verifikasi
                            </button>
                          ) : (
                            <span className="text-xs font-medium text-slate-400">
                              Selesai
                            </span>
                          )}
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