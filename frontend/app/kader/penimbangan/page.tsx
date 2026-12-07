"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  Loader2,
  RotateCcw,
  Ruler,
  Scale,
  ShieldCheck,
  Stethoscope,
  UserCheck,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface BalitaApiItem {
  id_balita: number;
  nik_balita: string;
  nama_balita: string;
  tanggal_lahir: string;
  jenis_kelamin: "L" | "P";
  posyandu_unit: string;
  orang_tua?: {
    nama_ibu?: string;
    nama_ayah?: string;
    alamat_rumah?: string;
  };
}

interface PovKaderData {
  judul?: string;
  ringkasan_status?: string;
  pemantauan_rutin?: string[];
  alur_tindak_lanjut_dan_rujukan?: string;
}

interface HasilPenimbanganResponse {
  status_gizi_ml?: string;
  confidence_percent?: number | null;
  zscore_bbu?: number | null;
  zscore_tbu?: number | null;
  zscore_bbtb?: number | null;
  kader_medis?: PovKaderData;
}

function hitungUsiaBulan(tanggalLahir: string, tanggalUkur: string): number {
  const lahir = new Date(tanggalLahir);
  const ukur = new Date(tanggalUkur);
  if (Number.isNaN(lahir.getTime()) || Number.isNaN(ukur.getTime())) {
    return 0;
  }

  let bulan =
    (ukur.getFullYear() - lahir.getFullYear()) * 12 +
    (ukur.getMonth() - lahir.getMonth());

  if (ukur.getDate() < lahir.getDate()) {
    bulan -= 1;
  }

  return Math.max(0, Math.min(60, bulan));
}

function pisahkanRujukanKia(teks: string): {
  isiUtama: string;
  rujukanKia: string | null;
} {
  const match = teks.match(/\((Acuan:\s*Buku KIA[^)]+)\)/i);
  if (!match) {
    return { isiUtama: teks.trim(), rujukanKia: null };
  }
  const rujukanKia = match[1].trim();
  const isiUtama = teks.replace(match[0], "").replace(/\s{2,}/g, " ").trim();
  return { isiUtama, rujukanKia };
}

export default function KaderPenimbanganPage() {
  const [daftarBalita, setDaftarBalita] = useState<BalitaApiItem[]>([]);
  const [loadingBalita, setLoadingBalita] = useState<boolean>(true);
  const [errorBalita, setErrorBalita] = useState<string | null>(null);

  const [token, setToken] = useState<string | null>(null);
  const [idKader, setIdKader] = useState<number>(1);
  const [petugas, setPetugas] = useState<string>("Siti Aminah");

  const [balitaId, setBalitaId] = useState<string>("");
  const [tanggalUkur, setTanggalUkur] = useState<string>("");
  const [beratBadan, setBeratBadan] = useState<string>("10.20");
  const [tinggiBadan, setTinggiBadan] = useState<string>("82.5");
  const [lila, setLila] = useState<string>("14.2");
  const [lingkarKepala, setLingkarKepala] = useState<string>("47.5");
  const [edukasiPMT, setEdukasiPMT] = useState<boolean>(true);
  const [catatanKlinis, setCatatanKlinis] = useState<string>(
    "Anak aktif, nafsu makan baik, lanjutkan MPASI tinggi protein hewani."
  );

  const [submitting, setSubmitting] = useState<boolean>(false);
  const [pesanTersimpan, setPesanTersimpan] = useState<string | null>(null);
  const [pesanError, setPesanError] = useState<string | null>(null);
  const [hasilApi, setHasilApi] = useState<HasilPenimbanganResponse | null>(
    null
  );

  const resultSectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    let active = true;

    async function initData() {
      setLoadingBalita(true);
      setErrorBalita(null);

      setTanggalUkur((prev) => prev || new Date().toISOString().slice(0, 10));

      try {
        let authToken: string = localStorage.getItem("poligizi_token") ?? "";
        let kaderId: number = Number(
          localStorage.getItem("poligizi_id_kader") || 0
        );
        let namaKader: string =
          localStorage.getItem("poligizi_nama_kader") ?? "";

        if (!authToken || !kaderId) {
          const loginRes = await fetch(`${API_BASE_URL}/login`, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Accept: "application/json",
            },
            body: JSON.stringify({
              email: "kader@poligizi.test",
              password: "password123",
            }),
          });

          const loginJson = await loginRes.json();
          if (!loginRes.ok || !loginJson.token) {
            throw new Error(
              loginJson.message || "Gagal autentikasi akun kader ke backend."
            );
          }

          authToken = String(loginJson.token);
          kaderId = Number(loginJson.user?.profil?.id_kader ?? 1);
          namaKader = String(
            loginJson.user?.profil?.nama_kader || "Kader Posyandu"
          );

          localStorage.setItem("poligizi_token", authToken);
          localStorage.setItem("poligizi_id_kader", String(kaderId));
          localStorage.setItem("poligizi_nama_kader", namaKader);
        }

        const balitaRes = await fetch(`${API_BASE_URL}/balita`, {
          headers: {
            Accept: "application/json",
            Authorization: `Bearer ${authToken}`,
          },
        });

        const balitaJson = await balitaRes.json();
        if (!balitaRes.ok) {
          throw new Error(
            balitaJson.message || "Gagal mengambil daftar balita dari server."
          );
        }

        const list: BalitaApiItem[] = Array.isArray(balitaJson.data)
          ? balitaJson.data
          : [];

        if (!active) return;
        setToken(authToken);
        setIdKader(kaderId);
        if (namaKader) setPetugas(namaKader);
        setDaftarBalita(list);
        if (list.length > 0) {
          setBalitaId(String(list[0].id_balita));
        }
      } catch (err) {
        if (!active) return;
        setErrorBalita(
          err instanceof Error
            ? err.message
            : "Tidak dapat terhubung ke backend Laravel (port 8001)."
        );
      } finally {
        if (active) setLoadingBalita(false);
      }
    }

    initData();
    return () => {
      active = false;
    };
  }, []);

  const balitaTerpilih = useMemo(() => {
    return (
      daftarBalita.find((b) => String(b.id_balita) === balitaId) ??
      daftarBalita[0] ??
      null
    );
  }, [daftarBalita, balitaId]);

  const usiaBulanTerhitung = useMemo(() => {
    if (!balitaTerpilih) return 0;
    return hitungUsiaBulan(balitaTerpilih.tanggal_lahir, tanggalUkur);
  }, [balitaTerpilih, tanggalUkur]);

  const hasilEvaluasi = useMemo(() => {
    const bb = parseFloat(beratBadan) || 0;
    const tb = parseFloat(tinggiBadan) || 0;
    const arm = parseFloat(lila) || 0;

    if (hasilApi?.status_gizi_ml) {
      const statusLower = hasilApi.status_gizi_ml.toLowerCase();
      const isRisk = statusLower !== "normal" || (arm > 0 && arm < 12.5);
      return {
        status: `Prediksi ML: ${statusLower.toUpperCase()}`,
        badgeClass: isRisk
          ? "bg-amber-50 text-amber-700"
          : "bg-emerald-50 text-emerald-700",
        rekomendasi:
          hasilApi.kader_medis?.alur_tindak_lanjut_dan_rujukan ||
          "Hasil klasifikasi dan rekomendasi Content-Based Filtering telah disimpan ke database.",
        perluRujukan: isRisk,
      };
    }

    if (bb <= 0 || tb <= 0) {
      return {
        status: "Belum Diukur",
        badgeClass: "bg-slate-100 text-slate-600",
        rekomendasi:
          "Lengkapi input Berat Badan (BB) dan Tinggi/Panjang Badan (TB/PB) untuk melihat evaluasi awal.",
        perluRujukan: false,
      };
    }

    if (arm > 0 && arm < 12.5) {
      return {
        status: "Perlu Evaluasi Gizi & Rujukan",
        badgeClass: "bg-rose-50 text-rose-700",
        rekomendasi:
          "LiLA di bawah ambang normal. Disarankan rujukan ke Puskesmas/Bidan Desa serta pemantauan ketat.",
        perluRujukan: true,
      };
    }

    return {
      status: "Siap Diproses ML & Rekomendasi",
      badgeClass: "bg-teal-50 text-[#008f80]",
      rekomendasi:
        "Saat disimpan, sistem akan mengirim data ke ML Service (5 kelas) dan menyusun rekomendasi Content-Based Filtering ke PostgreSQL.",
      perluRujukan: false,
    };
  }, [beratBadan, tinggiBadan, lila, hasilApi]);

  function handleReset() {
    setBeratBadan("");
    setTinggiBadan("");
    setLila("");
    setLingkarKepala("");
    setCatatanKlinis("");
    setPesanTersimpan(null);
    setPesanError(null);
    setHasilApi(null);
  }

  async function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setPesanTersimpan(null);
    setPesanError(null);

    if (!balitaTerpilih) {
      setPesanError("Pilih data balita terlebih dahulu.");
      return;
    }

    const bbVal = parseFloat(beratBadan);
    const tbVal = parseFloat(tinggiBadan);
    const lkVal = parseFloat(lingkarKepala || "47.0");
    const lilaVal = parseFloat(lila || "14.0");

    if (Number.isNaN(bbVal) || Number.isNaN(tbVal)) {
      setPesanError(
        "Berat badan dan tinggi badan wajib diisi dengan angka valid."
      );
      return;
    }

    setSubmitting(true);

    try {
      let activeToken = token;
      let activeKaderId = idKader;

      if (!activeToken) {
        const loginRes = await fetch(`${API_BASE_URL}/login`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Accept: "application/json",
          },
          body: JSON.stringify({
            email: "kader@poligizi.test",
            password: "password123",
          }),
        });
        const loginJson = await loginRes.json();
        if (!loginRes.ok || !loginJson.token) {
          throw new Error(loginJson.message || "Gagal login ulang ke API.");
        }
        activeToken = loginJson.token;
        activeKaderId = Number(loginJson.user?.profil?.id_kader ?? 1);
        setToken(activeToken);
        setIdKader(activeKaderId);
      }

      const caraPengukuran = usiaBulanTerhitung < 24 ? "telentang" : "berdiri";
      const catatanGabungan = [
        catatanKlinis?.trim(),
        edukasiPMT ? "[Edukasi & PMT dicatat]" : null,
        petugas ? `[Petugas: ${petugas}]` : null,
      ]
        .filter(Boolean)
        .join(" ");

      const res = await fetch(`${API_BASE_URL}/penimbangan`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${activeToken}`,
        },
        body: JSON.stringify({
          id_balita: balitaTerpilih.id_balita,
          id_kader: activeKaderId,
          tanggal_pengukuran: tanggalUkur,
          usia_bulan: usiaBulanTerhitung,
          berat_badan_kg: bbVal,
          tinggi_badan_cm: tbVal,
          lingkar_kepala_lk_cm: lkVal,
          lingkar_lengan_lila_cm: lilaVal,
          cara_pengukuran: caraPengukuran,
          catatan_petugas: catatanGabungan || null,
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(
          json.message || "Gagal menyimpan data penimbangan ke server."
        );
      }

      const createdPenimbangan = json.data;
      const latestHasil = Array.isArray(createdPenimbangan?.hasil_klasifikasi)
        ? createdPenimbangan.hasil_klasifikasi[0]
        : createdPenimbangan?.hasil_klasifikasi;

      const statusMl =
        json.content_based_filtering?.profile?.status_gizi ||
        latestHasil?.status_gizi_ml ||
        "normal";

      setHasilApi({
        status_gizi_ml: statusMl,
        confidence_percent:
          json.content_based_filtering?.confidence_percent ?? null,
        zscore_bbu: latestHasil?.zscore_bbu ?? null,
        zscore_tbu: latestHasil?.zscore_tbu ?? null,
        zscore_bbtb: latestHasil?.zscore_bbtb ?? null,
        kader_medis: json.rekomendasi_by_pov?.kader_medis ?? undefined,
      });

      setPesanTersimpan(
        `Penimbangan ${balitaTerpilih.nama_balita} (${bbVal} kg · ${tbVal} cm) berhasil diproses dan disimpan ke PostgreSQL. Status ML: ${String(statusMl).toUpperCase()}.`
      );

      setTimeout(() => {
        resultSectionRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "start",
        });
      }, 80);
    } catch (err) {
      setPesanError(
        err instanceof Error
          ? err.message
          : "Terjadi kesalahan saat mengirim data ke backend."
      );
    } finally {
      setSubmitting(false);
    }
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
                {balitaTerpilih?.posyandu_unit || "Posyandu Mawar RW 02"}
              </Link>
              <span>/</span>
              <span>Pelayanan Posyandu</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Penimbangan Rutin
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

              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Kader Pengukur: {petugas}
              </span>
            </div>
          </div>

          {/* Header Halaman */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                  <ClipboardCheck className="h-3.5 w-3.5" />
                  Antropometri Lapangan
                </span>
                <span className="text-xs text-slate-400">
                  · ML 5 Kelas + Content-Based Filtering (Kemenkes / KIA 2024)
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Form Entry Pengukuran & Deteksi Gizi
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Catat hasil pengukuran balita untuk deteksi status gizi otomatis,
                rekomendasi tindak lanjut, dan penyimpanan ke PostgreSQL.
              </p>
            </div>

            <div className="shrink-0">
              <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 sm:text-sm">
                Usia Terhitung: {usiaBulanTerhitung} Bulan
              </span>
            </div>
          </div>

          {/* Pesan Error API */}
          {(errorBalita || pesanError) && (
            <div className="flex items-start gap-3 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3.5 text-xs font-semibold text-rose-800 sm:px-5 sm:text-sm">
              <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0 text-rose-600" />
              <span>{pesanError || errorBalita}</span>
            </div>
          )}

          {/* Notifikasi Tersimpan */}
          {pesanTersimpan && (
            <div className="flex items-center justify-between gap-3 rounded-2xl border border-emerald-200 bg-emerald-50 px-4 py-3.5 text-xs font-semibold text-emerald-800 sm:px-5 sm:text-sm">
              <div className="flex items-center gap-2.5">
                <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                <span>{pesanTersimpan}</span>
              </div>
              <button
                className="text-xs underline hover:text-emerald-950"
                onClick={() => setPesanTersimpan(null)}
                type="button"
              >
                Tutup
              </button>
            </div>
          )}

          {/* Panel Hasil ML & Rekomendasi Setelah Simpan */}
          {hasilApi && (
            <section
              ref={resultSectionRef}
              className="scroll-mt-6 rounded-2xl border border-teal-200 bg-white p-5 shadow-2xs sm:p-6"
            >
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-3">
                <div className="flex items-center gap-2">
                  <Stethoscope className="h-5 w-5 text-[#008f80]" />
                  <h2 className="text-base font-bold text-slate-900">
                    {hasilApi.kader_medis?.judul ||
                      "Hasil Klasifikasi & Rekomendasi Tindak Lanjut"}
                  </h2>
                </div>
                <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-bold uppercase text-[#008f80]">
                  {hasilApi.status_gizi_ml || "normal"}
                  {hasilApi.confidence_percent != null
                    ? ` (${hasilApi.confidence_percent}%)`
                    : ""}
                </span>
              </div>

              {hasilApi.kader_medis?.ringkasan_status && (
                <p className="mt-3 text-xs font-medium text-slate-600 sm:text-sm">
                  {hasilApi.kader_medis.ringkasan_status}
                </p>
              )}

              <div className="mt-4 grid gap-4 md:grid-cols-2">
                <div className="rounded-xl bg-slate-50 p-4">
                  <p className="text-xs font-bold uppercase tracking-wide text-slate-700">
                    Pemantauan & Skrining Rutin
                  </p>
                  <ul className="mt-2.5 space-y-2.5 text-xs leading-relaxed text-slate-600 sm:text-sm">
                    {(hasilApi.kader_medis?.pemantauan_rutin || []).map(
                      (poin, idx) => {
                        const { isiUtama, rujukanKia } =
                          pisahkanRujukanKia(poin);
                        return (
                          <li
                            key={idx}
                            className="rounded-lg border border-slate-200/70 bg-white p-3"
                          >
                            <p>{isiUtama}</p>
                            {rujukanKia && (
                              <span className="mt-2 inline-block rounded-md bg-teal-50 px-2.5 py-0.5 text-[11px] font-semibold text-[#008f80]">
                                {rujukanKia}
                              </span>
                            )}
                          </li>
                        );
                      }
                    )}
                  </ul>
                </div>

                <div className="flex flex-col justify-between rounded-xl bg-amber-50/60 p-4">
                  <div>
                    <p className="text-xs font-bold uppercase tracking-wide text-amber-900">
                      Tindak Lanjut & Rujukan
                    </p>
                    {(() => {
                      const rawTindakLanjut =
                        hasilApi.kader_medis
                          ?.alur_tindak_lanjut_dan_rujukan || "-";
                      const { isiUtama, rujukanKia } =
                        pisahkanRujukanKia(rawTindakLanjut);
                      return (
                        <>
                          <p className="mt-2 text-xs leading-relaxed text-slate-700 sm:text-sm">
                            {isiUtama}
                          </p>
                          {rujukanKia && (
                            <span className="mt-3 inline-block rounded-md bg-amber-100/90 px-2.5 py-0.5 text-[11px] font-semibold text-amber-900">
                              {rujukanKia}
                            </span>
                          )}
                        </>
                      );
                    })()}
                  </div>
                </div>
              </div>
            </section>
          )}

          {/* Form Utama */}
          <form className="space-y-6" onSubmit={handleSimpan}>
            {/* Bagian 1: Identifikasi Balita & Tanggal */}
            <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00A896] text-xs font-bold text-white">
                    1
                  </span>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    Identifikasi Balita & Tanggal Pemeriksaan
                  </h2>
                </div>
                <span className="text-xs font-semibold text-[#008f80]">
                  Langkah 1 dari 2
                </span>
              </div>

              <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-12">
                <div className="md:col-span-6">
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="pilih-balita"
                  >
                    Pilih Balita (Nama / NIK)
                  </label>
                  <select
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    disabled={loadingBalita || daftarBalita.length === 0}
                    id="pilih-balita"
                    onChange={(e) => setBalitaId(e.target.value)}
                    value={balitaId}
                  >
                    {loadingBalita ? (
                      <option value="">Memuat data balita...</option>
                    ) : daftarBalita.length === 0 ? (
                      <option value="">Belum ada data balita di database</option>
                    ) : (
                      daftarBalita.map((b) => (
                        <option key={b.id_balita} value={String(b.id_balita)}>
                          {b.nama_balita} (NIK: {b.nik_balita})
                        </option>
                      ))
                    )}
                  </select>
                </div>

                <div className="md:col-span-3">
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="tanggal-ukur"
                  >
                    Tanggal Pengukuran
                  </label>
                  <input
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    id="tanggal-ukur"
                    onChange={(e) => setTanggalUkur(e.target.value)}
                    required
                    type="date"
                    value={tanggalUkur}
                  />
                </div>

                <div className="md:col-span-3">
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="petugas-ukur"
                  >
                    Kader Pengukur
                  </label>
                  <input
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    id="petugas-ukur"
                    onChange={(e) => setPetugas(e.target.value)}
                    required
                    type="text"
                    value={petugas}
                  />
                </div>
              </div>

              {/* Kartu Info Balita Terpilih */}
              {balitaTerpilih && (
                <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#00A896]/20 bg-[#00A896]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-3 sm:items-center">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#008f80] shadow-2xs">
                      <UserCheck className="h-5 w-5" />
                    </span>
                    <div className="min-w-0">
                      <p className="text-sm font-bold text-slate-900">
                        {balitaTerpilih.nama_balita}{" "}
                        <span className="font-normal text-slate-500">
                          · {usiaBulanTerhitung} Bulan (
                          {balitaTerpilih.jenis_kelamin === "L"
                            ? "Laki-Laki"
                            : "Perempuan"}
                          )
                        </span>
                      </p>
                      <p className="text-xs text-slate-600">
                        Orang Tua:{" "}
                        {balitaTerpilih.orang_tua?.nama_ibu || "Terdaftar"} ·
                        Posyandu: {balitaTerpilih.posyandu_unit}
                      </p>
                    </div>
                  </div>

                  <span className="inline-flex shrink-0 items-center gap-1.5 self-start rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#008f80] sm:self-center">
                    <ShieldCheck className="h-3.5 w-3.5" />
                    Data Balita Terverifikasi
                  </span>
                </div>
              )}
            </section>

            {/* Bagian 2: Parameter Antropometri & Klinis */}
            <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-slate-100 pb-4">
                <div className="flex items-center gap-2.5">
                  <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#00A896]/15 text-xs font-bold text-[#008f80]">
                    2
                  </span>
                  <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                    Parameter Antropometri & Klinis
                  </h2>
                </div>
                <span className="text-xs text-slate-400">
                  Posisi ukur otomatis:{" "}
                  {usiaBulanTerhitung < 24 ? "Telentang" : "Berdiri"}
                </span>
              </div>

              <div className="mt-5 grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {/* Berat Badan */}
                <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="text-xs font-bold text-slate-800"
                      htmlFor="berat-badan"
                    >
                      Berat Badan (BB)
                    </label>
                    <span className="rounded-md bg-[#00A896]/10 px-2 py-0.5 text-[11px] font-semibold text-[#008f80]">
                      BB/U
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                      id="berat-badan"
                      min="1"
                      onChange={(e) => setBeratBadan(e.target.value)}
                      placeholder="0.00"
                      required
                      step="0.01"
                      type="number"
                      value={beratBadan}
                    />
                    <span className="shrink-0 text-xs font-semibold text-slate-500">
                      kg
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                    <Scale className="h-3.5 w-3.5 shrink-0" />
                    <span>Timbangan digital 2 desimal</span>
                  </p>
                </div>

                {/* Tinggi / Panjang Badan */}
                <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="text-xs font-bold text-slate-800"
                      htmlFor="tinggi-badan"
                    >
                      Tinggi / PB
                    </label>
                    <span className="rounded-md bg-sky-50 px-2 py-0.5 text-[11px] font-semibold text-sky-700">
                      PB/TB
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                      id="tinggi-badan"
                      min="30"
                      onChange={(e) => setTinggiBadan(e.target.value)}
                      placeholder="0.0"
                      required
                      step="0.1"
                      type="number"
                      value={tinggiBadan}
                    />
                    <span className="shrink-0 text-xs font-semibold text-slate-500">
                      cm
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                    <Ruler className="h-3.5 w-3.5 shrink-0" />
                    <span>Alat ukur panjang/tinggi badan</span>
                  </p>
                </div>

                {/* LiLA */}
                <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="text-xs font-bold text-slate-800"
                      htmlFor="lila"
                    >
                      Lingkar Lengan (LiLA)
                    </label>
                    <span className="rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-amber-700">
                      LiLA
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                      id="lila"
                      min="5"
                      onChange={(e) => setLila(e.target.value)}
                      placeholder="0.0"
                      required
                      step="0.1"
                      type="number"
                      value={lila}
                    />
                    <span className="shrink-0 text-xs font-semibold text-slate-500">
                      cm
                    </span>
                  </div>
                  <p className="mt-2 flex items-center gap-1 text-[11px] text-slate-400">
                    <Activity className="h-3.5 w-3.5 shrink-0" />
                    <span>Pita ukur lengan atas balita</span>
                  </p>
                </div>

                {/* Lingkar Kepala */}
                <div className="min-w-0 rounded-xl border border-slate-100 bg-slate-50/60 p-4">
                  <div className="flex items-center justify-between gap-2">
                    <label
                      className="text-xs font-bold text-slate-800"
                      htmlFor="lingkar-kepala"
                    >
                      Lingkar Kepala
                    </label>
                    <span className="rounded-md bg-purple-50 px-2 py-0.5 text-[11px] font-semibold text-purple-700">
                      LK
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                      id="lingkar-kepala"
                      min="20"
                      onChange={(e) => setLingkarKepala(e.target.value)}
                      placeholder="0.0"
                      required
                      step="0.1"
                      type="number"
                      value={lingkarKepala}
                    />
                    <span className="shrink-0 text-xs font-semibold text-slate-500">
                      cm
                    </span>
                  </div>
                  <p className="mt-2 text-[11px] text-slate-400">
                    Pita non-elastis lingkar kepala
                  </p>
                </div>
              </div>

              {/* Catatan & PMT */}
              <div className="mt-5 grid grid-cols-1 gap-4 lg:grid-cols-12">
                <div className="lg:col-span-7">
                  <label
                    className="block text-xs font-semibold text-slate-700"
                    htmlFor="catatan-klinis"
                  >
                    Catatan Pemeriksaan & Edukasi Orang Tua
                  </label>
                  <textarea
                    className="mt-1.5 w-full rounded-xl border border-slate-200 bg-slate-50/60 p-3 text-sm text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    id="catatan-klinis"
                    onChange={(e) => setCatatanKlinis(e.target.value)}
                    placeholder="Tuliskan kondisi kesehatan anak, nafsu makan, atau saran tindak lanjut..."
                    rows={3}
                    value={catatanKlinis}
                  />
                </div>

                <div className="flex flex-col justify-between rounded-xl border border-slate-100 bg-slate-50/60 p-4 lg:col-span-5">
                  <div>
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-xs font-bold text-slate-800">
                        Status Pemrosesan Sistem
                      </span>
                      <span
                        className={`rounded-full px-2.5 py-1 text-xs font-semibold ${hasilEvaluasi.badgeClass}`}
                      >
                        {hasilEvaluasi.status}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-relaxed text-slate-600">
                      {hasilEvaluasi.rekomendasi}
                    </p>
                  </div>

                  <label className="mt-4 flex cursor-pointer items-center gap-2.5 border-t border-slate-200/70 pt-3 text-xs font-semibold text-slate-700">
                    <input
                      checked={edukasiPMT}
                      className="h-4 w-4 rounded border-slate-300 text-[#00A896] focus:ring-[#00A896]"
                      onChange={(e) => setEdukasiPMT(e.target.checked)}
                      type="checkbox"
                    />
                    <span>Pemberian PMT & edukasi MPASI dicatat</span>
                  </label>
                </div>
              </div>

              {hasilEvaluasi.perluRujukan && (
                <div className="mt-4 flex items-start gap-2.5 rounded-xl border border-rose-200 bg-rose-50 p-3.5 text-xs text-rose-800">
                  <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
                  <span>
                    Nilai pengukuran memerlukan perhatian khusus. Koordinasikan
                    hasil ini dengan bidan desa atau petugas gizi Puskesmas.
                  </span>
                </div>
              )}

              {/* Tombol Aksi Form */}
              <div className="mt-6 flex flex-col-reverse gap-2.5 border-t border-slate-100 pt-5 sm:flex-row sm:items-center sm:justify-end">
                <button
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                  disabled={submitting}
                  onClick={handleReset}
                  type="button"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Form</span>
                </button>
                <button
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] disabled:opacity-60 sm:w-auto"
                  disabled={submitting || loadingBalita || !balitaTerpilih}
                  type="submit"
                >
                  {submitting ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ClipboardCheck className="h-4 w-4" />
                  )}
                  <span>
                    {submitting
                      ? "Memproses & Menyimpan..."
                      : "Simpan Data Penimbangan"}
                  </span>
                </button>
              </div>
            </section>
          </form>
        </div>
      </main>
    </div>
  );
}