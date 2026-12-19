"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Baby,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  ClipboardList,
  Info,
  Loader2,
  Ruler,
  Scale,
  Sparkles,
} from "lucide-react";
import SidebarOrangTua from "@/components/SidebarOrangTua";
import { NotificationBell } from "@/components/NotificationBell";
import type { StatusGizi, User } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

type IndicatorId = "bbu" | "tbu" | "bbtb";

interface AturanRekomendasiApi {
  teks_edukasi_gizi?: string;
  teks_pmt_lokal?: string;
  tindak_lanjut_rujukan?: string;
}

interface RekomendasiBalitaApi {
  id_rekomendasi?: number;
  detail_saran_tindak_lanjut?: string;
  aturan_rekomendasi?: AturanRekomendasiApi;
}

interface HasilKlasifikasiApi {
  id_hasil?: number;
  zscore_bbu?: number | null;
  zscore_tbu?: number | null;
  zscore_bbtb?: number | null;
  status_gizi_ml?: string;
  catatan_petugas?: string | null;
  rekomendasi_balita?: RekomendasiBalitaApi[];
}

interface PenimbanganApi {
  id_penimbangan: number;
  id_balita: number;
  tanggal_pengukuran: string;
  usia_bulan: number;
  berat_badan_kg: number;
  tinggi_badan_cm: number;
  lingkar_kepala_lk_cm?: number | null;
  lingkar_lengan_lila_cm?: number | null;
  catatan_petugas?: string | null;
  hasil_klasifikasi?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null;
}

interface BalitaDashboardApi {
  id_balita: number;
  nik_balita: string;
  nama_balita: string;
  tanggal_lahir: string;
  jenis_kelamin: "L" | "P";
  posyandu_unit?: string;
  penimbangan?: PenimbanganApi[];
}

interface SegmenRekomendasi {
  label: string | null;
  teks: string;
  badgeClass: string;
}

interface KartuRekomendasiTerurai {
  tagHeader: string | null;
  segmen: SegmenRekomendasi[];
  rujukanKia: string | null;
}

interface RiwayatItem {
  id: string;
  tanggalLabel: string;
  usiaBulan: number;
  bb: number;
  tb: number;
  lk: number | null;
  lila: number | null;
  zscoreBbu: number | null;
  zscoreTbu: number | null;
  zscoreBbtb: number | null;
  statusGizi: StatusGizi;
  rekomendasiCards: KartuRekomendasiTerurai[];
  fallbackText: string;
}

interface IndicatorOption {
  id: IndicatorId;
  label: string;
  shortLabel: string;
  zScoreKey: "zscoreBbu" | "zscoreTbu" | "zscoreBbtb";
  valueKey: "bb" | "tb";
  unit: "kg" | "cm";
  icon: typeof Scale;
}

const indicators: IndicatorOption[] = [
  {
    id: "bbu",
    label: "Berat Badan menurut Umur (BB/U)",
    shortLabel: "BB/U",
    zScoreKey: "zscoreBbu",
    valueKey: "bb",
    unit: "kg",
    icon: Scale,
  },
  {
    id: "tbu",
    label: "Tinggi Badan menurut Umur (TB/U)",
    shortLabel: "TB/U",
    zScoreKey: "zscoreTbu",
    valueKey: "tb",
    unit: "cm",
    icon: Ruler,
  },
  {
    id: "bbtb",
    label: "Berat Badan menurut Tinggi Badan (BB/TB)",
    shortLabel: "BB/TB",
    zScoreKey: "zscoreBbtb",
    valueKey: "bb",
    unit: "kg",
    icon: Baby,
  },
];

const statusStyles: Record<StatusGizi, string> = {
  normal: "border-teal-200 bg-teal-50 text-teal-700",
  stunting: "border-red-200 bg-red-50 text-red-700",
  wasting: "border-orange-200 bg-orange-50 text-orange-700",
  underweight: "border-amber-200 bg-amber-50 text-amber-700",
  overweight: "border-purple-200 bg-purple-50 text-purple-700",
};

const statusLabels: Record<StatusGizi, string> = {
  normal: "Gizi baik",
  stunting: "Perlu perhatian TB/U",
  wasting: "Perlu perhatian BB/TB",
  underweight: "Berat badan kurang",
  overweight: "Berat badan berlebih",
};

const chart = {
  left: 58,
  right: 716,
  top: 24,
  bottom: 276,
  minScore: -4,
  maxScore: 4,
};

function getY(score: number) {
  return (
    chart.top +
    ((chart.maxScore - score) / (chart.maxScore - chart.minScore)) *
      (chart.bottom - chart.top)
  );
}

function formatScore(score: number | null | undefined) {
  if (score === null || score === undefined) return "Belum tersedia";
  return `${score > 0 ? "+" : ""}${score.toFixed(1)}`;
}

function formatTanggalIndo(tanggal?: string): string {
  if (!tanggal) return "Tanggal tidak tercatat";
  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return tanggal;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function normalizeStatusGizi(raw?: string): StatusGizi {
  const s = (raw || "").toLowerCase();
  if (s === "stunting") return "stunting";
  if (s === "wasting") return "wasting";
  if (s === "underweight") return "underweight";
  if (s === "overweight") return "overweight";
  return "normal";
}

function ekstrakKlasifikasi(
  raw?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null
): HasilKlasifikasiApi | null {
  if (!raw) return null;
  if (Array.isArray(raw)) return raw[0] ?? null;
  return raw;
}

function gayaBadgeLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("pemantauan")) return "bg-sky-100 text-sky-800";
  if (lower.includes("tindak lanjut") || lower.includes("rujukan")) {
    return "bg-amber-100 text-amber-900";
  }
  if (lower.includes("usia")) return "bg-indigo-100 text-indigo-800";
  return "bg-emerald-100 text-emerald-800";
}

function parseDetailRekomendasi(detail?: string): KartuRekomendasiTerurai {
  if (!detail) {
    return { tagHeader: null, segmen: [], rujukanKia: null };
  }

  let bersih = detail.trim();
  let tagHeader: string | null = null;

  const headerMatch = bersih.match(/^\[([^\]]+)\]\s*/);
  if (headerMatch) {
    tagHeader = headerMatch[1].trim();
    bersih = bersih.slice(headerMatch[0].length).trim();
  }

  let rujukanKia: string | null = null;
  const kiaMatch = bersih.match(/\(\s*(?:Acuan:\s*)?(Buku KIA[^)]+)\)/i);
  if (kiaMatch) {
    rujukanKia = kiaMatch[1].trim();
    bersih = bersih.replace(kiaMatch[0], "").replace(/\s{2,}/g, " ").trim();
  }

  const potongan = bersih
    .split(/\s*\|\s*/)
    .map((item) => item.trim())
    .filter(Boolean);

  const segmen: SegmenRekomendasi[] = potongan.map((bagian) => {
    const awalanMatch = bagian.match(
      /^(Pemantauan|Tindak Lanjut|Usia\s+\d+(?:-\d+)?\s+Bulan)\s*:\s*(.+)$/i
    );
    if (awalanMatch) {
      const label = awalanMatch[1].trim();
      return {
        label,
        teks: awalanMatch[2].trim(),
        badgeClass: gayaBadgeLabel(label),
      };
    }

    return {
      label: null,
      teks: bagian,
      badgeClass: "bg-slate-100 text-slate-700",
    };
  });

  return { tagHeader, segmen, rujukanKia };
}

function mapPenimbanganKeRiwayat(item: PenimbanganApi): RiwayatItem {
  const klas = ekstrakKlasifikasi(item.hasil_klasifikasi);
  const rekList = klas?.rekomendasi_balita ?? [];

  const rekomendasiCards: KartuRekomendasiTerurai[] = rekList
    .map(
      (r) =>
        r.detail_saran_tindak_lanjut || r.aturan_rekomendasi?.teks_edukasi_gizi
    )
    .filter((txt): txt is string => Boolean(txt && txt.trim()))
    .map((txt) => parseDetailRekomendasi(txt));

  return {
    id: String(item.id_penimbangan),
    tanggalLabel: formatTanggalIndo(item.tanggal_pengukuran),
    usiaBulan: item.usia_bulan,
    bb: Number(item.berat_badan_kg),
    tb: Number(item.tinggi_badan_cm),
    lk:
      item.lingkar_kepala_lk_cm != null
        ? Number(item.lingkar_kepala_lk_cm)
        : null,
    lila:
      item.lingkar_lengan_lila_cm != null
        ? Number(item.lingkar_lengan_lila_cm)
        : null,
    zscoreBbu: klas?.zscore_bbu != null ? Number(klas.zscore_bbu) : null,
    zscoreTbu: klas?.zscore_tbu != null ? Number(klas.zscore_tbu) : null,
    zscoreBbtb: klas?.zscore_bbtb != null ? Number(klas.zscore_bbtb) : null,
    statusGizi: normalizeStatusGizi(klas?.status_gizi_ml),
    rekomendasiCards,
    fallbackText:
      klas?.catatan_petugas ||
      item.catatan_petugas ||
      "Lanjutkan pemantauan pertumbuhan secara rutin di Posyandu.",
  };
}

function GrowthChart({
  measurements,
  indicator,
  selectedMeasurementId,
  onSelect,
}: {
  measurements: RiwayatItem[];
  indicator: IndicatorOption;
  selectedMeasurementId: string;
  onSelect: (id: string) => void;
}) {
  const points = measurements.map((measurement, index) => {
    const rawScore = measurement[indicator.zScoreKey];
    const zScore = rawScore ?? 0;
    const x =
      measurements.length === 1
        ? (chart.left + chart.right) / 2
        : chart.left +
          (index / (measurements.length - 1)) * (chart.right - chart.left);

    return {
      measurement,
      x,
      y: getY(Math.max(chart.minScore, Math.min(chart.maxScore, zScore))),
      zScore,
      hasRealZScore: rawScore !== null && rawScore !== undefined,
    };
  });

  const linePath = points
    .map(({ x, y }, index) => `${index === 0 ? "M" : "L"} ${x} ${y}`)
    .join(" ");

  const selectedPoint =
    points.find(
      ({ measurement }) => measurement.id === selectedMeasurementId
    ) ?? points[points.length - 1];

  const scoreLines = [-3, -2, 0, 2, 3];
  const bands = [
    { from: 4, to: 3, color: "#fee2e2" },
    { from: 3, to: 2, color: "#fef3c7" },
    { from: 2, to: -2, color: "#ccfbf1" },
    { from: -2, to: -3, color: "#fef3c7" },
    { from: -3, to: -4, color: "#fee2e2" },
  ];

  return (
    <div>
      <div className="overflow-x-auto">
        <svg
          aria-label={`Grafik ${indicator.label} berdasarkan skor Z per umur`}
          className="h-auto w-full min-w-[560px]"
          role="group"
          viewBox="0 0 760 330"
        >
          {bands.map(({ from, to, color }) => (
            <rect
              fill={color}
              height={Math.abs(getY(from) - getY(to))}
              key={`${from}-${to}`}
              opacity="0.72"
              width={chart.right - chart.left}
              x={chart.left}
              y={Math.min(getY(from), getY(to))}
            />
          ))}

          {scoreLines.map((score) => (
            <g key={score}>
              <line
                stroke={score === 0 ? "#94a3b8" : "#cbd5e1"}
                strokeDasharray={score === 0 ? undefined : "4 5"}
                strokeWidth={score === 0 ? 1.5 : 1}
                x1={chart.left}
                x2={chart.right}
                y1={getY(score)}
                y2={getY(score)}
              />
              <text
                fill="#64748b"
                fontSize="11"
                textAnchor="end"
                x={chart.left - 10}
                y={getY(score) + 4}
              >
                {score > 0 ? `+${score}` : score} SD
              </text>
            </g>
          ))}

          {points.map(({ x, measurement }) => (
            <text
              fill="#64748b"
              fontSize="11"
              key={measurement.id}
              textAnchor="middle"
              x={x}
              y={chart.bottom + 25}
            >
              {measurement.usiaBulan} bln
            </text>
          ))}

          <text
            fill="#475569"
            fontSize="11"
            fontWeight="600"
            textAnchor="middle"
            transform={`rotate(-90 14 ${(chart.top + chart.bottom) / 2})`}
            x="14"
            y={(chart.top + chart.bottom) / 2}
          >
            Skor Z
          </text>

          <path
            d={linePath}
            fill="none"
            stroke="#008f80"
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeWidth="3"
          />

          {points.map(({ x, y, measurement, zScore, hasRealZScore }) => {
            const isSelected = measurement.id === selectedPoint?.measurement.id;
            const nilaiUkur = `${measurement[indicator.valueKey].toFixed(1)} ${indicator.unit}`;

            return (
              <g key={measurement.id}>
                <circle
                  aria-label={`${measurement.usiaBulan} bulan, ${nilaiUkur}, Z-score ${
                    hasRealZScore
                      ? formatScore(zScore)
                      : "belum tersedia (0.0 SD)"
                  }`}
                  className="cursor-pointer outline-none focus-visible:stroke-slate-900"
                  cx={x}
                  cy={y}
                  fill={isSelected ? "#007f72" : "#00A896"}
                  onClick={() => onSelect(measurement.id)}
                  onFocus={() => onSelect(measurement.id)}
                  onKeyDown={(event) => {
                    if (event.key === "Enter" || event.key === " ") {
                      event.preventDefault();
                      onSelect(measurement.id);
                    }
                  }}
                  onMouseEnter={() => onSelect(measurement.id)}
                  r={isSelected ? 7 : 5}
                  role="button"
                  stroke="white"
                  strokeWidth="3"
                  tabIndex={0}
                />
              </g>
            );
          })}
        </svg>
      </div>

      {selectedPoint ? (
        <div className="mt-1 flex flex-col gap-2 rounded-xl border border-teal-100 bg-teal-50/70 p-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <p className="text-xs font-medium text-slate-500">
              Detail pengukuran · {selectedPoint.measurement.usiaBulan} bulan (
              {selectedPoint.measurement.tanggalLabel})
            </p>
            <p className="mt-1 text-sm font-bold text-slate-900">
              {selectedPoint.measurement[indicator.valueKey].toFixed(1)}{" "}
              {indicator.unit}
              <span className="ml-2 font-medium text-[#007f72]">
                Z-score{" "}
                {selectedPoint.hasRealZScore
                  ? formatScore(selectedPoint.zScore)
                  : "Belum tersedia"}
              </span>
            </p>
          </div>
          <span className="text-xs text-slate-500">
            Pilih atau arahkan kursor ke titik pengukuran pada grafik
          </span>
        </div>
      ) : null}
    </div>
  );
}

export default function KurvaRiwayatPage() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [parentUser, setParentUser] = useState<User>({
    id: "ortu-001",
    nama: "Orang Tua Balita",
    email: "ortu@poligizi.test",
    role: "orangtua",
    posyandu: "Posyandu Mawar RW 02",
  });
  const [daftarBalita, setDaftarBalita] = useState<BalitaDashboardApi[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [selectedIndicatorId, setSelectedIndicatorId] =
    useState<IndicatorId>("bbu");
  const [selectedMeasurementId, setSelectedMeasurementId] =
    useState<string>("");

  useEffect(() => {
    let active = true;

    async function fetchRiwayat() {
      setLoading(true);
      setErrorMsg(null);

      try {
        let ortuToken = localStorage.getItem("poligizi_ortu_token") ?? "";

        if (!ortuToken) {
          const loginRes = await fetch(`${API_BASE_URL}/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              email: "ortu@poligizi.test",
              password: "password123",
            }),
          });
          const loginJson = await loginRes.json();
          if (!loginRes.ok || !loginJson.token) {
            throw new Error(
              loginJson.message || "Gagal login akun orang tua ke backend."
            );
          }
          ortuToken = String(loginJson.token);
          localStorage.setItem("poligizi_ortu_token", ortuToken);
        }

        const dashRes = await fetch(`${API_BASE_URL}/orang-tua/dashboard`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${ortuToken}`,
          },
        });
        const dashJson = await dashRes.json();
        if (!dashRes.ok) {
          throw new Error(
            dashJson.message || "Gagal mengambil data riwayat dari server."
          );
        }

        if (!active) return;

        const payload = dashJson.data ?? dashJson;
        const profilOrtu = payload.profil_orang_tua;
        const anakList: BalitaDashboardApi[] = Array.isArray(
          payload.daftar_balita
        )
          ? payload.daftar_balita
          : [];

        setParentUser({
          id: String(profilOrtu?.id_orangtua ?? "ortu-001"),
          nama: profilOrtu?.nama_ibu || "Orang Tua Balita",
          email: "ortu@poligizi.test",
          role: "orangtua",
          posyandu: anakList[0]?.posyandu_unit || "Posyandu Mawar RW 02",
        });

        setDaftarBalita(anakList);
        if (anakList.length > 0) {
          const firstChild = anakList[0];
          setSelectedChildId(firstChild.id_balita);
          const listTimbang = firstChild.penimbangan ?? [];
          if (listTimbang.length > 0) {
            setSelectedMeasurementId(
              String(listTimbang[listTimbang.length - 1].id_penimbangan)
            );
          }
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Gagal memuat data riwayat dari server."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchRiwayat();
    return () => {
      active = false;
    };
  }, []);

  const selectedChild = useMemo(() => {
    if (daftarBalita.length === 0) return null;
    return (
      daftarBalita.find((b) => b.id_balita === selectedChildId) ??
      daftarBalita[0]
    );
  }, [daftarBalita, selectedChildId]);

  const riwayatItems = useMemo(() => {
    const rawList = selectedChild?.penimbangan ?? [];
    const sortedAsc = [...rawList].sort((a, b) => {
      const diff =
        new Date(a.tanggal_pengukuran).getTime() -
        new Date(b.tanggal_pengukuran).getTime();
      if (diff !== 0) return diff;
      return a.id_penimbangan - b.id_penimbangan;
    });
    return sortedAsc.map(mapPenimbanganKeRiwayat);
  }, [selectedChild]);

  const indicator =
    indicators.find(({ id }) => id === selectedIndicatorId) ?? indicators[0];

  const selectedMeasurement = useMemo(() => {
    if (riwayatItems.length === 0) return null;
    return (
      riwayatItems.find((item) => item.id === selectedMeasurementId) ??
      riwayatItems[riwayatItems.length - 1]
    );
  }, [riwayatItems, selectedMeasurementId]);

  function handleChildChange(nextId: number) {
    setSelectedChildId(nextId);
    const nextBalita = daftarBalita.find((b) => b.id_balita === nextId);
    const list = nextBalita?.penimbangan ?? [];
    if (list.length > 0) {
      setSelectedMeasurementId(String(list[list.length - 1].id_penimbangan));
    } else {
      setSelectedMeasurementId("");
    }
  }

  const posyanduAktif =
    selectedChild?.posyandu_unit || parentUser.posyandu || "Posyandu Mawar RW 02";

  return (
    <>
      <SidebarOrangTua user={parentUser} />
      <main className="min-h-screen bg-[#f5f9f8] pb-24 text-slate-800 lg:ml-72 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-10 lg:py-10">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <span className="font-semibold text-[#008f80]">
                PoliGizi Orang Tua
              </span>
              <span>/</span>
              <span>{posyanduAktif}</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Kurva &amp; Riwayat
              </span>
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell
                pageHref="/notifikasi?role=orangtua"
                role="orangtua"
                unitFilter={posyanduAktif}
              />
              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Orang Tua Balita
              </span>
            </div>
          </div>

          <header className="mb-7 flex flex-col gap-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-sm font-medium text-[#008f80]">
                Pantau pertumbuhan dari waktu ke waktu
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Grafik KMS &amp; riwayat
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Lihat catatan pengukuran dan pola tumbuh kembang anak dari
                database Posyandu.
              </p>
            </div>

            {daftarBalita.length > 0 && (
              <label className="relative block w-full sm:max-w-xs">
                <span className="mb-2 block text-xs font-semibold uppercase tracking-wide text-slate-500">
                  Profil anak
                </span>
                <select
                  aria-label="Pilih profil anak"
                  className="h-12 w-full appearance-none rounded-xl border border-slate-200 bg-white py-2 pl-4 pr-11 text-sm font-medium text-slate-700 shadow-sm outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                  onChange={(event) =>
                    handleChildChange(Number(event.target.value))
                  }
                  value={selectedChild?.id_balita ?? ""}
                >
                  {daftarBalita.map((anak) => (
                    <option key={anak.id_balita} value={anak.id_balita}>
                      Ananda {anak.nama_balita} (
                      {anak.jenis_kelamin === "L" ? "Laki-laki" : "Perempuan"})
                    </option>
                  ))}
                </select>
                <ChevronDown
                  aria-hidden="true"
                  className="pointer-events-none absolute bottom-3.5 right-4 h-4 w-4 text-slate-400"
                />
              </label>
            )}
          </header>

          {errorMsg && (
            <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-sm font-medium text-rose-800">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-3 rounded-3xl border border-slate-100 bg-white p-12 text-sm font-medium text-slate-500 shadow-sm">
              <Loader2 className="h-5 w-5 animate-spin text-[#008f80]" />
              <span>Memuat grafik dan riwayat pengukuran...</span>
            </div>
          ) : !selectedChild ? (
            <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Belum ada data balita yang terhubung dengan akun orang tua ini.
            </div>
          ) : (
            <>
              <section className="mb-6 flex flex-col gap-4 rounded-3xl bg-gradient-to-br from-[#00A896] to-[#078f83] p-5 text-white shadow-sm sm:flex-row sm:items-center sm:justify-between sm:p-6">
                <div className="flex items-center gap-4">
                  <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                    <Baby aria-hidden="true" className="h-6 w-6" />
                  </span>
                  <div>
                    <p className="text-sm text-teal-50">Grafik pertumbuhan</p>
                    <h2 className="mt-1 text-xl font-bold">
                      Ananda {selectedChild.nama_balita}
                    </h2>
                    <p className="mt-1 text-sm text-teal-50">
                      {riwayatItems.length > 0
                        ? `${riwayatItems[riwayatItems.length - 1].usiaBulan} Bulan · `
                        : ""}
                      {selectedChild.jenis_kelamin === "L"
                        ? "Laki-laki"
                        : "Perempuan"}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-2 self-start rounded-full border border-white/30 bg-white/15 px-3.5 py-2 text-sm font-semibold sm:self-auto">
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  {riwayatItems.length} kali diukur
                </div>
              </section>

              {riwayatItems.length === 0 ? (
                <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                  Belum ada catatan penimbangan untuk balita ini.
                </div>
              ) : (
                <>
                  <section
                    aria-labelledby="growth-chart-heading"
                    className="mb-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-6"
                  >
                    <div className="mb-5">
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                        KMS digital · kurva pertumbuhan WHO
                      </p>
                      <h2
                        className="mt-1 text-lg font-bold text-slate-900"
                        id="growth-chart-heading"
                      >
                        Indikator pertumbuhan
                      </h2>
                    </div>

                    <div
                      aria-label="Pilih indikator pertumbuhan"
                      className="mb-5 grid grid-cols-3 gap-2 rounded-2xl bg-slate-50 p-1.5"
                      role="tablist"
                    >
                      {indicators.map(({ id, shortLabel, icon: Icon }) => {
                        const isSelected = selectedIndicatorId === id;

                        return (
                          <button
                            aria-selected={isSelected}
                            className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-2 py-2 text-xs font-semibold transition sm:text-sm ${
                              isSelected
                                ? "bg-white text-[#008f80] shadow-sm ring-1 ring-slate-100"
                                : "text-slate-500 hover:bg-white/70 hover:text-slate-700"
                            }`}
                            id={`tab-${id}`}
                            key={id}
                            onClick={() => setSelectedIndicatorId(id)}
                            role="tab"
                            type="button"
                          >
                            <Icon
                              aria-hidden="true"
                              className="hidden h-4 w-4 sm:block"
                            />
                            {shortLabel}
                          </button>
                        );
                      })}
                    </div>

                    <div
                      aria-labelledby={`tab-${selectedIndicatorId}`}
                      id={`panel-${selectedIndicatorId}`}
                      role="tabpanel"
                    >
                      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-slate-700">
                          {indicator.label}
                        </p>
                        <span className="text-xs text-slate-400">
                          WHO Child Growth Standards · Skor Z
                        </span>
                      </div>

                      <div className="mb-3 flex flex-wrap gap-x-4 gap-y-2 text-xs text-slate-600">
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-red-200" />
                          Di luar rentang
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-amber-200" />
                          Perlu perhatian
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-2.5 w-2.5 rounded-sm bg-[#00A896]/40" />
                          Rentang normal
                        </span>
                        <span className="inline-flex items-center gap-1.5">
                          <span className="h-0.5 w-3 bg-[#008f80]" />
                          Pengukuran anak
                        </span>
                      </div>

                      <GrowthChart
                        indicator={indicator}
                        measurements={riwayatItems}
                        onSelect={setSelectedMeasurementId}
                        selectedMeasurementId={
                          selectedMeasurement?.id ??
                          riwayatItems[riwayatItems.length - 1].id
                        }
                      />
                    </div>

                    <p className="mt-4 flex gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-xs leading-5 text-slate-500">
                      <Info
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#008f80]"
                      />
                      Jika nilai Z-score pada pengukuran tertentu masih kosong di
                      database, titik plot tampil di posisi 0.0 SD sebagai
                      acuan visual sementara. Konsultasikan hasil dengan tenaga
                      kesehatan.
                    </p>
                  </section>

                  <section aria-labelledby="history-heading">
                    <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                          Catatan Posyandu
                        </p>
                        <h2
                          className="mt-1 text-lg font-bold text-slate-900"
                          id="history-heading"
                        >
                          Riwayat pengukuran
                        </h2>
                      </div>
                      <span className="text-xs text-slate-400">
                        {riwayatItems.length} catatan · terbaru lebih dulu
                      </span>
                    </div>

                    <div className="space-y-4">
                      {[...riwayatItems].reverse().map((measurement) => {
                        const score = measurement[indicator.zScoreKey];
                        const isSelected =
                          measurement.id === selectedMeasurement?.id;

                        return (
                          <article
                            className={`rounded-2xl border bg-white p-4 shadow-sm transition sm:p-5 ${
                              isSelected
                                ? "border-[#00A896]/40 ring-2 ring-[#00A896]/10"
                                : "border-slate-100"
                            }`}
                            key={measurement.id}
                          >
                            <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                              <div>
                                <div className="flex flex-wrap items-center gap-2">
                                  <h3 className="font-bold text-slate-900">
                                    Usia {measurement.usiaBulan} bulan
                                  </h3>
                                  <span
                                    className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-1 text-xs font-semibold ${
                                      statusStyles[measurement.statusGizi]
                                    }`}
                                  >
                                    <CheckCircle2
                                      aria-hidden="true"
                                      className="h-3.5 w-3.5"
                                    />
                                    {statusLabels[measurement.statusGizi]}
                                  </span>
                                </div>
                                <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
                                  <CalendarDays
                                    aria-hidden="true"
                                    className="h-3.5 w-3.5"
                                  />
                                  {measurement.tanggalLabel}
                                </p>
                              </div>
                              <button
                                className="inline-flex min-h-9 items-center gap-1.5 self-start rounded-lg px-3 text-xs font-semibold text-[#008f80] transition hover:bg-teal-50"
                                onClick={() =>
                                  setSelectedMeasurementId(measurement.id)
                                }
                                type="button"
                              >
                                <ClipboardList
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />
                                Tampilkan di grafik
                              </button>
                            </div>

                            <div className="mt-4 grid grid-cols-2 gap-3 rounded-xl bg-slate-50 p-3 sm:grid-cols-4">
                              <p className="text-xs text-slate-500">
                                Berat badan
                                <span className="mt-1 block text-sm font-bold text-slate-800">
                                  {measurement.bb.toFixed(1)} kg
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">
                                Tinggi badan
                                <span className="mt-1 block text-sm font-bold text-slate-800">
                                  {measurement.tb.toFixed(1)} cm
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">
                                Lingkar kepala
                                <span className="mt-1 block text-sm font-bold text-slate-800">
                                  {measurement.lk !== null
                                    ? `${measurement.lk.toFixed(1)} cm`
                                    : "—"}
                                </span>
                              </p>
                              <p className="text-xs text-slate-500">
                                Lingkar lengan atas
                                <span className="mt-1 block text-sm font-bold text-slate-800">
                                  {measurement.lila !== null
                                    ? `${measurement.lila.toFixed(1)} cm`
                                    : "—"}
                                </span>
                              </p>
                            </div>

                            <div className="mt-4 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                              <span className="font-semibold text-slate-700">
                                Nilai Z-score:
                              </span>
                              <span>
                                BB/U {formatScore(measurement.zscoreBbu)}
                              </span>
                              <span>
                                TB/U {formatScore(measurement.zscoreTbu)}
                              </span>
                              <span>
                                BB/TB {formatScore(measurement.zscoreBbtb)}
                              </span>
                              <span className="text-slate-300">|</span>
                              <span className="font-medium text-[#008f80]">
                                Grafik {indicator.shortLabel}:{" "}
                                {formatScore(score)}
                              </span>
                            </div>

                            <div className="mt-4 border-t border-slate-100 pt-4">
                              <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                                <Sparkles
                                  aria-hidden="true"
                                  className="h-4 w-4 text-[#008f80]"
                                />
                                Rekomendasi sistem / kader
                              </p>

                              {measurement.rekomendasiCards.length > 0 ? (
                                <div className="mt-3 space-y-3">
                                  {measurement.rekomendasiCards.map(
                                    (card, cIdx) => (
                                      <div
                                        key={cIdx}
                                        className="rounded-xl border border-slate-200/80 bg-white p-3.5"
                                      >
                                        {card.tagHeader && (
                                          <span className="inline-block rounded-md bg-teal-100/90 px-2.5 py-0.5 text-xs font-bold text-[#007f72]">
                                            {card.tagHeader}
                                          </span>
                                        )}

                                        <div className="mt-2.5 space-y-2">
                                          {card.segmen.map((bagian, sIdx) => (
                                            <div
                                              key={sIdx}
                                              className="rounded-lg bg-slate-50/90 p-2.5 text-sm leading-6 text-slate-700"
                                            >
                                              {bagian.label && (
                                                <span
                                                  className={`mr-2 inline-block rounded-md px-2 py-0.5 text-[11px] font-bold ${bagian.badgeClass}`}
                                                >
                                                  {bagian.label}
                                                </span>
                                              )}
                                              <span className="align-middle">
                                                {bagian.teks}
                                              </span>
                                            </div>
                                          ))}
                                        </div>

                                        {card.rujukanKia && (
                                          <span className="mt-2.5 inline-block rounded-md bg-amber-100/90 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                                            Acuan: {card.rujukanKia}
                                          </span>
                                        )}
                                      </div>
                                    )
                                  )}
                                </div>
                              ) : (
                                <p className="mt-2 text-sm leading-6 text-slate-600">
                                  {measurement.fallbackText}
                                </p>
                              )}
                            </div>
                          </article>
                        );
                      })}
                    </div>
                  </section>
                </>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}