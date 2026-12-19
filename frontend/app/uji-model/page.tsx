"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import {
  Activity,
  ArrowLeft,
  Baby,
  CheckCircle2,
  ClipboardList,
  Cpu,
  FlaskConical,
  HeartPulse,
  ListChecks,
  Play,
  RotateCcw,
  Sparkles,
  Stethoscope,
  Users,
} from "lucide-react";
import type { StatusGizi } from "@/types";

type AlgorithmKey = "decision_tree" | "random_forest" | "knn" | "svm";
type PovTab = "orangtua" | "kader_medis";
type Gender = "L" | "P";

interface AnthropometryFormState {
  ageMonths: string;
  gender: Gender;
  weightKg: string;
  heightCm: string;
  lilaCm: string;
  headCircCm: string;
  birthWeightKg: string;
  birthLengthCm: string;
}

interface ParsedAnthropometry {
  ageMonths: number;
  gender: Gender;
  weightKg: number;
  heightCm: number;
  lilaCm: number;
  headCircCm: number;
  birthWeightKg: number;
  birthLengthCm: number;
}

interface ModelResult {
  key: AlgorithmKey;
  name: string;
  shortName: string;
  predictedStatus: StatusGizi;
  confidence: number | null;
  metrics: {
    accuracy: number | null;
    precision: number | null;
    recall: number | null;
    f1Score: number | null;
  };
  inferenceMs: number;
  isRecommendedBest?: boolean;
}

interface RecommendationPov {
  orangtua: string[];
  kaderMedis: string[];
}

interface PresetCase {
  id: string;
  label: string;
  badge: string;
  input: AnthropometryFormState;
}

interface SimulateApiItem {
  model: string;
  prediksi_status_gizi: string;
  confidence_percent: number | null;
  inference_ms?: number;
}

interface BenchmarkEntry {
  Model?: string;
  model?: string;
  Accuracy?: number;
  accuracy?: number;
  Precision?: number;
  precision?: number;
  Recall?: number;
  recall?: number;
  "F1-Score"?: number;
  f1_score?: number;
  f1Score?: number;
}

const ML_API_URL =
  process.env.NEXT_PUBLIC_ML_API_URL || "http://localhost:8000";

const ALL_ALGORITHMS: AlgorithmKey[] = [
  "decision_tree",
  "random_forest",
  "knn",
  "svm",
];

const ALGORITHM_META: Record<
  AlgorithmKey,
  { name: string; shortName: string; isBest?: boolean }
> = {
  decision_tree: {
    name: "Decision Tree",
    shortName: "DT",
  },
  random_forest: {
    name: "Random Forest",
    shortName: "RF",
    isBest: true,
  },
  knn: {
    name: "K-Nearest Neighbors (KNN)",
    shortName: "KNN",
  },
  svm: {
    name: "Support Vector Machine (SVM)",
    shortName: "SVM",
  },
};

const API_NAME_TO_KEY: Record<string, AlgorithmKey> = {
  "Decision Tree": "decision_tree",
  "Random Forest": "random_forest",
  "K-Nearest Neighbors": "knn",
  "Support Vector Machine": "svm",
};

const STATUS_LABELS: Record<StatusGizi, string> = {
  normal: "Normal (Gizi Baik)",
  stunting: "Stunting (Pendek / Sangat Pendek)",
  wasting: "Wasting (Gizi Kurang / Gizi Buruk)",
  underweight: "Underweight (Berat Badan Kurang)",
  overweight: "Overweight (Gizi Lebih / Obesitas)",
};

const VALID_STATUSES: StatusGizi[] = [
  "normal",
  "stunting",
  "wasting",
  "underweight",
  "overweight",
];

const PRESET_CASES: PresetCase[] = [
  {
    id: "normal",
    label: "Normal / Gizi Baik",
    badge: "Preset 1",
    input: {
      ageMonths: "18",
      gender: "P",
      weightKg: "10.4",
      heightCm: "80.5",
      lilaCm: "15.2",
      headCircCm: "46",
      birthWeightKg: "3.1",
      birthLengthCm: "49.5",
    },
  },
  {
    id: "stunting",
    label: "Indikasi Stunting",
    badge: "Preset 2",
    input: {
      ageMonths: "24",
      gender: "L",
      weightKg: "10.6",
      heightCm: "78.5",
      lilaCm: "14.2",
      headCircCm: "46.5",
      birthWeightKg: "2.7",
      birthLengthCm: "46",
    },
  },
  {
    id: "wasting",
    label: "Indikasi Wasting",
    badge: "Preset 3",
    input: {
      ageMonths: "14",
      gender: "L",
      weightKg: "7.3",
      heightCm: "77",
      lilaCm: "12.1",
      headCircCm: "45",
      birthWeightKg: "2.9",
      birthLengthCm: "48",
    },
  },
  {
    id: "overweight",
    label: "Indikasi Overweight",
    badge: "Preset 4",
    input: {
      ageMonths: "20",
      gender: "P",
      weightKg: "13.9",
      heightCm: "82",
      lilaCm: "17.2",
      headCircCm: "47.2",
      birthWeightKg: "3.6",
      birthLengthCm: "50.5",
    },
  },
];

const INITIAL_FORM: AnthropometryFormState = PRESET_CASES[0].input;

function parseFormToNumbers(form: AnthropometryFormState): ParsedAnthropometry {
  const toNum = (val: string, fallback: number) => {
    const parsed = Number(val.replace(",", "."));
    return Number.isFinite(parsed) && val.trim() !== "" ? parsed : fallback;
  };

  return {
    ageMonths: Math.max(0, Math.min(60, toNum(form.ageMonths, 18))),
    gender: form.gender,
    weightKg: Math.max(1, Math.min(40, toNum(form.weightKg, 10.4))),
    heightCm: Math.max(35, Math.min(130, toNum(form.heightCm, 80.5))),
    lilaCm: Math.max(5, Math.min(30, toNum(form.lilaCm, 15.2))),
    headCircCm: Math.max(20, Math.min(65, toNum(form.headCircCm, 46))),
    birthWeightKg: Math.max(0.5, Math.min(7, toNum(form.birthWeightKg, 3.1))),
    birthLengthCm: Math.max(25, Math.min(70, toNum(form.birthLengthCm, 49.5))),
  };
}

function getAgeFeedingNote(ageMonths: number): string {
  if (ageMonths < 6) {
    return "Usia 0-5 bulan: fokus ASI eksklusif (8-12x/24 jam) serta pemantauan BB/PB dan LiLA rutin.";
  }
  if (ageMonths <= 8) {
    return "Usia 6-8 bulan: lanjutkan ASI + MPASI lumat/kental padat protein hewani 2-3x makan utama + 1-2x selingan.";
  }
  if (ageMonths <= 11) {
    return "Usia 9-11 bulan: lanjutkan ASI + MPASI cincang halus/kasar atau finger food padat protein hewani 3-4x utama + 1-2x selingan.";
  }
  if (ageMonths <= 23) {
    return "Usia 12-23 bulan: lanjutkan ASI hingga 2 tahun + makanan keluarga bergizi seimbang 3-4x utama + 1-2x selingan.";
  }
  return "Usia 24-59 bulan: makanan keluarga bervariasi 3x utama + 2x selingan sehat, batasi GGL, dan dukung aktivitas fisik rutin.";
}

function buildRecommendations(
  status: StatusGizi,
  ageMonths: number,
): RecommendationPov {
  const ageNote = getAgeFeedingNote(ageMonths);

  const recommendationsByStatus: Record<StatusGizi, RecommendationPov> = {
    normal: {
      orangtua: [
        ageNote,
        "Pertahankan porsi makan dan variasi protein hewani (telur, ikan, ayam, daging, susu/ASI sesuai usia) serta lanjutkan pemantauan bulanan di Posyandu.",
      ],
      kaderMedis: [
        "Catat hasil pengukuran antropometri secara rutin di buku KIA/register Posyandu dan pantau tren kurva pertumbuhan setiap bulan.",
        "Pastikan jadwal imunisasi, Vitamin A, dan pemantauan lanjutan berjalan sesuai ketentuan layanan kesehatan.",
      ],
    },
    stunting: {
      orangtua: [
        ageNote,
        "Prioritaskan protein hewani setiap hari serta jaga kebersihan/sanitasi dan jadwal makan teratur di rumah.",
      ],
      kaderMedis: [
        "Verifikasi ulang pengukuran PB/TB dan usia balita serta catat pemantauan bulanan secara ketat di Posyandu.",
        "Lakukan rujukan/koordinasi dengan Puskesmas atau Tenaga Pelaksana Gizi (TPG) untuk konfirmasi dan tindak lanjut sesuai wewenang.",
      ],
    },
    wasting: {
      orangtua: [
        ageNote,
        "Tingkatkan kepadatan energi dan frekuensi makan/selingan bergizi di rumah, serta perhatikan tanda bahaya pada balita.",
      ],
      kaderMedis: [
        "Periksa ulang BB, PB/TB, dan LiLA serta pantau kenaikan berat badan secara berkala sesuai prosedur Posyandu.",
        "Koordinasikan dengan TPG/tenaga medis Puskesmas untuk evaluasi PMT atau tata laksana klinis lebih lanjut sesuai kewenangan.",
      ],
    },
    underweight: {
      orangtua: [
        ageNote,
        "Terapkan pemberian makan aktif dengan porsi dan frekuensi sesuai usia serta pantau kenaikan berat badan secara rutin.",
      ],
      kaderMedis: [
        "Evaluasi tren kenaikan berat badan pada grafik KMS/pencatatan Posyandu dan cek kemungkinan kondisi penyerta.",
        "Arahkan/rujuk ke Puskesmas apabila berat badan tidak naik sesuai pemantauan atau muncul tanda bahaya.",
      ],
    },
    overweight: {
      orangtua: [
        ageNote,
        "Batasi makanan/minuman tinggi gula, garam, dan lemak jenuh serta perbanyak sayur, buah, dan aktivitas gerak aktif di rumah.",
      ],
      kaderMedis: [
        "Konfirmasi ulang pengukuran antropometri dan pantau indeks pertumbuhan pada kunjungan Posyandu berikutnya.",
        "Konsultasikan ke tenaga kesehatan/ahli gizi Puskesmas untuk pendampingan gizi seimbang yang aman bagi balita.",
      ],
    },
  };

  return recommendationsByStatus[status];
}

function toPercentageOrNull(raw: unknown): number | null {
  if (raw === null || raw === undefined || raw === "") return null;
  const num = Number(raw);
  if (!Number.isFinite(num)) return null;
  return num <= 1 ? Number((num * 100).toFixed(1)) : Number(num.toFixed(1));
}

function formatMetricPercent(value: number | null): string {
  return value === null ? "—" : `${value.toFixed(1)}%`;
}

function normalizeBenchmarkEntries(rawMetrics: unknown): BenchmarkEntry[] {
  if (Array.isArray(rawMetrics)) {
    return rawMetrics.filter(
      (item): item is BenchmarkEntry => typeof item === "object" && item !== null,
    );
  }
  if (rawMetrics && typeof rawMetrics === "object") {
    return Object.entries(rawMetrics as Record<string, unknown>).map(
      ([modelName, val]) => ({
        Model: modelName,
        ...(typeof val === "object" && val !== null ? (val as BenchmarkEntry) : {}),
      }),
    );
  }
  return [];
}

export default function UjiModelPage() {
  const [formState, setFormState] = useState<AnthropometryFormState>(INITIAL_FORM);
  const [selectedAlgorithms, setSelectedAlgorithms] =
    useState<AlgorithmKey[]>(ALL_ALGORITHMS);
  const [activePov, setActivePov] = useState<PovTab>("orangtua");
  const [hasCompared, setHasCompared] = useState<boolean>(false);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [results, setResults] = useState<ModelResult[]>([]);
  const [recommendations, setRecommendations] = useState<RecommendationPov>(
    () => buildRecommendations("normal", 18),
  );
  const [lastSimulatedAt, setLastSimulatedAt] = useState<string>("Belum dijalankan");
  const [statusNote, setStatusNote] = useState<string>(
    'Atur parameter balita dan pilih algoritma, lalu klik "Bandingkan Algoritma" untuk memanggil ML Service.',
  );

  function toggleAlgorithm(key: AlgorithmKey) {
    setSelectedAlgorithms((prev) => {
      if (prev.includes(key)) {
        return prev.length > 1 ? prev.filter((item) => item !== key) : prev;
      }
      return [...prev, key];
    });
  }

  function selectAllAlgorithms() {
    setSelectedAlgorithms(ALL_ALGORITHMS);
  }

  function handleApplyPreset(preset: PresetCase) {
    setFormState(preset.input);
    setHasCompared(false);
    setStatusNote(
      `${preset.badge} (${preset.label}) dimuat ke input. Klik "Bandingkan Algoritma" untuk memproses hasil.`,
    );
  }

  function handleReset() {
    setFormState(INITIAL_FORM);
    setSelectedAlgorithms(ALL_ALGORITHMS);
    setHasCompared(false);
    setResults([]);
    setLastSimulatedAt("Belum dijalankan");
    setStatusNote(
      "Parameter dan pilihan algoritma direset. Klik tombol bandingkan untuk menampilkan hasil.",
    );
  }

  async function executeComparison() {
    const parsed = parseFormToNumbers(formState);
    setFormState({
      ageMonths: String(parsed.ageMonths),
      gender: parsed.gender,
      weightKg: String(parsed.weightKg),
      heightCm: String(parsed.heightCm),
      lilaCm: String(parsed.lilaCm),
      headCircCm: String(parsed.headCircCm),
      birthWeightKg: String(parsed.birthWeightKg),
      birthLengthCm: String(parsed.birthLengthCm),
    });

    const activeSet =
      selectedAlgorithms.length > 0 ? selectedAlgorithms : ALL_ALGORITHMS;

    setIsLoading(true);
    setStatusNote("Menjalankan inferensi model pada ML Service...");

    try {
      const response = await fetch(`${ML_API_URL}/simulate`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          umur_bulan: Math.round(parsed.ageMonths),
          jenis_kelamin: parsed.gender,
          bb_kg: parsed.weightKg,
          tb_cm: parsed.heightCm,
        }),
      });

      if (!response.ok) {
        const errBody = await response.json().catch(() => ({}));
        throw new Error(
          errBody.detail || `HTTP ${response.status} dari ML Service`,
        );
      }

      const data = await response.json();
      const comparisons: SimulateApiItem[] = Array.isArray(data.comparisons)
        ? data.comparisons
        : [];
      const metricsList = normalizeBenchmarkEntries(data.benchmark_metrics);

      const mappedModels: ModelResult[] = comparisons
        .map((item): ModelResult | null => {
          const key = API_NAME_TO_KEY[item.model];
          if (!key || !activeSet.includes(key)) return null;

          const metricObj =
            metricsList.find(
              (m) =>
                (m.Model || m.model || "").trim().toLowerCase() ===
                item.model.trim().toLowerCase(),
            ) || {};

          const rawLabel = String(item.prediksi_status_gizi || "normal")
            .trim()
            .toLowerCase();
          const predictedStatus: StatusGizi = VALID_STATUSES.includes(
            rawLabel as StatusGizi,
          )
            ? (rawLabel as StatusGizi)
            : "normal";

          const confidenceValue =
            item.confidence_percent === null || item.confidence_percent === undefined
              ? null
              : Number(item.confidence_percent);

          return {
            key,
            name: ALGORITHM_META[key].name,
            shortName: ALGORITHM_META[key].shortName,
            predictedStatus,
            confidence:
              confidenceValue !== null && Number.isFinite(confidenceValue)
                ? confidenceValue
                : null,
            metrics: {
              accuracy: toPercentageOrNull(metricObj.Accuracy ?? metricObj.accuracy),
              precision: toPercentageOrNull(
                metricObj.Precision ?? metricObj.precision,
              ),
              recall: toPercentageOrNull(metricObj.Recall ?? metricObj.recall),
              f1Score: toPercentageOrNull(
                metricObj["F1-Score"] ?? metricObj.f1_score ?? metricObj.f1Score,
              ),
            },
            inferenceMs: Number(item.inference_ms ?? 0),
            isRecommendedBest: key === "random_forest",
          };
        })
        .filter((item): item is ModelResult => item !== null);

      const bestResult =
        mappedModels.find((m) => m.key === "random_forest") || mappedModels[0];
      const targetStatus: StatusGizi = bestResult
        ? bestResult.predictedStatus
        : "normal";

      setResults(mappedModels);
      setRecommendations(buildRecommendations(targetStatus, parsed.ageMonths));
      setHasCompared(true);
      setLastSimulatedAt(new Date().toLocaleTimeString("id-ID"));
      setStatusNote(
        `Hasil asli dari ML Service untuk ${mappedModels.length} algoritma (${Math.round(parsed.ageMonths)} bln, BB ${parsed.weightKg} kg, TB ${parsed.heightCm} cm).`,
      );
    } catch (error) {
      const message =
        error instanceof Error ? error.message : "Gagal menghubungi ML Service";
      setHasCompared(false);
      setStatusNote(`Error: ${message}`);
    } finally {
      setIsLoading(false);
    }
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void executeComparison();
  }

  const activeRecList =
    activePov === "orangtua"
      ? recommendations.orangtua
      : recommendations.kaderMedis;

  return (
    <main className="min-h-screen bg-[#f5fbf9] text-slate-800">
      <header className="border-b border-slate-200/80 bg-white">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-4 sm:px-6 lg:px-8">
          <div className="flex items-center gap-3">
            <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#00A896] text-white shadow-sm">
              <HeartPulse aria-hidden="true" className="h-6 w-6" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <span className="text-lg font-bold tracking-tight text-slate-900">
                  Poli<span className="text-[#008f80]">Gizi</span>
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-0.5 text-xs font-semibold text-[#008f80]">
                  <FlaskConical aria-hidden="true" className="h-3.5 w-3.5" />
                  Uji 4 Algoritma AI
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Decision Tree · Random Forest · KNN · SVM
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5">
            <span className="hidden rounded-xl bg-slate-100 px-3 py-2 text-xs font-medium text-slate-600 md:inline-block">
              Proses: {lastSimulatedAt}
            </span>
            <Link
              href="/login"
              className="inline-flex h-10 items-center gap-2 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Ke Login
            </Link>
          </div>
        </div>
      </header>

      <div className="mx-auto max-w-7xl space-y-6 px-4 py-6 sm:px-6 lg:px-8">
        <section className="rounded-3xl border border-[#00A896]/20 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,76,70,0.2)] sm:p-6">
          <div className="flex flex-col justify-between gap-4 lg:flex-row lg:items-center">
            <div className="space-y-1.5">
              <div className="inline-flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                <Cpu aria-hidden="true" className="h-4 w-4" />
                Halaman Khusus Pengujian & Sidang
              </div>
              <h1 className="text-lg font-bold tracking-tight text-slate-900 sm:text-xl">
                Perbandingan Algoritma Klasifikasi & Pratinjau Rekomendasi
              </h1>
              <p className="max-w-3xl text-xs leading-relaxed text-slate-600">
                Uji coba perbandingan empat algoritma (Decision Tree, Random
                Forest, KNN, dan SVM) secara langsung menggunakan model ML
                tersimpan, sementara alur Kader dan Admin tetap memakai model
                utama secara otomatis.
              </p>
            </div>
            <div className="rounded-2xl bg-[#f5fbf9] px-4 py-3 text-xs leading-relaxed text-slate-600 ring-1 ring-slate-200/70 lg:max-w-xs">
              <span className="font-semibold text-slate-800">Status: </span>
              {statusNote}
            </div>
          </div>
        </section>

        <form onSubmit={handleSubmit} className="space-y-6">
          <section className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,76,70,0.18)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Baby aria-hidden="true" className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Parameter Uji Balita
                  </h2>
                  <p className="text-xs text-slate-500">
                    Masukkan data antropometri balita atau pilih preset kasus uji sebagai data masukan.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleReset}
                className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:bg-slate-100"
              >
                <RotateCcw aria-hidden="true" className="h-3.5 w-3.5" />
                Reset Default
              </button>
            </div>

            <div>
              <p className="mb-2 text-xs font-semibold text-slate-600">
                Preset Kasus Uji
              </p>
              <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-4">
                {PRESET_CASES.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleApplyPreset(preset)}
                    className="rounded-xl border border-slate-200 bg-[#f5fbf9]/80 px-3 py-2.5 text-left transition hover:border-[#00A896] hover:bg-[#00A896]/5"
                  >
                    <span className="block text-[11px] font-semibold text-[#008f80]">
                      {preset.badge}
                    </span>
                    <span className="mt-0.5 block text-xs font-semibold text-slate-800">
                      {preset.label}
                    </span>
                  </button>
                ))}
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3.5 sm:grid-cols-4">
              <div>
                <label
                  htmlFor="ageMonths"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Umur (bulan)
                </label>
                <input
                  id="ageMonths"
                  type="text"
                  inputMode="numeric"
                  value={formState.ageMonths}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      ageMonths: e.target.value.replace(/[^0-9]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 18"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="gender"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Jenis Kelamin
                </label>
                <select
                  id="gender"
                  value={formState.gender}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      gender: e.target.value as Gender,
                    }));
                    setHasCompared(false);
                  }}
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                >
                  <option value="L">Laki-laki (L)</option>
                  <option value="P">Perempuan (P)</option>
                </select>
              </div>

              <div>
                <label
                  htmlFor="weightKg"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  BB (kg)
                </label>
                <input
                  id="weightKg"
                  type="text"
                  inputMode="decimal"
                  value={formState.weightKg}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      weightKg: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 10.4"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="heightCm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  TB / PB (cm)
                </label>
                <input
                  id="heightCm"
                  type="text"
                  inputMode="decimal"
                  value={formState.heightCm}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      heightCm: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 80.5"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="lilaCm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  LiLA (cm)
                </label>
                <input
                  id="lilaCm"
                  type="text"
                  inputMode="decimal"
                  value={formState.lilaCm}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      lilaCm: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 15.2"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="headCircCm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  LK (cm)
                </label>
                <input
                  id="headCircCm"
                  type="text"
                  inputMode="decimal"
                  value={formState.headCircCm}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      headCircCm: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 46"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="birthWeightKg"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  BB Lahir (kg)
                </label>
                <input
                  id="birthWeightKg"
                  type="text"
                  inputMode="decimal"
                  value={formState.birthWeightKg}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      birthWeightKg: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 3.1"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>

              <div>
                <label
                  htmlFor="birthLengthCm"
                  className="mb-1.5 block text-xs font-semibold text-slate-700"
                >
                  Panjang Lahir (cm)
                </label>
                <input
                  id="birthLengthCm"
                  type="text"
                  inputMode="decimal"
                  value={formState.birthLengthCm}
                  onChange={(e) => {
                    setFormState((prev) => ({
                      ...prev,
                      birthLengthCm: e.target.value.replace(/[^0-9.,]/g, ""),
                    }));
                    setHasCompared(false);
                  }}
                  placeholder="Contoh: 49.5"
                  className="h-11 w-full rounded-xl border border-slate-200 bg-white px-3.5 text-xs outline-none transition focus:border-[#00A896] focus:ring-4 focus:ring-[#00A896]/10"
                />
              </div>
            </div>
          </section>

          <section className="space-y-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,76,70,0.18)] sm:p-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <ListChecks aria-hidden="true" className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Algoritma Uji
                  </h2>
                  <p className="text-xs text-slate-500">
                    Tentukan algoritma yang ingin diuji dan dibandingkan sebelum menjalankan proses.
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => {
                  selectAllAlgorithms();
                  setHasCompared(false);
                }}
                className="rounded-xl border border-slate-200 px-3.5 py-1.5 text-xs font-semibold text-[#008f80] transition hover:bg-[#00A896]/5"
              >
                Pilih Semua (4)
              </button>
            </div>

            <div className="flex flex-wrap gap-2">
              {ALL_ALGORITHMS.map((key) => {
                const meta = ALGORITHM_META[key];
                const active = selectedAlgorithms.includes(key);
                return (
                  <button
                    key={key}
                    type="button"
                    aria-pressed={active}
                    onClick={() => {
                      toggleAlgorithm(key);
                      setHasCompared(false);
                    }}
                    className={`inline-flex items-center gap-2 rounded-xl px-3.5 py-2 text-xs font-semibold transition ${
                      active
                        ? "bg-[#00A896] text-white shadow-sm"
                        : "bg-slate-100 text-slate-600 hover:bg-slate-200/70"
                    }`}
                  >
                    <span>{meta.name}</span>
                    {meta.isBest ? (
                      <span
                        className={`rounded-md px-1.5 py-0.5 text-[10px] font-bold ${
                          active
                            ? "bg-white/20 text-white"
                            : "bg-[#00A896]/15 text-[#008f80]"
                        }`}
                      >
                        Utama
                      </span>
                    ) : null}
                  </button>
                );
              })}
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 pt-1">
              <p className="text-xs text-slate-500">
                Terpilih:{" "}
                <span className="font-semibold text-slate-800">
                  {selectedAlgorithms.length}
                </span>{" "}
                algoritma
              </p>
              <button
                type="submit"
                disabled={isLoading}
                className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-6 text-xs font-semibold text-white shadow-sm transition hover:bg-[#008f80] disabled:opacity-60 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#00A896] sm:w-auto"
              >
                <Play aria-hidden="true" className="h-4 w-4" />
                {isLoading ? "Memproses..." : "Bandingkan Algoritma"}
              </button>
            </div>
          </section>
        </form>

        {hasCompared ? (
          <>
            <section className="space-y-5 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,76,70,0.18)] sm:p-6">
              <div className="flex items-center gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Activity aria-hidden="true" className="h-5 w-5" />
                </div>
                <div>
                  <h2 className="text-base font-bold text-slate-900">
                    Komparasi Algoritma
                  </h2>
                  <p className="text-xs text-slate-500">
                    Menampilkan prediksi status gizi, tingkat keyakinan, dan metrik evaluasi tiap model terpilih.
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                {results.map((model) => (
                  <article
                    key={model.key}
                    className={`rounded-2xl border p-4 transition ${
                      model.isRecommendedBest
                        ? "border-[#00A896]/40 bg-[#00A896]/[0.03]"
                        : "border-slate-200/80 bg-white"
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-[11px] font-semibold uppercase tracking-wide text-slate-400">
                          {model.shortName} · {model.inferenceMs} ms
                        </span>
                        <h3 className="text-sm font-bold text-slate-900">
                          {model.name}
                        </h3>
                      </div>
                      {model.isRecommendedBest ? (
                        <span className="inline-flex items-center gap-1 rounded-full bg-[#00A896]/15 px-2.5 py-1 text-[11px] font-semibold text-[#007f72]">
                          <Sparkles aria-hidden="true" className="h-3 w-3" />
                          Utama
                        </span>
                      ) : null}
                    </div>

                    <div className="mt-3 rounded-xl bg-[#f5fbf9] p-3">
                      <p className="text-xs text-slate-500">Prediksi Status</p>
                      <p className="mt-0.5 text-sm font-bold text-slate-900">
                        {STATUS_LABELS[model.predictedStatus]}
                      </p>
                      <p className="mt-1 text-xs font-semibold text-[#008f80]">
                        Confidence:{" "}
                        {model.confidence === null
                          ? "N/A"
                          : `${model.confidence.toFixed(1)}%`}
                      </p>
                    </div>

                    <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                      <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
                        <dt className="text-slate-400">Accuracy</dt>
                        <dd className="font-semibold text-slate-800">
                          {formatMetricPercent(model.metrics.accuracy)}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
                        <dt className="text-slate-400">Precision</dt>
                        <dd className="font-semibold text-slate-800">
                          {formatMetricPercent(model.metrics.precision)}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
                        <dt className="text-slate-400">Recall</dt>
                        <dd className="font-semibold text-slate-800">
                          {formatMetricPercent(model.metrics.recall)}
                        </dd>
                      </div>
                      <div className="rounded-lg border border-slate-100 px-2.5 py-1.5">
                        <dt className="text-slate-400">F1-Score</dt>
                        <dd className="font-semibold text-slate-800">
                          {formatMetricPercent(model.metrics.f1Score)}
                        </dd>
                      </div>
                    </dl>
                  </article>
                ))}
              </div>
            </section>

            <section className="space-y-4 rounded-3xl border border-slate-100 bg-white p-5 shadow-[0_16px_40px_-28px_rgba(15,76,70,0.18)] sm:p-6">
              <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                    <ClipboardList aria-hidden="true" className="h-5 w-5" />
                  </div>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Rekomendasi Sesuai POV
                    </h2>
                    <p className="text-xs text-slate-500">
                      Menyajikan arahan tindak lanjut terpisah antara POV Orang Tua dan POV Kader/Tenaga Medis.
                    </p>
                  </div>
                </div>

                <div
                  role="tablist"
                  aria-label="Sudut pandang rekomendasi"
                  className="inline-grid grid-cols-2 gap-1 rounded-xl bg-slate-100 p-1"
                >
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activePov === "orangtua"}
                    onClick={() => setActivePov("orangtua")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      activePov === "orangtua"
                        ? "bg-white text-[#008f80] shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Users aria-hidden="true" className="h-4 w-4" />
                    POV Orang Tua
                  </button>
                  <button
                    type="button"
                    role="tab"
                    aria-selected={activePov === "kader_medis"}
                    onClick={() => setActivePov("kader_medis")}
                    className={`inline-flex items-center justify-center gap-1.5 rounded-lg px-3 py-2 text-xs font-semibold transition ${
                      activePov === "kader_medis"
                        ? "bg-white text-[#008f80] shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <Stethoscope aria-hidden="true" className="h-4 w-4" />
                    POV Kader / Medis
                  </button>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-200/80 bg-[#f5fbf9]/70 p-4">
                <div className="mb-3 flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-[#008f80]">
                  {activePov === "orangtua" ? (
                    <>
                      <ClipboardList aria-hidden="true" className="h-4 w-4" />
                      <span>Edukasi & Pola Makan di Rumah (Orang Tua)</span>
                    </>
                  ) : (
                    <>
                      <Stethoscope aria-hidden="true" className="h-4 w-4" />
                      <span>
                        Pemantauan & Tindak Lanjut Klinis (Kader / Tenaga Medis)
                      </span>
                    </>
                  )}
                </div>

                <ul className="space-y-2.5">
                  {activeRecList.map((point, index) => (
                    <li
                      key={`${activePov}-${index}`}
                      className="flex items-start gap-3 rounded-xl bg-white p-3.5 text-xs leading-relaxed text-slate-700 ring-1 ring-slate-100"
                    >
                      <CheckCircle2
                        aria-hidden="true"
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#00A896]"
                      />
                      <span>{point}</span>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
          </>
        ) : null}
      </div>
    </main>
  );
}