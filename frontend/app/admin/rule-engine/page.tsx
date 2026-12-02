"use client";

import { useState } from "react";
import Link from "next/link";
import {
  CheckCircle2,
  FlaskConical,
  RotateCcw,
  Save,
  ShieldCheck,
  Sliders,
} from "lucide-react";
import { SidebarAdmin } from "@/components/SidebarAdmin";
import type { StatusGizi } from "@/types";

interface RuleItem {
  id: string;
  kode: string;
  nama: string;
  statusGizi: StatusGizi;
  indikator: "zscoreTbu" | "zscoreBbu" | "zscoreBbtb";
  operator: "<" | "<=" | ">";
  threshold: number;
  prioritas: number;
  aktif: boolean;
  rekomendasi: string;
}

const aturanStandar: RuleItem[] = [
  {
    id: "RULE-01",
    kode: "R-01",
    nama: "Ambang Stunting (Z-Score TB/U)",
    statusGizi: "stunting",
    indikator: "zscoreTbu",
    operator: "<",
    threshold: -2.0,
    prioritas: 1,
    aktif: true,
    rekomendasi:
      "Jadwalkan pemantauan pertumbuhan rutin, pastikan asupan MPASI tinggi protein hewani setiap hari, dan rujuk ke bidan/Puskesmas bila perlu.",
  },
  {
    id: "RULE-02",
    kode: "R-02",
    nama: "Ambang Wasting (Z-Score BB/TB)",
    statusGizi: "wasting",
    indikator: "zscoreBbtb",
    operator: "<",
    threshold: -2.0,
    prioritas: 2,
    aktif: true,
    rekomendasi:
      "Prioritaskan PMT padat gizi, pantau kondisi klinis & asupan cairan anak, serta koordinasikan evaluasi lanjutan dengan tenaga kesehatan.",
  },
  {
    id: "RULE-03",
    kode: "R-03",
    nama: "Ambang Underweight (Z-Score BB/U)",
    statusGizi: "underweight",
    indikator: "zscoreBbu",
    operator: "<",
    threshold: -2.0,
    prioritas: 3,
    aktif: true,
    rekomendasi:
      "Tingkatkan frekuensi makan dan selingan bergizi seimbang, catat berat badan tiap periode posyandu, dan beri edukasi gizi pada orang tua.",
  },
  {
    id: "RULE-04",
    kode: "R-04",
    nama: "Ambang Overweight (Z-Score BB/TB)",
    statusGizi: "overweight",
    indikator: "zscoreBbtb",
    operator: ">",
    threshold: 2.0,
    prioritas: 4,
    aktif: true,
    rekomendasi:
      "Batasi gula tambahan dan makanan tinggi lemak olahan, sesuaikan porsi sayur/buah dengan usia anak, serta dukung aktivitas fisik harian.",
  },
  {
    id: "RULE-05",
    kode: "R-05",
    nama: "Klasifikasi Status Gizi Normal",
    statusGizi: "normal",
    indikator: "zscoreTbu",
    operator: ">",
    threshold: -2.0,
    prioritas: 5,
    aktif: true,
    rekomendasi:
      "Pertahankan pola makan bergizi seimbang, lanjutkan imunisasi sesuai jadwal, dan ikuti penimbangan rutin setiap bulan.",
  },
];

export default function AdminRuleEnginePage() {
  const [rules, setRules] = useState<RuleItem[]>(aturanStandar);
  const [pesanSimpan, setPesanSimpan] = useState<string | null>(null);

  const [ujiTbu, setUjiTbu] = useState("-2.1");
  const [ujiBbu, setUjiBbu] = useState("-1.4");
  const [ujiBbtb, setUjiBbtb] = useState("-1.1");

  function updateAturan(
    id: string,
    patch: Partial<Pick<RuleItem, "threshold" | "aktif" | "rekomendasi">>
  ) {
    setRules((prev) =>
      prev.map((item) => (item.id === id ? { ...item, ...patch } : item))
    );
  }

  function handleSimpan() {
    setPesanSimpan(
      "Konfigurasi threshold Z-Score dan rekomendasi rule engine berhasil disimpan."
    );
    setTimeout(() => setPesanSimpan(null), 3500);
  }

  function handleReset() {
    setRules(aturanStandar);
    setPesanSimpan("Aturan rule engine dikembalikan ke nilai standar.");
    setTimeout(() => setPesanSimpan(null), 3000);
  }

  const nilaiUji: Record<"zscoreTbu" | "zscoreBbu" | "zscoreBbtb", number> = {
    zscoreTbu: parseFloat(ujiTbu) || 0,
    zscoreBbu: parseFloat(ujiBbu) || 0,
    zscoreBbtb: parseFloat(ujiBbtb) || 0,
  };

  const aturanTerurut = [...rules]
    .filter((r) => r.aktif)
    .sort((a, b) => a.prioritas - b.prioritas);

  const hasilPrediksi =
    aturanTerurut.find((r) => {
      const val = nilaiUji[r.indikator];
      if (r.operator === "<") return val < r.threshold;
      if (r.operator === "<=") return val <= r.threshold;
      return val > r.threshold;
    }) ??
    rules.find((r) => r.statusGizi === "normal") ??
    rules[0];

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
              <span>Sistem Cerdas</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Rule Engine</span>
            </div>

            <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>Threshold & Rekomendasi</span>
            </span>
          </div>

          {/* Header */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Pengaturan Rule Engine & Rekomendasi
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Atur ambang batas indikator Z-Score dan teks rekomendasi otomatis
                untuk setiap kategori status gizi.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={handleReset}
                type="button"
              >
                <RotateCcw className="h-4 w-4 text-slate-500" />
                <span>Reset Standar</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={handleSimpan}
                type="button"
              >
                <Save className="h-4 w-4" />
                <span>Simpan Konfigurasi</span>
              </button>
            </div>
          </div>

          {pesanSimpan && (
            <div className="flex items-center gap-2.5 rounded-2xl border border-[#00A896]/30 bg-[#00A896]/10 px-4 py-3.5 text-xs font-semibold text-[#008f80] sm:px-5 sm:text-sm">
              <CheckCircle2 className="h-5 w-5 shrink-0" />
              <span>{pesanSimpan}</span>
            </div>
          )}

          {/* Grid Utama */}
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            <section className="min-w-0 space-y-4 xl:col-span-8">
              {rules.map((rule) => (
                <div
                  className="rounded-2xl border border-slate-100 bg-white p-4 shadow-xs sm:p-6"
                  key={rule.id}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-4">
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-lg bg-[#00A896]/10 px-2.5 py-0.5 text-xs font-bold text-[#008f80]">
                          {rule.kode} · Prioritas #{rule.prioritas}
                        </span>
                        <span className="rounded-full bg-slate-100 px-2.5 py-0.5 text-xs font-semibold capitalize text-slate-700">
                          StatusGizi: {rule.statusGizi}
                        </span>
                      </div>
                      <h2 className="mt-1.5 text-sm font-bold text-slate-900 sm:text-base">
                        {rule.nama}
                      </h2>
                    </div>

                    <label className="inline-flex cursor-pointer items-center gap-2 text-xs font-semibold text-slate-700">
                      <input
                        checked={rule.aktif}
                        className="h-4 w-4 rounded border-slate-300 text-[#00A896] focus:ring-[#00A896]"
                        onChange={(e) =>
                          updateAturan(rule.id, { aktif: e.target.checked })
                        }
                        type="checkbox"
                      />
                      <span>{rule.aktif ? "Aktif" : "Nonaktif"}</span>
                    </label>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-12">
                    <div className="sm:col-span-5">
                      <label className="block text-xs font-semibold text-slate-600">
                        Ambang Batas ({rule.indikator} {rule.operator})
                      </label>
                      <div className="mt-1.5 flex items-center gap-2">
                        <span className="rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-600">
                          {rule.indikator} {rule.operator}
                        </span>
                        <input
                          aria-label={`Threshold ${rule.nama}`}
                          className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                          onChange={(e) =>
                            updateAturan(rule.id, {
                              threshold: parseFloat(e.target.value) || 0,
                            })
                          }
                          step="0.1"
                          type="number"
                          value={rule.threshold}
                        />
                      </div>
                    </div>

                    <div className="sm:col-span-7">
                      <label className="block text-xs font-semibold text-slate-600">
                        Teks Rekomendasi Intervensi Otomatis
                      </label>
                      <textarea
                        className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-xs leading-relaxed text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none sm:text-sm"
                        onChange={(e) =>
                          updateAturan(rule.id, { rekomendasi: e.target.value })
                        }
                        rows={2}
                        value={rule.rekomendasi}
                      />
                    </div>
                  </div>
                </div>
              ))}
            </section>

            <aside className="flex min-w-0 flex-col gap-6 xl:col-span-4">
              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs sm:p-6">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                    <FlaskConical className="h-5 w-5" />
                  </span>
                  <div>
                    <h2 className="text-base font-bold text-slate-900">
                      Uji Simulasi Rule Engine
                    </h2>
                    <p className="text-xs text-slate-500">
                      Cek keluaran prediksi & rekomendasi secara langsung
                    </p>
                  </div>
                </div>

                <div className="mt-4 space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      zscoreTbu
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                      onChange={(e) => setUjiTbu(e.target.value)}
                      step="0.1"
                      type="number"
                      value={ujiTbu}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      zscoreBbu
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                      onChange={(e) => setUjiBbu(e.target.value)}
                      step="0.1"
                      type="number"
                      value={ujiBbu}
                    />
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-slate-700">
                      zscoreBbtb
                    </label>
                    <input
                      className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                      onChange={(e) => setUjiBbtb(e.target.value)}
                      step="0.1"
                      type="number"
                      value={ujiBbtb}
                    />
                  </div>
                </div>

                <div className="mt-5 rounded-xl border border-[#00A896]/20 bg-[#00A896]/5 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                      Output Prediksi
                    </span>
                    <span className="rounded-full bg-[#00A896] px-2.5 py-0.5 text-xs font-bold capitalize text-white">
                      {hasilPrediksi.statusGizi}
                    </span>
                  </div>
                  <p className="mt-2 text-xs font-bold text-slate-900">
                    {hasilPrediksi.nama}
                  </p>
                  <p className="mt-1 text-xs leading-relaxed text-slate-600">
                    {hasilPrediksi.rekomendasi}
                  </p>
                </div>
              </div>

              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-xs">
                <div className="flex items-center gap-2 text-xs font-bold text-slate-800">
                  <Sliders className="h-4 w-4 text-[#008f80]" />
                  <span>Urutan Evaluasi Aturan</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">
                  Aturan aktif dievaluasi berurutan berdasarkan prioritas
                  terkecil terlebih dahulu untuk menentukan status gizi dan saran
                  intervensinya.
                </p>
              </div>
            </aside>
          </div>
        </div>
      </main>
    </div>
  );
}