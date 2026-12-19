"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Baby,
  CalendarDays,
  CheckCircle2,
  Loader2,
  Scale,
  UserCheck,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";
import { NotificationBell } from "@/components/NotificationBell";
import type { StatusGizi } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface HasilKlasifikasiApi {
  status_gizi_ml?: string | null;
}

interface PenimbanganApi {
  id_penimbangan?: number | string;
  tanggal_pengukuran?: string | null;
  usia_bulan?: number | null;
  berat_badan_kg?: number | string | null;
  tinggi_badan_cm?: number | string | null;
  lingkar_lengan_lila_cm?: number | string | null;
  hasil_klasifikasi?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null;
}

interface BalitaApiRecord {
  id_balita: number | string;
  nik_balita?: string | null;
  nama_balita?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: "L" | "P" | string | null;
  posyandu_unit?: string | null;
  orang_tua?: {
    alamat_rumah?: string | null;
  } | null;
  penimbangan?: PenimbanganApi[] | null;
}

interface JadwalApiRecord {
  id_jadwal: number | string;
  posyandu_unit?: string | null;
  judul?: string | null;
  tanggal_kegiatan?: string | null;
  waktu?: string | null;
  lokasi?: string | null;
  status?: string | null;
}

interface PenimbanganRow {
  id: string;
  nama: string;
  usia: string;
  tglTimbang: string;
  bb: string;
  tb: string;
  lila: string;
  status: StatusGizi;
  posyandu: string;
}

function getKaderToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("poligizi_kader_token") ||
    localStorage.getItem("poligizi_token") ||
    localStorage.getItem("poligizi_auth_token") ||
    ""
  );
}

function normalizeStatus(raw?: string | null): StatusGizi {
  const s = (raw || "").toLowerCase().trim();
  if (s.includes("stunt")) return "stunting";
  if (s.includes("wast")) return "wasting";
  if (s.includes("under")) return "underweight";
  if (s.includes("over")) return "overweight";
  return "normal";
}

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
  const [balitaList, setBalitaList] = useState<BalitaApiRecord[]>([]);
  const [jadwalTerdekat, setJadwalTerdekat] =
    useState<JadwalApiRecord | null>(null);
  const [unitAktif, setUnitAktif] = useState<string>("Posyandu Mawar RW 02");
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const loadDashboard = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const token = getKaderToken();
    const headers: HeadersInit = {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    try {
      const [balitaRes, jadwalRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/balita`, { headers }),
        fetch(`${API_BASE_URL}/jadwal-posyandu`, { headers }),
      ]);

      let rowsBalita: BalitaApiRecord[] = [];
      if (balitaRes.status === "fulfilled" && balitaRes.value.ok) {
        const bJson = await balitaRes.value.json();
        rowsBalita = Array.isArray(bJson?.data) ? bJson.data : [];
        setBalitaList(rowsBalita);
        const firstUnit = rowsBalita[0]?.posyandu_unit?.trim();
        if (firstUnit) setUnitAktif(firstUnit);
      } else {
        setBalitaList([]);
        setErrorMsg("Gagal memuat data balita dari server.");
      }

      if (jadwalRes.status === "fulfilled" && jadwalRes.value.ok) {
        const jJson = await jadwalRes.value.json();
        const jadwals: JadwalApiRecord[] = Array.isArray(jJson?.data)
          ? jJson.data
          : [];
        const upcoming =
          jadwals.find((j) => j.status !== "Selesai") ?? jadwals[0] ?? null;
        setJadwalTerdekat(upcoming);
        if (rowsBalita.length === 0 && upcoming?.posyandu_unit?.trim()) {
          setUnitAktif(upcoming.posyandu_unit.trim());
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal terhubung ke server API."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadDashboard();
  }, [loadDashboard]);

  const penimbanganRows = useMemo<PenimbanganRow[]>(() => {
    const mapped: PenimbanganRow[] = [];
    for (const b of balitaList) {
      const listTimbang = Array.isArray(b.penimbangan) ? b.penimbangan : [];
      if (listTimbang.length === 0) continue;
      const latest = listTimbang[listTimbang.length - 1];
      const klasRaw = latest?.hasil_klasifikasi;
      const klas = Array.isArray(klasRaw) ? klasRaw[0] : klasRaw || null;
      const status = normalizeStatus(klas?.status_gizi_ml);

      mapped.push({
        id: `${b.id_balita}-${latest?.id_penimbangan ?? "latest"}`,
        nama: b.nama_balita || "Tanpa Nama",
        usia: `${latest?.usia_bulan ?? 0} bln`,
        tglTimbang: latest?.tanggal_pengukuran
          ? String(latest.tanggal_pengukuran).slice(0, 10)
          : "-",
        bb: `${Number(latest?.berat_badan_kg ?? 0).toFixed(2)} kg`,
        tb: `${Number(latest?.tinggi_badan_cm ?? 0).toFixed(1)} cm`,
        lila: `${Number(latest?.lingkar_lengan_lila_cm ?? 0).toFixed(1)} cm`,
        status,
        posyandu: b.posyandu_unit || unitAktif,
      });
    }
    return mapped.slice(0, 10);
  }, [balitaList, unitAktif]);

  const totalTerdaftar = balitaList.length;
  const sudahDitimbang = balitaList.filter(
    (b) => Array.isArray(b.penimbangan) && b.penimbangan.length > 0
  ).length;
  const perluAtensi = useMemo(() => {
    let count = 0;
    for (const b of balitaList) {
      const listTimbang = Array.isArray(b.penimbangan) ? b.penimbangan : [];
      if (listTimbang.length === 0) continue;
      const latest = listTimbang[listTimbang.length - 1];
      const klasRaw = latest?.hasil_klasifikasi;
      const klas = Array.isArray(klasRaw) ? klasRaw[0] : klasRaw || null;
      if (normalizeStatus(klas?.status_gizi_ml) !== "normal") {
        count += 1;
      }
    }
    return count;
  }, [balitaList]);

  const dataTampil =
    filterStatus === "semua"
      ? penimbanganRows
      : penimbanganRows.filter((item) => item.status === filterStatus);

  const persenDitimbang =
    totalTerdaftar > 0 ? Math.round((sudahDitimbang / totalTerdaftar) * 100) : 0;

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="w-full min-w-0 px-4 pt-5 pb-28 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-12">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="font-semibold text-[#008f80]">
                PoliGizi Kader
              </span>
              <span>/</span>
              <span>{unitAktif}</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Dashboard</span>
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell role="kader" unitFilter={unitAktif} />
              <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                <UserCheck className="h-3.5 w-3.5" />
                <span>Kader Posyandu</span>
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Dashboard Operasional Posyandu
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Ringkasan balita terdaftar, capaian penimbangan, dan jadwal
                kegiatan posyandu dari database.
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

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          <section
            aria-label="Ringkasan kegiatan posyandu"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <Link
              className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs transition hover:border-[#00A896]/40"
              href="/kader/data-balita"
            >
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
                {unitAktif}
              </p>
            </Link>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  {persenDitimbang}%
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
                Memiliki riwayat pengukuran
              </p>
            </div>

            <Link
              className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs transition hover:border-amber-300"
              href="/kader/data-balita?filter=intervensi"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  Klik Lihat Daftar
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Perlu Perhatian Gizi
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {perluAtensi}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Status selain normal (intervensi)
              </p>
            </Link>

            <Link
              className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs transition hover:border-[#00A896]/40"
              href="/kader/jadwal"
            >
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Activity className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  {jadwalTerdekat?.status || "Jadwal"}
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Posyandu Berikutnya
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-lg font-bold text-slate-900 sm:text-xl">
                  {jadwalTerdekat?.tanggal_kegiatan || "Belum ada"}
                </span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                {jadwalTerdekat
                  ? `${jadwalTerdekat.lokasi || unitAktif} · ${jadwalTerdekat.waktu || ""}`
                  : "Atur di menu Jadwal"}
              </p>
            </Link>
          </section>

          <section className="min-w-0 space-y-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Penimbangan Terbaru
                </h2>
                <p className="text-xs text-slate-500">
                  Hasil pengukuran antropometri balita terbaru dari database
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

            {loading ? (
              <div className="flex items-center justify-center gap-2 py-10 text-sm text-slate-500">
                <Loader2 className="h-5 w-5 animate-spin text-[#008f80]" />
                <span>Memuat penimbangan terbaru...</span>
              </div>
            ) : dataTampil.length === 0 ? (
              <div className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                Belum ada data penimbangan untuk filter ini.
              </div>
            ) : (
              <>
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
                            {item.usia} · {item.posyandu} · {item.tglTimbang}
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

                <div className="hidden w-full overflow-x-auto lg:block">
                  <table className="w-full min-w-[680px] text-left text-sm">
                    <thead>
                      <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        <th className="py-3 pr-3">Nama Balita</th>
                        <th className="px-3 py-3">Usia &amp; Unit</th>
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
                            {item.usia} · {item.posyandu}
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
              </>
            )}
          </section>
        </div>
      </main>
    </div>
  );
}