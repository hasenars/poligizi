"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { Calculator, Search, ShieldCheck, Trash2 } from "lucide-react";
import { SidebarAdmin } from "@/components/SidebarAdmin";
import type { StatusGizi } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface HasilKlasifikasiApi {
  zscore_tbu?: number | string | null;
  zscore_bbu?: number | string | null;
  zscore_bbtb?: number | string | null;
  status_gizi_ml?: string | null;
}

interface PenimbanganApi {
  id_penimbangan?: number | string;
  tanggal_pengukuran?: string | null;
  usia_bulan?: number | null;
  berat_badan_kg?: number | string | null;
  tinggi_badan_cm?: number | string | null;
  hasil_klasifikasi?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null;
}

interface OrangTuaApi {
  nama_ibu?: string | null;
  nama_ayah?: string | null;
}

interface BalitaApiItem {
  id_balita: number | string;
  nama_balita?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: string | null;
  posyandu_unit?: string | null;
  orang_tua?: OrangTuaApi | null;
  orangTua?: OrangTuaApi | null;
  penimbangan?: PenimbanganApi[] | null;
}

interface BalitaRowView {
  id: string;
  nama: string;
  jenisKelamin: string;
  posyandu: string;
  namaOrangTua: string;
  bbTerakhir: string | number | null;
  tbTerakhir: string | number | null;
  tglTimbangTerakhir: string;
  usiaBulanTerakhir: number | string | null;
  zscoreTbu: string | number | null;
  zscoreBbu: string | number | null;
  zscoreBbtb: string | number | null;
  statusGizi: StatusGizi;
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

function normalizeStatusGizi(raw?: string | null): StatusGizi {
  if (!raw) return "normal";
  const cleaned = raw.toLowerCase().trim();
  if (cleaned.includes("stunt")) return "stunting";
  if (cleaned.includes("wast")) return "wasting";
  if (cleaned.includes("under")) return "underweight";
  if (cleaned.includes("over")) return "overweight";
  return "normal";
}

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

function mapBalitaFromApi(item: BalitaApiItem): BalitaRowView {
  const listTimbang = Array.isArray(item.penimbangan) ? item.penimbangan : [];
  const latest =
    listTimbang.length > 0 ? listTimbang[listTimbang.length - 1] : null;

  const klasifikasiRaw = latest?.hasil_klasifikasi;
  const klasifikasi = Array.isArray(klasifikasiRaw)
    ? klasifikasiRaw[0]
    : klasifikasiRaw || null;

  const ortu = item.orang_tua || item.orangTua || null;
  const namaOrtu = ortu?.nama_ibu || ortu?.nama_ayah || "-";

  return {
    id: String(item.id_balita),
    nama: item.nama_balita || "Tanpa Nama",
    jenisKelamin: item.jenis_kelamin || "-",
    posyandu: (item.posyandu_unit || "").trim() || "Belum Terdaftar",
    namaOrangTua: namaOrtu,
    bbTerakhir: latest?.berat_badan_kg ?? null,
    tbTerakhir: latest?.tinggi_badan_cm ?? null,
    tglTimbangTerakhir: latest?.tanggal_pengukuran
      ? String(latest.tanggal_pengukuran).slice(0, 10)
      : "-",
    usiaBulanTerakhir: latest?.usia_bulan ?? null,
    zscoreTbu: klasifikasi?.zscore_tbu ?? null,
    zscoreBbu: klasifikasi?.zscore_bbu ?? null,
    zscoreBbtb: klasifikasi?.zscore_bbtb ?? null,
    statusGizi: normalizeStatusGizi(klasifikasi?.status_gizi_ml),
  };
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
  const [items, setItems] = useState<BalitaRowView[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [deletingId, setDeletingId] = useState<string | null>(null);

  const [pencarian, setPencarian] = useState("");
  const [filterPosyandu, setFilterPosyandu] = useState("Semua");
  const [filterStatus, setFilterStatus] = useState<"semua" | StatusGizi>(
    "semua"
  );

  // Kalkulator Z-Score cepat untuk pengujian admin
  const [umurBln, setUmurBln] = useState("24");
  const [bbInput, setBbInput] = useState("9.5");
  const [tbInput, setTbInput] = useState("77.5");

  const fetchBalita = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/balita`, {
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Gagal memuat data balita (HTTP ${res.status})`);
      }

      const json = await res.json();
      const rawList: BalitaApiItem[] = Array.isArray(json?.data)
        ? json.data
        : Array.isArray(json)
        ? json
        : [];

      setItems(rawList.map(mapBalitaFromApi));
    } catch (err) {
      setItems([]);
      setErrorMsg(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengambil data balita dari server."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchBalita();
  }, [fetchBalita]);

  const daftarPosyandu = useMemo(() => {
    return Array.from(
      new Set(items.map((row) => row.posyandu).filter(Boolean))
    );
  }, [items]);

  const hasilKalkulasi = useMemo(() => {
    const usia = Math.max(1, parseFloat(umurBln) || 1);
    const bb = parseFloat(bbInput) || 0;
    const tb = parseFloat(tbInput) || 0;
    const medianTb = 75 + usia * 0.45;
    const medianBb = 8.5 + usia * 0.16;

    const zscoreTbu = Number(((tb - medianTb) / 3.4).toFixed(2));
    const zscoreBbu = Number(((bb - medianBb) / 1.35).toFixed(2));
    const zscoreBbtb = Number(
      ((bb / Math.max(45, tb) - 0.125) / 0.014).toFixed(2)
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
        filterStatus === "semua" || item.statusGizi === filterStatus;
      const okQ =
        !q ||
        item.nama.toLowerCase().includes(q) ||
        item.namaOrangTua.toLowerCase().includes(q) ||
        item.posyandu.toLowerCase().includes(q);
      return okPos && okSt && okQ;
    });
  }, [items, pencarian, filterPosyandu, filterStatus]);

  async function handleDeleteBalita(row: BalitaRowView) {
    setDeletingId(row.id);
    setErrorMsg(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/balita/${row.id}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });

      if (!res.ok) {
        throw new Error(`Gagal menghapus data balita (HTTP ${res.status})`);
      }

      setItems((prev) => prev.filter((item) => item.id !== row.id));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menghapus data balita."
      );
    } finally {
      setDeletingId(null);
    }
  }

  return (
    <div className="min-h-screen overflow-x-clip bg-[#F8FAFC] text-slate-800">
      <SidebarAdmin />
      <main className="px-4 pt-4 pb-24 sm:px-6 lg:pl-[19rem] lg:pt-6 lg:pb-10">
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
                Data Balita Terpadu &amp; Evaluasi Z-Score
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Pusat data balita seluruh posyandu beserta riwayat pengukuran
                terbaru dan simulasi hitung Z-Score.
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
                    Kalkulator Z-Score &amp; Klasifikasi Cepat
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
            {errorMsg && (
              <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
                {errorMsg}
              </div>
            )}

            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  aria-label="Cari balita"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setPencarian(e.target.value)}
                  placeholder="Cari nama balita, orang tua, atau posyandu..."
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
                  {daftarPosyandu.map((pos) => (
                    <option key={pos} value={pos}>
                      {pos}
                    </option>
                  ))}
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
              <table className="w-full min-w-[760px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-3">Balita</th>
                    <th className="px-3 py-3">Posyandu / Ortu</th>
                    <th className="px-3 py-3">Pengukuran Terakhir</th>
                    <th className="px-3 py-3">Z-Score (TB/U · BB/U · BB/TB)</th>
                    <th className="px-3 py-3">Status Gizi</th>
                    <th className="py-3 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        className="py-8 text-center text-sm text-slate-500"
                        colSpan={6}
                      >
                        Memuat data balita dari server...
                      </td>
                    </tr>
                  ) : filtered.length === 0 ? (
                    <tr>
                      <td
                        className="py-8 text-center text-sm text-slate-500"
                        colSpan={6}
                      >
                        {items.length === 0
                          ? "Belum ada data balita tersimpan di database."
                          : "Tidak ada data balita yang sesuai dengan filter."}
                      </td>
                    </tr>
                  ) : (
                    filtered.map((item) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={item.id}
                      >
                        <td className="py-3.5 pr-3">
                          <p className="font-bold text-slate-900">
                            {item.nama}
                          </p>
                          <p className="text-xs text-slate-400">
                            JK: {item.jenisKelamin}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600">
                          <p className="font-semibold text-slate-800">
                            {item.posyandu}
                          </p>
                          <p>Ortu: {item.namaOrangTua}</p>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-xs font-semibold text-slate-800">
                          {item.bbTerakhir ?? "-"} kg ·{" "}
                          {item.tbTerakhir ?? "-"} cm
                          <span className="block text-[11px] font-normal text-slate-400">
                            {item.tglTimbangTerakhir}
                            {item.usiaBulanTerakhir !== null
                              ? ` (${item.usiaBulanTerakhir} bln)`
                              : ""}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5 text-xs text-slate-600">
                          {item.zscoreTbu ?? "-"} · {item.zscoreBbu ?? "-"} ·{" "}
                          {item.zscoreBbtb ?? "-"}
                        </td>
                        <td className="whitespace-nowrap px-3 py-3.5">
                          <StatusGiziBadge status={item.statusGizi} />
                        </td>
                        <td className="whitespace-nowrap py-3.5 pl-3 text-right">
                          <button
                            aria-label={`Hapus ${item.nama}`}
                            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                            disabled={deletingId === item.id}
                            onClick={() => handleDeleteBalita(item)}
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
      </main>
    </div>
  );
}