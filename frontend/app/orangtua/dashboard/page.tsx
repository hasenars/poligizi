"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  ArrowRight,
  Baby,
  CalendarDays,
  ChevronDown,
  CircleCheck,
  Clock3,
  Heart,
  Loader2,
  Ruler,
  Scale,
  Sparkles,
  Stethoscope,
} from "lucide-react";
import SidebarOrangTua from "@/components/SidebarOrangTua";
import { NotificationBell } from "@/components/NotificationBell";
import type { User } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface AturanRekomendasiApi {
  id_aturan?: number;
  status_gizi_target?: string;
  kelompok_usia_min?: number;
  kelompok_usia_max?: number;
  kondisi_riwayat_bb?: string;
  teks_edukasi_gizi?: string;
  teks_pmt_lokal?: string;
  tindak_lanjut_rujukan?: string;
}

interface RekomendasiBalitaApi {
  id_rekomendasi?: number;
  id_hasil?: number;
  id_aturan?: number;
  detail_saran_tindak_lanjut?: string;
  tanggal_generasi?: string;
  aturan_rekomendasi?: AturanRekomendasiApi;
}

interface HasilKlasifikasiApi {
  id_hasil?: number;
  id_penimbangan?: number;
  zscore_bbu?: number | null;
  zscore_tbu?: number | null;
  zscore_bbtb?: number | null;
  status_gizi_ml?: string;
  status_stunting?: string;
  status_wasting?: string;
  status_weight_category?: string;
  is_flagged?: boolean;
  catatan_petugas?: string | null;
  rekomendasi_balita?: RekomendasiBalitaApi[];
}

interface PenimbanganApi {
  id_penimbangan: number;
  id_balita: number;
  id_kader?: number;
  tanggal_pengukuran: string;
  usia_bulan: number;
  berat_badan_kg: number;
  tinggi_badan_cm: number;
  lingkar_kepala_lk_cm?: number | null;
  lingkar_lengan_lila_cm?: number | null;
  cara_pengukuran?: string;
  catatan_petugas?: string | null;
  created_at?: string;
  hasil_klasifikasi?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null;
}

interface BalitaDashboardApi {
  id_balita: number;
  id_orangtua?: number;
  nik_balita: string;
  nama_balita: string;
  tanggal_lahir: string;
  jenis_kelamin: "L" | "P";
  bb_lahir_kg?: number;
  tb_lahir_cm?: number;
  posyandu_unit?: string;
  penimbangan?: PenimbanganApi[];
}

interface SegmenRekomendasi {
  label: string | null;
  teks: string;
  badgeClass: string;
}

const measurementCards = [
  {
    label: "Berat Badan",
    key: "bb",
    unit: "kg",
    icon: Scale,
    style: "bg-teal-50 text-[#008f80]",
  },
  {
    label: "Tinggi Badan",
    key: "tb",
    unit: "cm",
    icon: Ruler,
    style: "bg-sky-50 text-sky-700",
  },
  {
    label: "Lingkar Kepala",
    key: "lk",
    unit: "cm",
    icon: Baby,
    style: "bg-violet-50 text-violet-700",
  },
  {
    label: "Lingkar Lengan",
    key: "lila",
    unit: "cm",
    icon: Heart,
    style: "bg-amber-50 text-amber-700",
  },
] as const;

function formatTanggalIndo(tanggal?: string): string {
  if (!tanggal) return "Belum ada pengukuran";
  const d = new Date(tanggal);
  if (Number.isNaN(d.getTime())) return tanggal;
  return d.toLocaleDateString("id-ID", {
    day: "numeric",
    month: "long",
    year: "numeric",
  });
}

function formatStatusGizi(status?: string): string {
  if (!status) return "Belum Diklasifikasi";
  const s = status.toLowerCase();
  if (s === "normal") return "Gizi Baik / Normal";
  if (s === "stunting") return "Perlu Perhatian (Stunting)";
  if (s === "underweight") return "Berat Badan Kurang (Underweight)";
  if (s === "wasting") return "Gizi Kurang (Wasting)";
  if (s === "overweight") return "Risiko Gizi Lebih (Overweight)";
  return status.toUpperCase();
}

function ekstrakKlasifikasi(
  raw?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null
): HasilKlasifikasiApi | null {
  if (!raw) return null;
  if (Array.isArray(raw)) {
    return raw[0] ?? null;
  }
  return raw;
}

function gayaBadgeLabel(label: string): string {
  const lower = label.toLowerCase();
  if (lower.includes("pemantauan")) {
    return "bg-sky-100 text-sky-800";
  }
  if (lower.includes("tindak lanjut") || lower.includes("rujukan")) {
    return "bg-amber-100 text-amber-900";
  }
  if (lower.includes("usia")) {
    return "bg-indigo-100 text-indigo-800";
  }
  return "bg-emerald-100 text-emerald-800";
}

function parseDetailRekomendasi(detail?: string): {
  tagHeader: string | null;
  segmen: SegmenRekomendasi[];
  rujukanKia: string | null;
} {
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

export default function OrangTuaDashboardPage() {
  const [loading, setLoading] = useState<boolean>(true);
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

  useEffect(() => {
    let active = true;

    async function fetchDashboardOrtu() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const ortuToken = localStorage.getItem("poligizi_ortu_token") ?? "";

        if (!ortuToken) {
          window.location.href = "/login";
          return;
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
            dashJson.message || "Gagal mengambil data dashboard orang tua."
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
          setSelectedChildId(anakList[0].id_balita);
        }
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Gagal memuat data dari server Laravel."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchDashboardOrtu();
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

  const latestMeasurement = useMemo(() => {
    const list = selectedChild?.penimbangan ?? [];
    if (list.length === 0) return null;
    return [...list].sort((a, b) => {
      const timeDiff =
        new Date(b.tanggal_pengukuran).getTime() -
        new Date(a.tanggal_pengukuran).getTime();
      if (timeDiff !== 0) return timeDiff;
      return b.id_penimbangan - a.id_penimbangan;
    })[0];
  }, [selectedChild]);

  const latestKlasifikasi = ekstrakKlasifikasi(
    latestMeasurement?.hasil_klasifikasi
  );
  const rekomendasiList = latestKlasifikasi?.rekomendasi_balita ?? [];
  const catatanPetugas =
    latestKlasifikasi?.catatan_petugas ||
    latestMeasurement?.catatan_petugas ||
    null;

  const measurementValues = {
    bb: latestMeasurement?.berat_badan_kg ?? null,
    tb: latestMeasurement?.tinggi_badan_cm ?? null,
    lk: latestMeasurement?.lingkar_kepala_lk_cm ?? null,
    lila: latestMeasurement?.lingkar_lengan_lila_cm ?? null,
  };

  const namaPanggilanOrtu = parentUser.nama.split(" ").slice(0, 2).join(" ");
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
              <span className="font-semibold text-slate-700">Dashboard</span>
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
                Pemantauan Tumbuh Kembang Anak
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Selamat datang, Ibu {namaPanggilanOrtu}
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Pantau hasil penimbangan terbaru dan panduan gizi harian untuk si
                kecil.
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
                    setSelectedChildId(Number(event.target.value))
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
              <span>Memuat data tumbuh kembang dari server...</span>
            </div>
          ) : !selectedChild ? (
            <div className="rounded-3xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Belum ada data balita yang terhubung dengan akun orang tua ini.
            </div>
          ) : (
            <>
              <section className="mb-6 overflow-hidden rounded-3xl bg-gradient-to-br from-[#00A896] to-[#078f83] p-5 text-white shadow-sm sm:p-7">
                <div className="flex flex-col gap-5 sm:flex-row sm:items-center sm:justify-between">
                  <div className="flex items-start gap-4">
                    <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-white/15">
                      <Baby aria-hidden="true" className="h-6 w-6" />
                    </span>
                    <div>
                      <p className="text-sm text-teal-50">
                        Ringkasan tumbuh kembang
                      </p>
                      <h2 className="mt-1 text-xl font-bold sm:text-2xl">
                        Ananda {selectedChild.nama_balita}
                      </h2>
                      <p className="mt-1 text-sm text-teal-50">
                        {latestMeasurement
                          ? `${latestMeasurement.usia_bulan} Bulan`
                          : "Usia tercatat"}{" "}
                        ·{" "}
                        {selectedChild.jenis_kelamin === "L"
                          ? "Laki-laki"
                          : "Perempuan"}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 self-start rounded-full border border-white/30 bg-white/15 px-3.5 py-2 text-sm font-semibold sm:self-center">
                    <CircleCheck aria-hidden="true" className="h-4 w-4" />
                    {formatStatusGizi(latestKlasifikasi?.status_gizi_ml)}
                  </div>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-x-2 gap-y-1 border-t border-white/20 pt-4 text-sm text-teal-50">
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  Pengukuran terakhir
                  <span className="font-semibold text-white">
                    {formatTanggalIndo(latestMeasurement?.tanggal_pengukuran)}
                  </span>
                </div>
              </section>

              <section aria-labelledby="measurement-heading" className="mb-6">
                <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                  <div>
                    <h2
                      className="text-lg font-bold tracking-tight text-slate-900"
                      id="measurement-heading"
                    >
                      Hasil penimbangan terakhir
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Catatan pengukuran di{" "}
                      {selectedChild.posyandu_unit || "Posyandu Mawar RW 02"}
                    </p>
                  </div>
                  {latestMeasurement && (
                    <span className="text-xs font-medium text-slate-400">
                      Usia saat ukur: {latestMeasurement.usia_bulan} bulan
                    </span>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-3 sm:grid-cols-4 sm:gap-4">
                  {measurementCards.map(
                    ({ label, key, unit, icon: Icon, style }) => (
                      <article
                        className="rounded-2xl border border-slate-100 bg-white p-4 shadow-sm sm:p-5"
                        key={key}
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`flex h-9 w-9 items-center justify-center rounded-xl ${style}`}
                          >
                            <Icon aria-hidden="true" className="h-4 w-4" />
                          </span>
                          <span className="text-right text-xs font-medium text-slate-400">
                            {label}
                          </span>
                        </div>
                        <p className="mt-4 text-2xl font-bold tracking-tight text-slate-900">
                          {measurementValues[key] ?? "—"}
                          <span className="ml-1 text-sm font-medium text-slate-500">
                            {unit}
                          </span>
                        </p>
                      </article>
                    )
                  )}
                </div>
              </section>

              <div className="grid gap-5 lg:grid-cols-[1.4fr_1fr]">
                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-start gap-3">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#008f80]">
                      <Sparkles aria-hidden="true" className="h-5 w-5" />
                    </span>
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                        Catatan kader & anjuran harian
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">
                        Panduan Gizi & Pola Makan di Rumah
                      </h2>
                    </div>
                  </div>

                  <div className="mt-5 rounded-xl bg-slate-50 p-4">
                    <p className="flex items-center gap-2 text-sm font-semibold text-slate-700">
                      <Stethoscope
                        aria-hidden="true"
                        className="h-4 w-4 text-[#008f80]"
                      />
                      Catatan petugas Posyandu
                    </p>
                    <p className="mt-2 text-sm leading-6 text-slate-600">
                      {catatanPetugas ||
                        "Belum ada catatan khusus dari kader pada pengukuran ini."}
                    </p>
                  </div>

                  <div className="mt-4 space-y-4">
                    {rekomendasiList.length > 0 ? (
                      rekomendasiList.map((rek, idx) => {
                        const rawDetail =
                          rek.detail_saran_tindak_lanjut ||
                          rek.aturan_rekomendasi?.teks_edukasi_gizi ||
                          "";
                        const { tagHeader, segmen, rujukanKia } =
                          parseDetailRekomendasi(rawDetail);

                        return (
                          <div
                            key={rek.id_rekomendasi ?? idx}
                            className="rounded-xl border border-slate-200/80 bg-white p-4 shadow-2xs"
                          >
                            {tagHeader && (
                              <span className="inline-block rounded-md bg-teal-100/90 px-2.5 py-0.5 text-xs font-bold text-[#007f72]">
                                {tagHeader}
                              </span>
                            )}

                            <div className="mt-3 space-y-2.5">
                              {segmen.map((bagian, sIdx) => (
                                <div
                                  key={sIdx}
                                  className="rounded-lg bg-slate-50/90 p-3 text-sm leading-6 text-slate-700"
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

                            {rujukanKia && (
                              <span className="mt-3 inline-block rounded-md bg-amber-100/90 px-2.5 py-1 text-[11px] font-semibold text-amber-900">
                                Acuan: {rujukanKia}
                              </span>
                            )}
                          </div>
                        );
                      })
                    ) : (
                      <p className="text-sm leading-6 text-slate-600">
                        Pertahankan jadwal makan teratur dengan sumber protein
                        hewani setiap hari, sayur, buah, serta pantau pertumbuhan
                        anak setiap bulan di Posyandu.
                      </p>
                    )}
                  </div>

                  <Link
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl border border-[#00A896]/25 px-4 py-2 text-sm font-semibold text-[#008f80] transition hover:bg-[#00A896]/5"
                    href="/orangtua/kurva-riwayat"
                  >
                    Lihat kurva & riwayat
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </section>

                <section className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                        Jangan lupa
                      </p>
                      <h2 className="mt-1 text-lg font-bold text-slate-900">
                        Jadwal Posyandu
                      </h2>
                    </div>
                    <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-amber-50 text-amber-700">
                      <CalendarDays aria-hidden="true" className="h-5 w-5" />
                    </span>
                  </div>

                  <div className="mt-5 rounded-xl border border-teal-100 bg-teal-50/70 p-4">
                    <div className="flex items-center gap-2 text-sm font-semibold text-[#007f72]">
                      <Clock3 aria-hidden="true" className="h-4 w-4" />
                      Pemantauan Bulanan
                    </div>
                    <p className="mt-2 text-lg font-bold text-slate-900">
                      Jadwal Posyandu Berikutnya
                    </p>
                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      Pukul 08.00–11.00 WIB (Bawa Buku KIA)
                    </p>
                  </div>

                  <div className="mt-4">
                    <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
                      Lokasi
                    </p>
                    <p className="mt-1 text-sm font-semibold text-slate-700">
                      {selectedChild.posyandu_unit || "Posyandu Mawar RW 02"}
                    </p>
                    <p className="mt-1 text-sm leading-5 text-slate-500">
                      Kelurahan Padangsari, Banyumanik
                    </p>
                  </div>

                  <Link
                    className="mt-5 inline-flex min-h-11 items-center gap-2 rounded-xl px-1 py-2 text-sm font-semibold text-[#008f80] transition hover:text-[#006f64]"
                    href="/orangtua/jadwal"
                  >
                    Lihat semua jadwal
                    <ArrowRight aria-hidden="true" className="h-4 w-4" />
                  </Link>
                </section>
              </div>
            </>
          )}
        </div>
      </main>
    </>
  );
}