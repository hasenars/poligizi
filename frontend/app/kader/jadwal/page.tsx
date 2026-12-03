"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import {
  Bell,
  Calendar as CalendarIcon,
  CalendarCheck,
  CheckCircle2,
  Clock,
  Download,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Users,
  X,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";

interface JadwalPosyanduItem {
  id: string;
  judul: string;
  tanggalLabel: string;
  tanggalAngka: number;
  hari: string;
  waktu: string;
  lokasi: string;
  petugasKader: number;
  targetBalita: number;
  status: "Terjadwal" | "Selesai" | "Persiapan";
  catatan: string;
}

const jadwalAwal: JadwalPosyanduItem[] = [
  {
    id: "JDW-001",
    judul: "Posyandu Balita & Penimbangan Rutin",
    tanggalLabel: "13 Nov 2026",
    tanggalAngka: 13,
    hari: "Jumat",
    waktu: "08.00 – 11.00 WIB",
    lokasi: "Balai RW 04 Kelurahan Sukamaju",
    petugasKader: 16,
    targetBalita: 310,
    status: "Terjadwal",
    catatan: "Penimbangan BB/TB, pengukuran LiLA, edukasi MPASI & PMT.",
  },
  {
    id: "JDW-002",
    judul: "Kunjungan Rumah & Pemantauan Kasus Gizi",
    tanggalLabel: "18 Nov 2026",
    tanggalAngka: 18,
    hari: "Rabu",
    waktu: "09.00 – 12.00 WIB",
    lokasi: "Wilayah RT 01 – RT 04 RW 04",
    petugasKader: 6,
    targetBalita: 34,
    status: "Persiapan",
    catatan: "Pendampingan balita risiko stunting & balita tidak hadir.",
  },
  {
    id: "JDW-003",
    judul: "Posyandu Balita Periode Oktober",
    tanggalLabel: "04 Nov 2026",
    tanggalAngka: 4,
    hari: "Rabu",
    waktu: "08.00 – 11.30 WIB",
    lokasi: "Balai RW 04 Kelurahan Sukamaju",
    petugasKader: 16,
    targetBalita: 285,
    status: "Selesai",
    catatan: "248 balita terukur dan data sudah tersinkronisasi.",
  },
];

const hariKalender = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];

const selKalenderNovember = [
  { day: 2, active: false, event: false },
  { day: 3, active: false, event: false },
  { day: 4, active: false, event: true },
  { day: 5, active: false, event: false },
  { day: 6, active: false, event: false },
  { day: 7, active: false, event: false },
  { day: 8, active: false, event: false },
  { day: 9, active: false, event: false },
  { day: 10, active: false, event: false },
  { day: 11, active: false, event: false },
  { day: 12, active: false, event: false },
  { day: 13, active: true, event: true },
  { day: 14, active: false, event: false },
  { day: 15, active: false, event: false },
  { day: 16, active: false, event: false },
  { day: 17, active: false, event: false },
  { day: 18, active: false, event: true },
  { day: 19, active: false, event: false },
  { day: 20, active: false, event: false },
  { day: 21, active: false, event: false },
  { day: 22, active: false, event: false },
  { day: 23, active: false, event: false },
  { day: 24, active: false, event: false },
  { day: 25, active: false, event: false },
  { day: 26, active: false, event: false },
  { day: 27, active: false, event: false },
  { day: 28, active: false, event: false },
  { day: 29, active: false, event: false },
  { day: 30, active: false, event: false },
  { day: 1, active: false, event: false },
  { day: 2, active: false, event: false },
  { day: 3, active: false, event: false },
  { day: 4, active: false, event: false },
  { day: 5, active: false, event: false },
];

function StatusJadwalBadge({ status }: { status: JadwalPosyanduItem["status"] }) {
  if (status === "Terjadwal") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
        <span className="h-1.5 w-1.5 rounded-full bg-[#00A896]" />
        Terjadwal
      </span>
    );
  }
  if (status === "Persiapan") {
    return (
      <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
        <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
        Persiapan
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-600">
      <span className="h-1.5 w-1.5 rounded-full bg-slate-400" />
      Selesai
    </span>
  );
}

export default function KaderJadwalPage() {
  const [daftarJadwal, setDaftarJadwal] =
    useState<JadwalPosyanduItem[]>(jadwalAwal);
  const [tanggalDipilih, setTanggalDipilih] = useState<number>(13);
  const [sinkronStatus, setSinkronStatus] = useState<string | null>(null);
  const [modalTerbuka, setModalTerbuka] = useState(false);

  const [judulBaru, setJudulBaru] = useState("");
  const [tanggalBaru, setTanggalBaru] = useState("20 Nov 2026");
  const [waktuBaru, setWaktuBaru] = useState("08.00 – 11.00 WIB");
  const [lokasiBaru, setLokasiBaru] = useState(
    "Balai RW 04 Kelurahan Sukamaju"
  );
  const [targetBaru, setTargetBaru] = useState("310");

  const jadwalTerdekat = useMemo(() => {
    return (
      daftarJadwal.find((item) => item.tanggalAngka === tanggalDipilih) ??
      daftarJadwal[0]
    );
  }, [daftarJadwal, tanggalDipilih]);

  function handleSinkronKalender() {
    setSinkronStatus("Kalender Posyandu tersinkronisasi.");
    setTimeout(() => {
      setSinkronStatus(null);
    }, 3000);
  }

  function handleTambahJadwal(e: React.FormEvent) {
    e.preventDefault();
    if (!judulBaru.trim()) return;

    const angka = parseInt(tanggalBaru, 10) || 20;
    const itemBaru: JadwalPosyanduItem = {
      id: `JDW-00${daftarJadwal.length + 1}`,
      judul: judulBaru.trim(),
      tanggalLabel: tanggalBaru.trim(),
      tanggalAngka: angka,
      hari: "Jumat",
      waktu: waktuBaru.trim(),
      lokasi: lokasiBaru.trim(),
      petugasKader: 16,
      targetBalita: Number(targetBaru) || 310,
      status: "Terjadwal",
      catatan: "Jadwal kegiatan Posyandu baru telah ditambahkan.",
    };

    setDaftarJadwal((prev) => [itemBaru, ...prev]);
    setTanggalDipilih(angka);
    setJudulBaru("");
    setModalTerbuka(false);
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
              <span>Operasional</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Jadwal & Agenda
              </span>
            </div>

            <div className="flex items-center gap-3">
              {sinkronStatus && (
                <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                  {sinkronStatus}
                </span>
              )}

              <button
                aria-label="Notifikasi"
                className="relative flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-slate-100 bg-slate-50 text-slate-600 transition hover:bg-slate-100"
                type="button"
              >
                <Bell className="h-4 w-4" />
                <span className="absolute top-2 right-2 h-2 w-2 rounded-full bg-rose-500" />
              </button>

              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Kader: Ibu Siti Rahayu
              </span>
            </div>
          </div>

          {/* Header Halaman & Tombol Aksi */}
          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Jadwal & Agenda Posyandu
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Atur jadwal kegiatan Posyandu, pembagian tugas kader, dan
                pengingat otomatis ke orang tua balita.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={handleSinkronKalender}
                type="button"
              >
                <RefreshCw className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Sinkronisasi Google Calendar</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={() => setModalTerbuka(true)}
                type="button"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Buat Jadwal Posyandu Baru</span>
              </button>
            </div>
          </div>

          {/* Kartu Ringkasan Operasional */}
          <section
            aria-label="Ringkasan jadwal Posyandu"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <CalendarCheck className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  Aktif
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Jadwal Terdekat
              </p>
              <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
                {jadwalTerdekat.tanggalLabel}
              </p>
              <p className="mt-1 truncate text-xs text-slate-500">
                {jadwalTerdekat.waktu}
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                  <Users className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-[#00A896]/10 px-2.5 py-1 text-xs font-semibold text-[#008f80]">
                  100% Terdata
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Target Sasaran
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  310
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Balita
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">
                Wilayah Posyandu Mawar 04
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                  <CheckCircle2 className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-sky-50 px-2.5 py-1 text-xs font-semibold text-sky-700">
                  +2 Bidan
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Kader Bertugas
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  16
                </span>
                <span className="text-xs font-medium text-slate-500">Kader</span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">
                Pelayanan 5 Langkah Posyandu
              </p>
            </div>

            <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div className="flex items-start justify-between gap-2">
                <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                  <Send className="h-5 w-5" />
                </span>
                <span className="rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
                  97.9%
                </span>
              </div>
              <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Pengingat Terkirim
              </p>
              <div className="mt-1 flex items-baseline gap-1.5">
                <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                  285
                </span>
                <span className="text-xs font-medium text-slate-500">
                  Undangan
                </span>
              </div>
              <p className="mt-1 truncate text-xs text-slate-500">
                Notifikasi jadwal orang tua
              </p>
            </div>
          </section>

          {/* Banner Panduan Pelaksanaan */}
          <div className="flex flex-col gap-3 rounded-2xl border border-[#00A896]/20 bg-[#00A896]/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
            <div className="min-w-0">
              <span className="inline-block rounded-full bg-[#00A896] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                Panduan Operasional
              </span>
              <h2 className="mt-1.5 text-sm font-bold text-slate-900 sm:text-base">
                SOP Penimbangan Balita & Pencegahan Stunting
              </h2>
              <p className="mt-0.5 text-xs text-slate-600 sm:text-sm">
                Pastikan alat ukur BB/TB dikalibrasi sebelum kegiatan dimulai
                dan koordinasikan PMT bersama bidan pendamping.
              </p>
            </div>
            <button
              className="inline-flex shrink-0 items-center justify-center gap-2 rounded-xl bg-white px-4 py-2.5 text-xs font-semibold text-[#008f80] shadow-2xs transition hover:bg-slate-50 sm:text-sm"
              onClick={() => window.print()}
              type="button"
            >
              <Download className="h-4 w-4" />
              <span>Unduh SOP Lengkap</span>
            </button>
          </div>

          {/* Grid Utama: Kalender & Daftar Agenda + Preview Pesan */}
          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            {/* Kolom Kiri: Kalender & Daftar Kegiatan */}
            <section className="min-w-0 space-y-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 xl:col-span-8">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                    Kalender Kegiatan Posyandu
                  </h2>
                  <p className="text-xs text-slate-500">
                    Pilih tanggal bertanda titik teal untuk melihat detail
                    agenda
                  </p>
                </div>
                <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                  November 2026
                </span>
              </div>

              {/* Grid Kalender Responsif */}
              <div className="overflow-x-auto">
                <div className="min-w-[440px]">
                  <div className="grid grid-cols-7 gap-1.5 text-center text-[11px] font-semibold text-slate-400">
                    {hariKalender.map((hari) => (
                      <div className="py-1.5" key={hari}>
                        {hari}
                      </div>
                    ))}
                  </div>

                  <div className="mt-1 grid grid-cols-7 gap-1.5">
                    {selKalenderNovember.map((sel, idx) => {
                      const terpilih = sel.day === tanggalDipilih && idx < 30;
                      return (
                        <button
                          className={`flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition ${
                            terpilih
                              ? "border-[#00A896] bg-[#00A896] text-white shadow-2xs"
                              : sel.event
                                ? "border-[#00A896]/30 bg-[#00A896]/5 text-slate-900 hover:bg-[#00A896]/10"
                                : "border-slate-100 bg-white text-slate-700 hover:bg-slate-50"
                          }`}
                          key={`${sel.day}-${idx}`}
                          onClick={() => setTanggalDipilih(sel.day)}
                          type="button"
                        >
                          <span>{sel.day}</span>
                          {sel.event && (
                            <span
                              className={`mt-1 h-1.5 w-1.5 rounded-full ${
                                terpilih ? "bg-white" : "bg-[#00A896]"
                              }`}
                            />
                          )}
                        </button>
                      );
                    })}
                  </div>
                </div>
              </div>

              {/* Daftar Agenda Terjadwal */}
              <div className="border-t border-slate-100 pt-5">
                <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                  Daftar Agenda Posyandu
                </h3>
                <div className="mt-3 space-y-3">
                  {daftarJadwal.map((item) => (
                    <div
                      className="rounded-xl border border-slate-100 bg-slate-50/70 p-4"
                      key={item.id}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2">
                        <div className="min-w-0">
                          <p className="text-sm font-bold text-slate-900">
                            {item.judul}
                          </p>
                          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                            <span className="inline-flex items-center gap-1">
                              <CalendarIcon className="h-3.5 w-3.5 text-[#008f80]" />
                              {item.hari}, {item.tanggalLabel}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <Clock className="h-3.5 w-3.5 text-[#008f80]" />
                              {item.waktu}
                            </span>
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5 text-[#008f80]" />
                              {item.lokasi}
                            </span>
                          </div>
                        </div>
                        <StatusJadwalBadge status={item.status} />
                      </div>
                      <p className="mt-2.5 text-xs text-slate-600">
                        {item.catatan}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            </section>

            {/* Kolom Kanan: Preview Pengingat Orang Tua */}
            <aside className="flex min-w-0 flex-col gap-6 xl:col-span-4">
              <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs sm:p-6">
                <div className="flex items-start justify-between gap-2">
                  <div className="flex items-center gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                      <MessageSquare className="h-5 w-5" />
                    </span>
                    <div>
                      <h2 className="text-base font-bold text-slate-900">
                        Pengingat Jadwal
                      </h2>
                      <p className="text-xs text-slate-500">
                        Template pesan untuk orang tua balita
                      </p>
                    </div>
                  </div>
                  <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-semibold text-emerald-700">
                    Siap Kirim
                  </span>
                </div>

                <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                  <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Preview Pesan Otomatis
                  </p>
                  <p>
                    &ldquo;Halo Bunda [Nama_Ibu], mengingatkan jadwal Posyandu
                    Balita an. [Nama_Anak] pada {jadwalTerdekat.hari},{" "}
                    {jadwalTerdekat.tanggalLabel} pukul {jadwalTerdekat.waktu}{" "}
                    di {jadwalTerdekat.lokasi}. Mohon bawa Buku KIA/KMS.
                    Terima kasih — Kader Posyandu Mawar 04.&rdquo;
                  </p>
                </div>

                <div className="mt-4 flex items-center justify-between text-xs text-slate-500">
                  <span>Target penerima</span>
                  <span className="font-bold text-slate-800">
                    {jadwalTerdekat.targetBalita} Orang Tua
                  </span>
                </div>
              </div>
            </aside>
          </div>
        </div>
      </main>

      {/* Modal Tambah Jadwal */}
      {modalTerbuka && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-md rounded-2xl border border-slate-100 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between">
              <h2 className="text-base font-bold text-slate-900">
                Buat Jadwal Posyandu Baru
              </h2>
              <button
                aria-label="Tutup modal"
                className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                onClick={() => setModalTerbuka(false)}
                type="button"
              >
                <X className="h-5 w-5" />
              </button>
            </div>

            <form className="mt-4 space-y-3.5" onSubmit={handleTambahJadwal}>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Kegiatan
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                  onChange={(e) => setJudulBaru(e.target.value)}
                  placeholder="Contoh: Posyandu & Pemberian PMT"
                  required
                  type="text"
                  value={judulBaru}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Tanggal
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => setTanggalBaru(e.target.value)}
                    required
                    type="text"
                    value={tanggalBaru}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Waktu
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => setWaktuBaru(e.target.value)}
                    required
                    type="text"
                    value={waktuBaru}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Lokasi Kegiatan
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                  onChange={(e) => setLokasiBaru(e.target.value)}
                  required
                  type="text"
                  value={lokasiBaru}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Target Sasaran Balita
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                  onChange={(e) => setTargetBaru(e.target.value)}
                  required
                  type="number"
                  value={targetBaru}
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50 sm:text-sm"
                  onClick={() => setModalTerbuka(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-[#00A896] px-4 py-2 text-xs font-semibold text-white hover:bg-[#008f80] sm:text-sm"
                  type="submit"
                >
                  Simpan Jadwal
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}