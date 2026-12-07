"use client";

import { useEffect, useMemo, useState } from "react";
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

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface LaporanWilayahRow {
  kode: string;
  posyandu: string;
  periode: string;
  bulanAngka: string;
  tahunAngka: string;
  totalBalita: number;
  normal: number;
  stunting: number;
  wasting: number;
  underweight: number;
  overweight: number;
  statusVerifikasi: "Terverifikasi" | "Menunggu Review";
}

interface RincianPengukuranRow {
  no: number;
  posyandu_unit: string;
  NIK: string;
  nama_anak: string;
  tgl_lahir: string;
  jenis_kelamin: string;
  nama_ortu: string;
  TANGGALUKUR: string;
  BERAT: string | number;
  TINGGI: string | number;
  LILA: string | number;
  lingkar_kepala: string | number;
  CARAUKUR: string;
  status_gizi: string;
}

const NAMA_BULAN: Record<string, string> = {
  "01": "Januari",
  "02": "Februari",
  "03": "Maret",
  "04": "April",
  "05": "Mei",
  "06": "Juni",
  "07": "Juli",
  "08": "Agustus",
  "09": "September",
  "10": "Oktober",
  "11": "November",
  "12": "Desember",
};

const dataLaporanAwal: LaporanWilayahRow[] = [
  {
    kode: "LAP-2026-11-01",
    posyandu: "Posyandu Mawar 04",
    periode: "November 2026",
    bulanAngka: "11",
    tahunAngka: "2026",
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
    bulanAngka: "11",
    tahunAngka: "2026",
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
    bulanAngka: "11",
    tahunAngka: "2026",
    totalBalita: 74,
    normal: 64,
    stunting: 3,
    wasting: 3,
    underweight: 3,
    overweight: 1,
    statusVerifikasi: "Menunggu Review",
  },
];

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("poligizi_admin_token") ||
    localStorage.getItem("poligizi_kader_token") ||
    localStorage.getItem("poligizi_auth_token") ||
    ""
  );
}

function classifyStatusKey(raw?: string): StatusGizi | null {
  if (!raw) return null;
  const cleaned = raw.toLowerCase().trim();
  if (cleaned === "normal") return "normal";
  if (cleaned.includes("stunt")) return "stunting";
  if (cleaned.includes("wast")) return "wasting";
  if (cleaned.includes("under")) return "underweight";
  if (cleaned.includes("over")) return "overweight";
  return null;
}

function formatDateOnly(dateStr?: string | null): string {
  if (!dateStr) return "-";
  const trimmed = String(dateStr).trim();
  if (!trimmed) return "-";
  const match = /^(\d{4}-\d{2}-\d{2})/.exec(trimmed);
  return match ? match[1] : trimmed;
}

function parseYearMonth(
  dateStr?: string | null
): { tahun: string; bulan: string } | null {
  if (!dateStr) return null;
  const match = /^(\d{4})-(\d{2})/.exec(String(dateStr).trim());
  if (!match) return null;
  return { tahun: match[1], bulan: match[2] };
}

function escapeCsvField(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? "" : String(value);
  return `"${str.replace(/"/g, '""')}"`;
}

function escapeCsvNik(nikValue: string | number | null | undefined): string {
  const cleaned =
    nikValue === null || nikValue === undefined ? "" : String(nikValue).trim();
  if (!cleaned || cleaned === "-") return escapeCsvField(cleaned);
  const formulaText = `="${cleaned.replace(/"/g, '""')}"`;
  return `"${formulaText.replace(/"/g, '""')}"`;
}

function triggerCsvDownload(csvLines: string[], filename: string) {
  const payload = `\uFEFFsep=,\n${csvLines.join("\n")}`;
  const blob = new Blob([payload], {
    type: "text/csv;charset=utf-8;",
  });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = filename;
  link.click();
  URL.revokeObjectURL(url);
}

export default function AdminLaporanPage() {
  const [rows, setRows] = useState<LaporanWilayahRow[]>(dataLaporanAwal);
  const [rincianRows, setRincianRows] = useState<RincianPengukuranRow[]>([]);
  const [bulanDipilih, setBulanDipilih] = useState<string>("12");
  const [tahunDipilih, setTahunDipilih] = useState<string>("2026");
  const [tahunSekarang, setTahunSekarang] = useState<string>("2026");
  const [tanggalCetak, setTanggalCetak] = useState<string>("07 Desember 2026");
  const [fokusStatus, setFokusStatus] = useState<"semua" | StatusGizi>(
    "semua"
  );
  const [pesanEkspor, setPesanEkspor] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const now = new Date();
    const currentYearStr = String(now.getFullYear());
    const currentMonthStr = String(now.getMonth() + 1).padStart(2, "0");
    const formattedDate = now.toLocaleDateString("id-ID", {
      day: "2-digit",
      month: "long",
      year: "numeric",
    });

    setTahunSekarang(currentYearStr);
    setTahunDipilih(currentYearStr);
    setBulanDipilih(currentMonthStr);
    setTanggalCetak(formattedDate);

    async function loadLaporanFromApi() {
      const token = getAuthToken();
      const headers: HeadersInit = {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      try {
        const res = await fetch(`${API_BASE_URL}/balita`, { headers });
        if (!active || !res.ok) return;

        const json = await res.json();
        const listBalita = Array.isArray(json?.data)
          ? json.data
          : Array.isArray(json)
          ? json
          : [];

        if (listBalita.length === 0) return;

        const grouped = new Map<string, LaporanWilayahRow>();
        const detailList: RincianPengukuranRow[] = [];
        let idx = 1;
        let detailNo = 1;

        for (const balita of listBalita) {
          const posyandu = String(
            balita?.posyandu_unit || balita?.posyandu || "Posyandu Binaan"
          ).trim();
          const nikAnak = String(
            balita?.nik_balita || balita?.nik || balita?.NIK || "-"
          );
          const namaAnak = String(
            balita?.nama_balita || balita?.nama_anak || balita?.nama || "Balita"
          );
          const tglLahir = formatDateOnly(
            balita?.tanggal_lahir || balita?.tgl_lahir
          );
          const jenisKelamin = String(
            balita?.jenis_kelamin || balita?.jk || "-"
          );

          const ortuObj =
            balita?.orang_tua || balita?.orangTua || balita?.orangtua || null;
          const namaOrtu = String(
            ortuObj?.nama_ibu ||
              ortuObj?.nama_lengkap ||
              ortuObj?.nama ||
              ortuObj?.nama_ayah ||
              balita?.nama_ortu ||
              "-"
          );

          const riwayat = Array.isArray(balita?.penimbangan)
            ? balita.penimbangan
            : [];

          if (riwayat.length > 0) {
            for (const p of riwayat) {
              const tglUkur = formatDateOnly(
                p?.tanggal_pengukuran || balita?.tanggal_lahir
              );
              const ym = parseYearMonth(tglUkur);
              const tahun = ym?.tahun || currentYearStr;
              const bulan = ym?.bulan || currentMonthStr;
              const key = `${posyandu}__${tahun}-${bulan}`;

              if (!grouped.has(key)) {
                grouped.set(key, {
                  kode: `LAP-${tahun}-${bulan}-${String(idx++).padStart(
                    2,
                    "0"
                  )}`,
                  posyandu,
                  periode: `${NAMA_BULAN[bulan] || bulan} ${tahun}`,
                  bulanAngka: bulan,
                  tahunAngka: tahun,
                  totalBalita: 0,
                  normal: 0,
                  stunting: 0,
                  wasting: 0,
                  underweight: 0,
                  overweight: 0,
                  statusVerifikasi: "Menunggu Review",
                });
              }

              const row = grouped.get(key)!;
              row.totalBalita += 1;

              const klasifikasi = Array.isArray(p?.hasil_klasifikasi)
                ? p.hasil_klasifikasi[0]
                : p?.hasil_klasifikasi || null;

              const rawStatus =
                klasifikasi?.status_gizi_ml ||
                p?.status_gizi_ml ||
                p?.status_gizi ||
                balita?.status_gizi_ml ||
                balita?.status_gizi ||
                "normal";
              const st = classifyStatusKey(String(rawStatus));
              if (st === "normal") row.normal += 1;
              else if (st === "stunting") row.stunting += 1;
              else if (st === "wasting") row.wasting += 1;
              else if (st === "underweight") row.underweight += 1;
              else if (st === "overweight") row.overweight += 1;

              detailList.push({
                no: detailNo++,
                posyandu_unit: posyandu,
                NIK: nikAnak,
                nama_anak: namaAnak,
                tgl_lahir: tglLahir,
                jenis_kelamin: jenisKelamin,
                nama_ortu: namaOrtu,
                TANGGALUKUR: tglUkur,
                BERAT:
                  p?.berat_badan_kg ?? p?.berat_badan ?? p?.berat ?? "",
                TINGGI:
                  p?.tinggi_badan_cm ?? p?.tinggi_badan ?? p?.tinggi ?? "",
                LILA: p?.lingkar_lengan_lila_cm ?? p?.lila ?? "",
                lingkar_kepala:
                  p?.lingkar_kepala_lk_cm ?? p?.lingkar_kepala ?? "",
                CARAUKUR: String(
                  p?.cara_pengukuran || p?.cara_ukur || p?.posisi_ukur || "-"
                ),
                status_gizi: String(rawStatus),
              });
            }
          } else {
            const ym = parseYearMonth(
              balita?.created_at || balita?.tanggal_lahir
            );
            const tahun = ym?.tahun || currentYearStr;
            const bulan = ym?.bulan || currentMonthStr;
            const key = `${posyandu}__${tahun}-${bulan}`;

            if (!grouped.has(key)) {
              grouped.set(key, {
                kode: `LAP-${tahun}-${bulan}-${String(idx++).padStart(
                  2,
                  "0"
                )}`,
                posyandu,
                periode: `${NAMA_BULAN[bulan] || bulan} ${tahun}`,
                bulanAngka: bulan,
                tahunAngka: tahun,
                totalBalita: 0,
                normal: 0,
                stunting: 0,
                wasting: 0,
                underweight: 0,
                overweight: 0,
                statusVerifikasi: "Menunggu Review",
              });
            }

            const row = grouped.get(key)!;
            row.totalBalita += 1;
            const rawStatus = String(
              balita?.status_gizi_ml || balita?.status_gizi || "normal"
            );
            const st = classifyStatusKey(rawStatus);
            if (st === "normal") row.normal += 1;
            else if (st === "stunting") row.stunting += 1;
            else if (st === "wasting") row.wasting += 1;
            else if (st === "underweight") row.underweight += 1;
            else if (st === "overweight") row.overweight += 1;

            detailList.push({
              no: detailNo++,
              posyandu_unit: posyandu,
              NIK: nikAnak,
              nama_anak: namaAnak,
              tgl_lahir: tglLahir,
              jenis_kelamin: jenisKelamin,
              nama_ortu: namaOrtu,
              TANGGALUKUR: "-",
              BERAT: balita?.berat_badan_kg ?? balita?.berat_badan ?? "",
              TINGGI: balita?.tinggi_badan_cm ?? balita?.tinggi_badan ?? "",
              LILA: balita?.lingkar_lengan_lila_cm ?? balita?.lila ?? "",
              lingkar_kepala:
                balita?.lingkar_kepala_lk_cm ?? balita?.lingkar_kepala ?? "",
              CARAUKUR: "-",
              status_gizi: rawStatus,
            });
          }
        }

        setRincianRows(detailList);

        if (grouped.size > 0) {
          const generatedRows = Array.from(grouped.values()).sort((a, b) =>
            `${b.tahunAngka}-${b.bulanAngka}`.localeCompare(
              `${a.tahunAngka}-${a.bulanAngka}`
            )
          );
          setRows(generatedRows);

          const hasCurrentYM = generatedRows.some(
            (r) =>
              r.tahunAngka === currentYearStr &&
              r.bulanAngka === currentMonthStr
          );
          if (!hasCurrentYM) {
            setTahunDipilih(generatedRows[0].tahunAngka);
            setBulanDipilih(generatedRows[0].bulanAngka);
          }
        }
      } catch {
        // Pertahankan data awal jika API belum aktif
      }
    }

    loadLaporanFromApi();
    return () => {
      active = false;
    };
  }, []);

  const daftarTahun = useMemo(() => {
    const yearsFromRows = rows.map((r) => r.tahunAngka).filter(Boolean);
    const merged = Array.from(new Set([...yearsFromRows, tahunSekarang])).sort(
      (a, b) => Number(b) - Number(a)
    );
    return merged;
  }, [rows, tahunSekarang]);

  const labelPeriodeAktif = useMemo(() => {
    return `${NAMA_BULAN[bulanDipilih] || bulanDipilih} ${tahunDipilih}`;
  }, [bulanDipilih, tahunDipilih]);

  const filteredRows = useMemo(() => {
    return rows.filter(
      (r) => r.tahunAngka === tahunDipilih && r.bulanAngka === bulanDipilih
    );
  }, [rows, tahunDipilih, bulanDipilih]);

  const filteredRincian = useMemo(() => {
    return rincianRows.filter((item) => {
      const ym = parseYearMonth(item.TANGGALUKUR);
      if (!ym) return true;
      return ym.tahun === tahunDipilih && ym.bulan === bulanDipilih;
    });
  }, [rincianRows, tahunDipilih, bulanDipilih]);

  const ringkasanCetak = useMemo(() => {
    return filteredRows.reduce(
      (acc, r) => {
        acc.totalBalita += r.totalBalita;
        acc.normal += r.normal;
        acc.stunting += r.stunting;
        acc.wasting += r.wasting;
        acc.underweight += r.underweight;
        acc.overweight += r.overweight;
        return acc;
      },
      {
        totalBalita: 0,
        normal: 0,
        stunting: 0,
        wasting: 0,
        underweight: 0,
        overweight: 0,
      }
    );
  }, [filteredRows]);

  function handleVerifikasi(kode: string) {
    setRows((prev) =>
      prev.map((r) =>
        r.kode === kode ? { ...r, statusVerifikasi: "Terverifikasi" } : r
      )
    );
  }

  function handleUnduhCsvRekap() {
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
    const csvLines = [
      header.map(escapeCsvField).join(","),
      ...filteredRows.map((r) =>
        [
          escapeCsvField(r.kode),
          escapeCsvField(r.posyandu),
          escapeCsvField(r.periode),
          escapeCsvField(r.totalBalita),
          escapeCsvField(r.normal),
          escapeCsvField(r.stunting),
          escapeCsvField(r.wasting),
          escapeCsvField(r.underweight),
          escapeCsvField(r.overweight),
          escapeCsvField(r.statusVerifikasi),
        ].join(",")
      ),
    ];

    const slug = labelPeriodeAktif.toLowerCase().replace(/\s+/g, "-");
    triggerCsvDownload(csvLines, `rekap-bulanan-posyandu-${slug}.csv`);

    setPesanEkspor(
      `CSV rekap bulanan Posyandu periode ${labelPeriodeAktif} berhasil diunduh.`
    );
    setTimeout(() => setPesanEkspor(null), 3500);
  }

  function handleUnduhCsvRincian() {
    const header = [
      "No",
      "posyandu_unit",
      "NIK",
      "nama_anak",
      "tgl_lahir",
      "jenis_kelamin",
      "nama_ortu",
      "TANGGALUKUR",
      "BERAT",
      "TINGGI",
      "LILA",
      "lingkar_kepala",
      "CARAUKUR",
      "status_gizi",
    ];

    const dataUntukEkspor =
      filteredRincian.length > 0 ? filteredRincian : rincianRows;

    const csvLines = [
      header.map(escapeCsvField).join(","),
      ...dataUntukEkspor.map((item, index) =>
        [
          escapeCsvField(index + 1),
          escapeCsvField(item.posyandu_unit),
          escapeCsvNik(item.NIK),
          escapeCsvField(item.nama_anak),
          escapeCsvField(item.tgl_lahir),
          escapeCsvField(item.jenis_kelamin),
          escapeCsvField(item.nama_ortu),
          escapeCsvField(item.TANGGALUKUR),
          escapeCsvField(item.BERAT),
          escapeCsvField(item.TINGGI),
          escapeCsvField(item.LILA),
          escapeCsvField(item.lingkar_kepala),
          escapeCsvField(item.CARAUKUR),
          escapeCsvField(item.status_gizi),
        ].join(",")
      ),
    ];

    const slug = labelPeriodeAktif.toLowerCase().replace(/\s+/g, "-");
    triggerCsvDownload(csvLines, `data-balita-pengukuran-${slug}.csv`);

    setPesanEkspor(
      `CSV data balita & pengukuran (${dataUntukEkspor.length} baris) berhasil diunduh.`
    );
    setTimeout(() => setPesanEkspor(null), 3500);
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900 print:overflow-visible print:bg-white">
      <style jsx global>{`
        @media print {
          @page {
            size: A4 landscape;
            margin: 12mm;
          }
          body {
            background: #ffffff !important;
            -webkit-print-color-adjust: exact;
            print-color-adjust: exact;
          }
        }
      `}</style>

      <div className="print:hidden">
        <SidebarAdmin />
      </div>

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-10 print:p-0">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6 print:max-w-none print:space-y-4">
          {/* Kop Resmi Khusus Cetakan PDF */}
          <div className="hidden border-b-2 border-slate-800 pb-3 print:block">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-600">
                  Sistem Pemantauan Gizi Balita — PoliGizi
                </p>
                <h1 className="mt-0.5 text-lg font-bold text-slate-900">
                  Laporan Rekapitulasi Status Gizi Balita Per Posyandu
                </h1>
                <p className="text-xs text-slate-600">
                  Periode Pelaporan: <strong>{labelPeriodeAktif}</strong>
                </p>
              </div>
              <div className="text-right text-xs text-slate-600">
                <p>Unit Pelaporan: Puskesmas &amp; Dinkes</p>
                <p>Tanggal Cetak: {tanggalCetak}</p>
              </div>
            </div>

            <div className="mt-3 grid grid-cols-5 gap-2 border-t border-slate-200 pt-2.5 text-xs">
              <div>
                <span className="text-slate-500">Total Balita: </span>
                <strong className="text-slate-900">
                  {ringkasanCetak.totalBalita}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Normal: </span>
                <strong className="text-slate-900">
                  {ringkasanCetak.normal}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Stunting: </span>
                <strong className="text-slate-900">
                  {ringkasanCetak.stunting}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Wasting: </span>
                <strong className="text-slate-900">
                  {ringkasanCetak.wasting}
                </strong>
              </div>
              <div>
                <span className="text-slate-500">Under / Over: </span>
                <strong className="text-slate-900">
                  {ringkasanCetak.underweight} / {ringkasanCetak.overweight}
                </strong>
              </div>
            </div>
          </div>

          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xs sm:px-6 print:hidden">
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
              <span>Puskesmas &amp; Dinkes</span>
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between print:hidden">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Rekapitulasi &amp; Ekspor Laporan Gizi
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Siapkan ringkasan status gizi lintas posyandu untuk pelaporan
                berkala ke Puskesmas maupun Dinas Kesehatan.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={() => window.print()}
                type="button"
              >
                <Printer className="h-4 w-4 text-slate-500" />
                <span>Cetak Rekap</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-[#00A896]/30 bg-[#00A896]/10 px-4 py-2.5 text-sm font-semibold text-[#008f80] transition hover:bg-[#00A896]/20 sm:w-auto"
                onClick={handleUnduhCsvRincian}
                type="button"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Data Balita (CSV)</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={handleUnduhCsvRekap}
                type="button"
              >
                <Download className="h-4 w-4" />
                <span>Unduh Rekap (CSV)</span>
              </button>
            </div>
          </div>

          {pesanEkspor && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#00A896]/30 bg-[#00A896]/10 px-4 py-3.5 text-xs font-semibold text-[#008f80] sm:px-5 sm:text-sm print:hidden">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{pesanEkspor}</span>
            </div>
          )}

          {/* Filter Periode & Tabel Rekap */}
          <section className="min-w-0 space-y-5 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 print:rounded-none print:border-slate-300 print:p-3 print:shadow-none">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80] print:hidden">
                  <FileSpreadsheet className="h-5 w-5" />
                </span>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Tabel Rekapitulasi Bulanan ({labelPeriodeAktif})
                  </h2>
                  <p className="text-xs text-slate-500 print:hidden">
                    Verifikasi kelengkapan data tiap posyandu sebelum ekspor
                    resmi
                  </p>
                </div>
              </div>

              <div className="flex flex-wrap gap-2.5 print:hidden">
                <select
                  aria-label="Pilih bulan laporan"
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                  onChange={(e) => setBulanDipilih(e.target.value)}
                  value={bulanDipilih}
                >
                  {Object.entries(NAMA_BULAN).map(([kodeBulan, namaBulan]) => (
                    <option key={kodeBulan} value={kodeBulan}>
                      {namaBulan}
                    </option>
                  ))}
                </select>

                <select
                  aria-label="Pilih tahun laporan"
                  className="rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2 text-xs font-semibold text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                  onChange={(e) => setTahunDipilih(e.target.value)}
                  value={tahunDipilih}
                >
                  {daftarTahun.map((th) => (
                    <option key={th} value={th}>
                      Tahun {th}
                    </option>
                  ))}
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

            <div className="w-full overflow-x-auto print:overflow-visible">
              <table className="w-full min-w-[780px] text-left text-sm print:min-w-0 print:border-collapse print:text-xs">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400 print:border-slate-300 print:text-slate-700">
                    <th className="py-3 pr-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Posyandu &amp; Kode
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Total Balita
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Normal
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Stunting
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Wasting
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Under / Over
                    </th>
                    <th className="px-3 py-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                      Status
                    </th>
                    <th className="py-3 pl-3 text-right print:hidden">
                      Verifikasi
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 print:divide-slate-300">
                  {filteredRows.length === 0 ? (
                    <tr>
                      <td
                        className="py-8 text-center text-sm text-slate-500 print:border print:border-slate-300"
                        colSpan={8}
                      >
                        Belum ada rekap laporan untuk periode {labelPeriodeAktif}.
                      </td>
                    </tr>
                  ) : (
                    filteredRows.map((row) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={row.kode}
                      >
                        <td className="py-3.5 pr-3 print:border print:border-slate-300 print:px-2 print:py-1.5">
                          <p className="font-bold text-slate-900">
                            {row.posyandu}
                          </p>
                          <p className="text-xs text-slate-400 print:text-slate-600">
                            {row.kode} · {row.periode}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-xs font-bold text-slate-800 whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5">
                          {row.totalBalita}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5 ${
                            fokusStatus === "normal"
                              ? "rounded-lg bg-[#00A896]/10 text-[#008f80]"
                              : "text-[#008f80]"
                          }`}
                        >
                          {row.normal}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5 ${
                            fokusStatus === "stunting"
                              ? "rounded-lg bg-rose-50 text-rose-800"
                              : "text-rose-600"
                          }`}
                        >
                          {row.stunting}
                        </td>
                        <td
                          className={`px-3 py-3.5 text-xs font-semibold whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5 ${
                            fokusStatus === "wasting"
                              ? "rounded-lg bg-amber-50 text-amber-800"
                              : "text-amber-700"
                          }`}
                        >
                          {row.wasting}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5">
                          {row.underweight} / {row.overweight}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap print:border print:border-slate-300 print:px-2 print:py-1.5">
                          <span
                            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-semibold print:rounded-none print:border print:px-1.5 print:py-0.5 ${
                              row.statusVerifikasi === "Terverifikasi"
                                ? "bg-[#00A896]/10 text-[#008f80] print:border-slate-400 print:text-slate-800"
                                : "bg-amber-50 text-amber-700 print:border-slate-400 print:text-slate-800"
                            }`}
                          >
                            {row.statusVerifikasi}
                          </span>
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap print:hidden">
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