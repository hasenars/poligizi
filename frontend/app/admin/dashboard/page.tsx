"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  Baby,
  Bell,
  Building2,
  CheckCircle2,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { SidebarAdmin } from "@/components/SidebarAdmin";
import type { StatusGizi } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface RekapPosyandu {
  posyandu: string;
  totalBalita: number;
  normal: number;
  stunting: number;
  wasting: number;
  underweight: number;
  overweight: number;
}

const fallbackDataPosyandu: RekapPosyandu[] = [
  {
    posyandu: "Posyandu Mawar 04",
    totalBalita: 96,
    normal: 83,
    stunting: 5,
    wasting: 3,
    underweight: 3,
    overweight: 2,
  },
  {
    posyandu: "Posyandu Melati 02",
    totalBalita: 78,
    normal: 67,
    stunting: 4,
    wasting: 3,
    underweight: 2,
    overweight: 2,
  },
  {
    posyandu: "Posyandu Anggrek 01",
    totalBalita: 74,
    normal: 64,
    stunting: 3,
    wasting: 3,
    underweight: 3,
    overweight: 1,
  },
];

function normalizeStatusKey(raw?: string): StatusGizi | null {
  if (!raw) return null;
  const cleaned = raw.toLowerCase().trim();
  if (cleaned === "normal") return "normal";
  if (cleaned.includes("stunt")) return "stunting";
  if (cleaned.includes("wast")) return "wasting";
  if (cleaned.includes("under")) return "underweight";
  if (cleaned.includes("over")) return "overweight";
  return null;
}

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("poligizi_admin_token") ||
    localStorage.getItem("poligizi_kader_token") ||
    localStorage.getItem("poligizi_auth_token") ||
    ""
  );
}

export default function AdminDashboardPage() {
  const [filterPosyandu, setFilterPosyandu] = useState<string>("Semua");
  const [dataPosyandu, setDataPosyandu] =
    useState<RekapPosyandu[]>(fallbackDataPosyandu);
  const [apiSebaran, setApiSebaran] = useState<Record<string, number> | null>(
    null
  );
  const [totalBalitaApi, setTotalBalitaApi] = useState<number | null>(null);

  useEffect(() => {
    let active = true;

    async function loadAdminDashboard() {
      const token = getAuthToken();
      const headers: HeadersInit = {
        Accept: "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
      };

      try {
        const [dashRes, balitaRes] = await Promise.allSettled([
          fetch(`${API_BASE_URL}/admin/dashboard`, { headers }),
          fetch(`${API_BASE_URL}/balita`, { headers }),
        ]);

        if (!active) return;

        let rekapMap = new Map<string, RekapPosyandu>();

        if (balitaRes.status === "fulfilled" && balitaRes.value.ok) {
          const balitaJson = await balitaRes.value.json();
          const listBalita = Array.isArray(balitaJson?.data)
            ? balitaJson.data
            : Array.isArray(balitaJson)
            ? balitaJson
            : [];

          for (const item of listBalita) {
            const unitName = String(
              item?.posyandu_unit || item?.posyandu || ""
            ).trim();
            if (!unitName) continue;

            if (!rekapMap.has(unitName)) {
              rekapMap.set(unitName, {
                posyandu: unitName,
                totalBalita: 0,
                normal: 0,
                stunting: 0,
                wasting: 0,
                underweight: 0,
                overweight: 0,
              });
            }

            const row = rekapMap.get(unitName)!;
            row.totalBalita += 1;

            const latestPenimbangan = Array.isArray(item?.penimbangan)
              ? item.penimbangan[item.penimbangan.length - 1]
              : item?.penimbangan_terbaru || null;

            const rawStatus =
              latestPenimbangan?.hasil_klasifikasi?.status_gizi_ml ||
              item?.status_gizi_ml ||
              item?.status_gizi ||
              "normal";

            const st = normalizeStatusKey(String(rawStatus));
            if (st === "normal") row.normal += 1;
            else if (st === "stunting") row.stunting += 1;
            else if (st === "wasting") row.wasting += 1;
            else if (st === "underweight") row.underweight += 1;
            else if (st === "overweight") row.overweight += 1;
          }
        }

        if (dashRes.status === "fulfilled" && dashRes.value.ok) {
          const dashJson = await dashRes.value.json();
          const d = dashJson?.data || {};

          if (typeof d.total_balita === "number") {
            setTotalBalitaApi(d.total_balita);
          }

          if (d.sebaran_status_gizi && typeof d.sebaran_status_gizi === "object") {
            setApiSebaran(d.sebaran_status_gizi);
          }

          if (Array.isArray(d.rekap_posyandu) && d.rekap_posyandu.length > 0) {
            rekapMap = new Map<string, RekapPosyandu>();
            for (const r of d.rekap_posyandu) {
              const name = String(r.posyandu || r.posyandu_unit || "").trim();
              if (!name) continue;
              rekapMap.set(name, {
                posyandu: name,
                totalBalita: Number(r.total_balita ?? r.totalBalita ?? 0),
                normal: Number(r.normal ?? 0),
                stunting: Number(r.stunting ?? 0),
                wasting: Number(r.wasting ?? 0),
                underweight: Number(r.underweight ?? 0),
                overweight: Number(r.overweight ?? 0),
              });
            }
          }
        }

        if (rekapMap.size > 0) {
          setDataPosyandu(Array.from(rekapMap.values()));
        }
      } catch {
        // Tetap gunakan data fallback bila jaringan/API belum aktif
      }
    }

    loadAdminDashboard();
    return () => {
      active = false;
    };
  }, []);

  const daftarUnitPosyandu = useMemo(() => {
    const unique = Array.from(
      new Set(dataPosyandu.map((item) => item.posyandu.trim()).filter(Boolean))
    );
    return unique;
  }, [dataPosyandu]);

  const posyanduTampil = useMemo(() => {
    if (filterPosyandu === "Semua") return dataPosyandu;
    return dataPosyandu.filter((item) => item.posyandu === filterPosyandu);
  }, [dataPosyandu, filterPosyandu]);

  const totalBalita = useMemo(() => {
    const sumFromPosyandu = posyanduTampil.reduce(
      (acc, item) => acc + item.totalBalita,
      0
    );
    if (filterPosyandu === "Semua" && sumFromPosyandu === 0 && totalBalitaApi !== null) {
      return totalBalitaApi;
    }
    return sumFromPosyandu;
  }, [posyanduTampil, filterPosyandu, totalBalitaApi]);

  const totalNormal = posyanduTampil.reduce(
    (acc, item) => acc + item.normal,
    0
  );
  const totalStunting = posyanduTampil.reduce(
    (acc, item) => acc + item.stunting,
    0
  );
  const totalWasting = posyanduTampil.reduce(
    (acc, item) => acc + item.wasting,
    0
  );
  const totalUnderweight = posyanduTampil.reduce(
    (acc, item) => acc + item.underweight,
    0
  );
  const totalOverweight = posyanduTampil.reduce(
    (acc, item) => acc + item.overweight,
    0
  );
  const totalPerluAtensi = totalStunting + totalWasting + totalUnderweight;

  const prevalensiStunting =
    totalBalita > 0 ? ((totalStunting / totalBalita) * 100).toFixed(1) : "0.0";

  const sebaranStatusGizi = useMemo(() => {
    const isFiltered = filterPosyandu !== "Semua";
    const counts: Record<StatusGizi, number> = {
      normal:
        !isFiltered && apiSebaran?.normal !== undefined
          ? Number(apiSebaran.normal)
          : totalNormal,
      stunting:
        !isFiltered && apiSebaran?.stunting !== undefined
          ? Number(apiSebaran.stunting)
          : totalStunting,
      wasting:
        !isFiltered && apiSebaran?.wasting !== undefined
          ? Number(apiSebaran.wasting)
          : totalWasting,
      underweight:
        !isFiltered && apiSebaran?.underweight !== undefined
          ? Number(apiSebaran.underweight)
          : totalUnderweight,
      overweight:
        !isFiltered && apiSebaran?.overweight !== undefined
          ? Number(apiSebaran.overweight)
          : totalOverweight,
    };

    const denom = totalBalita > 0 ? totalBalita : 1;

    return [
      {
        status: "normal" as StatusGizi,
        label: "Normal",
        jumlah: counts.normal,
        persen: Number(((counts.normal / denom) * 100).toFixed(1)),
        barClass: "bg-[#00A896]",
        badgeClass: "bg-[#00A896]/10 text-[#008f80]",
      },
      {
        status: "stunting" as StatusGizi,
        label: "Stunting",
        jumlah: counts.stunting,
        persen: Number(((counts.stunting / denom) * 100).toFixed(1)),
        barClass: "bg-rose-500",
        badgeClass: "bg-rose-50 text-rose-700",
      },
      {
        status: "wasting" as StatusGizi,
        label: "Wasting",
        jumlah: counts.wasting,
        persen: Number(((counts.wasting / denom) * 100).toFixed(1)),
        barClass: "bg-amber-400",
        badgeClass: "bg-amber-50 text-amber-700",
      },
      {
        status: "underweight" as StatusGizi,
        label: "Underweight",
        jumlah: counts.underweight,
        persen: Number(((counts.underweight / denom) * 100).toFixed(1)),
        barClass: "bg-orange-400",
        badgeClass: "bg-orange-50 text-orange-700",
      },
      {
        status: "overweight" as StatusGizi,
        label: "Overweight",
        jumlah: counts.overweight,
        persen: Number(((counts.overweight / denom) * 100).toFixed(1)),
        barClass: "bg-teal-600",
        badgeClass: "bg-teal-50 text-teal-700",
      },
    ];
  }, [
    filterPosyandu,
    apiSebaran,
    totalBalita,
    totalNormal,
    totalStunting,
    totalWasting,
    totalUnderweight,
    totalOverweight,
  ]);

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarAdmin />

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-72 lg:pt-7 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          {/* Top Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="font-semibold text-[#008f80]">
                PoliGizi Admin
              </span>
              <span>/</span>
              <span>Analisis Wilayah</span>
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
                <ShieldCheck className="h-3.5 w-3.5" />
                <span>Nakes / Admin</span>
              </span>
            </div>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Dashboard Monitoring Gizi Se-Wilayah
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Pantau sebaran status gizi balita lintas posyandu, prevalensi
                stunting, dan aturan deteksi otomatis.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <select
                aria-label="Filter wilayah posyandu"
                className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none sm:w-auto"
                onChange={(e) => setFilterPosyandu(e.target.value)}
                value={filterPosyandu}
              >
                <option value="Semua">
                  Semua Posyandu ({daftarUnitPosyandu.length} Unit)
                </option>
                {daftarUnitPosyandu.map((unit) => (
                  <option key={unit} value={unit}>
                    {unit}
                  </option>
                ))}
              </select>

              <Link
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                href="/admin/rule-engine"
              >
                <Sliders className="h-4 w-4 shrink-0" />
                <span>Atur Rule Engine</span>
              </Link>
            </div>
          </div>

          {/* Kartu Statistik Makro */}
          <section
            aria-label="Ringkasan statistik gizi wilayah"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Baby className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  {filterPosyandu === "Semua" ? "Lintas Posyandu" : "Terfilter"}
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Total Balita Terpantau
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {totalBalita}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Data terintegrasi dari posyandu binaan
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  {totalBalita > 0
                    ? `${((totalNormal / totalBalita) * 100).toFixed(1)}%`
                    : "0%"}
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Status Gizi Normal
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {totalNormal}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Sesuai ambang pertumbuhan normal
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                  <AlertTriangle className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
                  {prevalensiStunting}% Prevalensi
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Kasus Stunting
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {totalStunting}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Perlu pemantauan Z-Score TB/U rutin
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Activity className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
                  Intervensi
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Perlu Tindak Lanjut Gizi
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  {totalPerluAtensi}
                </span>
                <span className="text-xs font-medium text-slate-500">Anak</span>
              </div>
              <p className="mt-2 truncate text-xs text-slate-500">
                Stunting, wasting & underweight
              </p>
            </div>
          </section>

          {/* Grid Utama: Sebaran StatusGizi & Rekap Per Posyandu */}
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 xl:col-span-5">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Sebaran Kategori StatusGizi
                </h2>
                <p className="text-xs text-slate-500">
                  Distribusi klasifikasi gizi pada populasi terpantau
                </p>
              </div>

              <div className="mt-5 space-y-4">
                {sebaranStatusGizi.map((item) => (
                  <div key={item.status}>
                    <div className="mb-1.5 flex items-center justify-between gap-2 text-xs">
                      <span className="font-semibold text-slate-700">
                        {item.label}
                      </span>
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-slate-900">
                          {item.jumlah} anak
                        </span>
                        <span
                          className={`rounded-full px-2 py-0.5 text-[11px] font-semibold ${item.badgeClass}`}
                        >
                          {item.persen}%
                        </span>
                      </div>
                    </div>
                    <div className="h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                      <div
                        className={`h-full rounded-full ${item.barClass}`}
                        style={{
                          width: `${Math.min(item.persen * 1.15, 100)}%`,
                        }}
                      />
                    </div>
                  </div>
                ))}
              </div>

              <div className="mt-6 flex flex-wrap gap-2 border-t border-slate-100 pt-4">
                <Link
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
                  href="/admin/data-balita"
                >
                  <span>Data Balita</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
                <Link
                  className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-[#00A896]/10 px-3.5 py-2 text-xs font-semibold text-[#008f80] transition hover:bg-[#00A896]/20"
                  href="/admin/laporan"
                >
                  <span>Buat Laporan</span>
                  <ArrowUpRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            </section>

            <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 xl:col-span-7">
              <div className="flex items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Rekapitulasi per Posyandu
                  </h2>
                  <p className="text-xs text-slate-500">
                    Perbandingan jumlah balita dan kasus gizi lintas unit layanan
                  </p>
                </div>
                <Building2 className="h-5 w-5 text-[#008f80]" />
              </div>

              <div className="mt-4 w-full overflow-x-auto">
                <table className="w-full min-w-[600px] text-left text-sm">
                  <thead>
                    <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      <th className="py-3 pr-3">Posyandu</th>
                      <th className="px-3 py-3">Total</th>
                      <th className="px-3 py-3">Normal</th>
                      <th className="px-3 py-3">Stunting</th>
                      <th className="px-3 py-3">Wasting</th>
                      <th className="py-3 pl-3 text-right">Under/Over</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {posyanduTampil.map((row) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={row.posyandu}
                      >
                        <td className="py-3.5 pr-3 font-bold text-slate-900 whitespace-nowrap">
                          {row.posyandu}
                        </td>
                        <td className="px-3 py-3.5 text-xs font-bold text-slate-800 whitespace-nowrap">
                          {row.totalBalita}
                        </td>
                        <td className="px-3 py-3.5 text-xs font-semibold text-[#008f80] whitespace-nowrap">
                          {row.normal}
                        </td>
                        <td className="px-3 py-3.5 text-xs font-semibold text-rose-600 whitespace-nowrap">
                          {row.stunting}
                        </td>
                        <td className="px-3 py-3.5 text-xs font-semibold text-amber-700 whitespace-nowrap">
                          {row.wasting}
                        </td>
                        <td className="py-3.5 pl-3 text-right text-xs text-slate-600 whitespace-nowrap">
                          {row.underweight} / {row.overweight}
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </section>
          </div>
        </div>
      </main>
    </div>
  );
}