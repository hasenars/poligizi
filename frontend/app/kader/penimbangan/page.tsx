"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Activity,
  AlertTriangle,
  Bell,
  CheckCircle2,
  ClipboardCheck,
  RotateCcw,
  Ruler,
  Scale,
  ShieldCheck,
  UserCheck,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";

interface BalitaPilihan {
  id: string;
  nama: string;
  nik: string;
  usiaBulan: number;
  jenisKelamin: "Laki-Laki" | "Perempuan";
  namaOrangTua: string;
  rtRw: string;
  terverifikasi: boolean;
}

const daftarBalita: BalitaPilihan[] = [
  {
    id: "BLT-001",
    nama: "Muhammad Bilal Al-Fatih",
    nik: "3271038491020001",
    usiaBulan: 24,
    jenisKelamin: "Laki-Laki",
    namaOrangTua: "Ny. Rahmawati",
    rtRw: "RT 02 / RW 04",
    terverifikasi: true,
  },
  {
    id: "BLT-002",
    nama: "Aisyah Putri Maharani",
    nik: "3271038491020002",
    usiaBulan: 18,
    jenisKelamin: "Perempuan",
    namaOrangTua: "Ny. Nurul Hidayah",
    rtRw: "RT 01 / RW 04",
    terverifikasi: true,
  },
  {
    id: "BLT-003",
    nama: "Raka Pratama Wijaya",
    nik: "3271038491020003",
    usiaBulan: 26,
    jenisKelamin: "Laki-Laki",
    namaOrangTua: "Ny. Dian Kusuma",
    rtRw: "RT 03 / RW 04",
    terverifikasi: true,
  },
  {
    id: "BLT-004",
    nama: "Nadia Khairunnisa",
    nik: "3271038491020004",
    usiaBulan: 19,
    jenisKelamin: "Perempuan",
    namaOrangTua: "Ny. Erna Susanti",
    rtRw: "RT 01 / RW 04",
    terverifikasi: false,
  },
];

export default function KaderPenimbanganPage() {
  const [balitaId, setBalitaId] = useState<string>(daftarBalita[0].id);
  const [tanggalUkur, setTanggalUkur] = useState<string>("2026-12-01");
  const [petugas, setPetugas] = useState<string>("Ibu Siti Rahayu");
  const [beratBadan, setBeratBadan] = useState<string>("10.20");
  const [tinggiBadan, setTinggiBadan] = useState<string>("82.5");
  const [lila, setLila] = useState<string>("14.2");
  const [lingkarKepala, setLingkarKepala] = useState<string>("47.5");
  const [edukasiPMT, setEdukasiPMT] = useState<boolean>(true);
  const [catatanKlinis, setCatatanKlinis] = useState<string>(
    "Anak aktif, nafsu makan baik, lanjutkan MPASI tinggi protein hewani."
  );
  const [pesanTersimpan, setPesanTersimpan] = useState<string | null>(null);

  const balitaTerpilih = useMemo(() => {
    return daftarBalita.find((b) => b.id === balitaId) ?? daftarBalita[0];
  }, [balitaId]);

  const hasilEvaluasi = useMemo(() => {
    const bb = parseFloat(beratBadan) || 0;
    const tb = parseFloat(tinggiBadan) || 0;
    const arm = parseFloat(lila) || 0;

    if (bb <= 0 || tb <= 0) {
      return {
        status: "Belum Diukur",
        badgeClass: "bg-slate-100 text-slate-600",
        rekomendasi: "Lengkapi input Berat Badan (BB) dan Tinggi/Panjang Badan (TB/PB) untuk melihat evaluasi awal.",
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

    if (bb < 9.5 || tb < 78) {
      return {
        status: "Risiko Stunting / Perlu Pemantauan",
        badgeClass: "bg-amber-50 text-amber-700",
        rekomendasi:
          "Berikan edukasi gizi seimbang, pemantauan berat badan berkala, dan PMT sesuai jadwal Posyandu.",
        perluRujukan: false,
      };
    }

    return {
      status: "Normal Gizi Baik",
      badgeClass: "bg-emerald-50 text-emerald-700",
      rekomendasi:
        "Pertumbuhan terpantau baik. Pertahankan pola makan bergizi lengkap dan jadwal imunisasi/posyandu rutin.",
      perluRujukan: false,
    };
  }, [beratBadan, tinggiBadan, lila]);

  function handleReset() {
    setBeratBadan("");
    setTinggiBadan("");
    setLila("");
    setLingkarKepala("");
    setCatatanKlinis("");
    setPesanTersimpan(null);
  }

  function handleSimpan(e: React.FormEvent) {
    e.preventDefault();
    setPesanTersimpan(
      `Data penimbangan ${balitaTerpilih.nama} (${beratBadan || "0"} kg · ${tinggiBadan || "0"} cm) berhasil disimpan.`
    );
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
                Posyandu Mawar 04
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
                  · Standar Kemenkes RI & WHO
                </span>
              </div>
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Form Entry Pengukuran & Deteksi Gizi
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Catat hasil pengukuran fisik bulanan balita untuk pemantauan
                status gizi dan tindak lanjut kader.
              </p>
            </div>

            <div className="shrink-0">
              <span className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-4 py-2.5 text-xs font-semibold text-slate-700 sm:text-sm">
                Periode: Desember 2026
              </span>
            </div>
          </div>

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
                    id="pilih-balita"
                    onChange={(e) => setBalitaId(e.target.value)}
                    value={balitaId}
                  >
                    {daftarBalita.map((b) => (
                      <option key={b.id} value={b.id}>
                        {b.nama} (NIK: {b.nik})
                      </option>
                    ))}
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
              <div className="mt-4 flex flex-col gap-3 rounded-xl border border-[#00A896]/20 bg-[#00A896]/5 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="flex items-start gap-3 sm:items-center">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-[#008f80] shadow-2xs">
                    <UserCheck className="h-5 w-5" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-sm font-bold text-slate-900">
                      {balitaTerpilih.nama}{" "}
                      <span className="font-normal text-slate-500">
                        · {balitaTerpilih.usiaBulan} Bulan (
                        {balitaTerpilih.jenisKelamin})
                      </span>
                    </p>
                    <p className="text-xs text-slate-600">
                      Orang Tua: {balitaTerpilih.namaOrangTua} · Wilayah:{" "}
                      {balitaTerpilih.rtRw}
                    </p>
                  </div>
                </div>

                <span
                  className={`inline-flex shrink-0 items-center gap-1.5 self-start rounded-full px-3 py-1 text-xs font-semibold sm:self-center ${
                    balitaTerpilih.terverifikasi
                      ? "bg-white text-[#008f80]"
                      : "bg-amber-50 text-amber-700"
                  }`}
                >
                  <ShieldCheck className="h-3.5 w-3.5" />
                  {balitaTerpilih.terverifikasi
                    ? "Data Balita Terverifikasi"
                    : "Perlu Verifikasi Data"}
                </span>
              </div>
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
                  Isi nilai pengukuran terbaru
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
                      min="0"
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
                      PB/U
                    </span>
                  </div>
                  <div className="mt-3 flex items-baseline gap-2">
                    <input
                      className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-lg font-bold text-slate-900 focus:border-[#00A896] focus:outline-none"
                      id="tinggi-badan"
                      min="0"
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
                    <span>Alat ukur tinggi standar WHO</span>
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
                      min="0"
                      onChange={(e) => setLila(e.target.value)}
                      placeholder="0.0"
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
                      min="0"
                      onChange={(e) => setLingkarKepala(e.target.value)}
                      placeholder="0.0"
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
                        Evaluasi Awal Status Gizi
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
                  onClick={handleReset}
                  type="button"
                >
                  <RotateCcw className="h-4 w-4" />
                  <span>Reset Form</span>
                </button>
                <button
                  className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-5 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                  type="submit"
                >
                  <ClipboardCheck className="h-4 w-4" />
                  <span>Simpan Data Penimbangan</span>
                </button>
              </div>
            </section>
          </form>
        </div>
      </main>
    </div>
  );
}