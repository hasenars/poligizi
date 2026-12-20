"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Calendar as CalendarIcon,
  CalendarCheck,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  Download,
  Loader2,
  MapPin,
  MessageSquare,
  Plus,
  RefreshCw,
  Send,
  Users,
  X,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";
import { NotificationBell } from "@/components/NotificationBell";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

const LOKASI_STORAGE_KEY = "poligizi_kader_lokasi_history_v1";

const PRESET_WAKTU = [
  "07.30 – 10.00 WIB",
  "08.00 – 11.00 WIB",
  "08.30 – 11.30 WIB",
  "09.00 – 11.00 WIB",
];

interface JadwalApi {
  id_jadwal: number;
  kode_jadwal: string;
  posyandu_unit: string;
  judul: string;
  tanggal_kegiatan: string;
  hari: string;
  waktu: string;
  lokasi: string;
  alamat?: string;
  petugas_kader: number;
  target_balita: number;
  status: "Terjadwal" | "Persiapan" | "Selesai";
  catatan?: string;
}

const hariKalender = ["SEN", "SEL", "RAB", "KAM", "JUM", "SAB", "MIN"];

function formatTanggalSingkat(isoDate: string): string {
  const parts = isoDate.split("-");
  if (parts.length !== 3) return isoDate;
  const year = Number(parts[0]);
  const month = Number(parts[1]);
  const day = Number(parts[2]);
  if (!year || !month || !day) return isoDate;

  const bulanIndo = [
    "Jan",
    "Feb",
    "Mar",
    "Apr",
    "Mei",
    "Jun",
    "Jul",
    "Agu",
    "Sep",
    "Okt",
    "Nov",
    "Des",
  ];
  const namaBulan = bulanIndo[month - 1] ?? String(month);
  return `${String(day).padStart(2, "0")} ${namaBulan} ${year}`;
}

function buildTemplatePengumuman(jadwal: JadwalApi): string {
  const tgl = formatTanggalSingkat(jadwal.tanggal_kegiatan);
  const catatanLine = jadwal.catatan?.trim()
    ? `\nCatatan: ${jadwal.catatan.trim()}`
    : "";
  return (
    `Assalamualaikum Bapak/Ibu Orang Tua Balita,\n` +
    `Menginformasikan jadwal kegiatan "${jadwal.judul}" di ${jadwal.posyandu_unit} ` +
    `pada ${jadwal.hari}, ${tgl} pukul ${jadwal.waktu}.\n` +
    `Lokasi: ${jadwal.lokasi}.\n` +
    `Mohon membawa Buku KIA/KMS serta balita dalam kondisi sehat.${catatanLine}\n` +
    `Terima kasih — Kader ${jadwal.posyandu_unit}.`
  );
}

function StatusJadwalBadge({ status }: { status: JadwalApi["status"] }) {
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

function readLokasiHistory(): Record<string, string[]> {
  if (typeof window === "undefined") return {};
  try {
    const raw = localStorage.getItem(LOKASI_STORAGE_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : {};
  } catch {
    return {};
  }
}

function saveLokasiToHistory(unit: string, lokasi: string) {
  if (typeof window === "undefined") return;
  const cleanUnit = unit.trim();
  const cleanLokasi = lokasi.trim();
  if (!cleanUnit || !cleanLokasi) return;

  const current = readLokasiHistory();
  const existing = Array.isArray(current[cleanUnit]) ? current[cleanUnit] : [];
  if (existing.some((item) => item.toLowerCase() === cleanLokasi.toLowerCase())) {
    return;
  }

  current[cleanUnit] = [cleanLokasi, ...existing].slice(0, 15);
  try {
    localStorage.setItem(LOKASI_STORAGE_KEY, JSON.stringify(current));
  } catch {
    // Abaikan jika storage penuh atau diblokir
  }
}

function getKaderToken(): string {
  if (typeof window === "undefined") return "";
  const kaderToken = localStorage.getItem("poligizi_kader_token");
  if (kaderToken) return kaderToken;
  if (localStorage.getItem("poligizi_active_role") === "kader") {
    return localStorage.getItem("poligizi_auth_token") || "";
  }
  return "";
}

export default function KaderJadwalPage() {
  const [daftarJadwal, setDaftarJadwal] = useState<JadwalApi[]>([]);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [sinkronStatus, setSinkronStatus] = useState<string | null>(null);
  const [copyStatus, setCopyStatus] = useState<"idle" | "copied" | "error">(
    "idle"
  );
  const [modalTerbuka, setModalTerbuka] = useState(false);
  const [fallbackMonth, setFallbackMonth] = useState<{
    year: number;
    month: number;
  } | null>(null);
  const [lokasiHistory, setLokasiHistory] = useState<Record<string, string[]>>(
    {}
  );

  const [posyanduUnitBaru, setPosyanduUnitBaru] = useState("Posyandu Mawar RW 02");
  const [judulBaru, setJudulBaru] = useState("");
  const [tanggalBaru, setTanggalBaru] = useState("2027-01-24");
  const [modeWaktu, setModeWaktu] = useState<"preset" | "custom">("preset");
  const [jamMulai, setJamMulai] = useState("08:00");
  const [jamSelesai, setJamSelesai] = useState("11:00");
  const [waktuBaru, setWaktuBaru] = useState(PRESET_WAKTU[1]);
  const [modeLokasi, setModeLokasi] = useState<"saved" | "new">("saved");
  const [lokasiBaru, setLokasiBaru] = useState("Posyandu Mawar RW 02");
  const [lokasiCustomBaru, setLokasiCustomBaru] = useState("");
  const [targetBaru, setTargetBaru] = useState("0");
  const [petugasBaru, setPetugasBaru] = useState("0");

  async function loadJadwal() {
    setLoading(true);
    setErrorMsg(null);
    try {
      const token = getKaderToken();
      if (!token) {
        window.location.href = "/login";
        return;
      }

      const res = await fetch(`${API_BASE_URL}/jadwal-posyandu`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      const json = await res.json();
      if (res.status === 401) {
        localStorage.removeItem("poligizi_kader_token");
        window.location.href = "/login";
        return;
      }
      if (!res.ok) {
        throw new Error(json.message || "Gagal memuat jadwal dari server.");
      }

      const list: JadwalApi[] = Array.isArray(json.data) ? json.data : [];
      setDaftarJadwal(list);
      if (list.length > 0) {
        setSelectedId((prev) => prev ?? list[0].id_jadwal);
        setPosyanduUnitBaru((prev) => list[0].posyandu_unit || prev);
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal memuat jadwal Posyandu."
      );
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const now = new Date();
    setFallbackMonth({ year: now.getFullYear(), month: now.getMonth() });
    setLokasiHistory(readLokasiHistory());
    loadJadwal();
  }, []);

  const jadwalTerdekat = useMemo(() => {
    if (daftarJadwal.length === 0) return null;
    return (
      daftarJadwal.find((item) => item.id_jadwal === selectedId) ??
      daftarJadwal[0]
    );
  }, [daftarJadwal, selectedId]);

  const unitAktif = (
    jadwalTerdekat?.posyandu_unit ||
    posyanduUnitBaru ||
    "Posyandu Mawar RW 02"
  ).trim();

  const templatePengumuman = useMemo(() => {
    if (!jadwalTerdekat) return "";
    return buildTemplatePengumuman(jadwalTerdekat);
  }, [jadwalTerdekat]);

  const opsiLokasi = useMemo(() => {
    const mapByLower = new Map<string, string>();
    const addOption = (val?: string) => {
      const clean = val?.trim();
      if (!clean) return;
      const key = clean.toLowerCase();
      if (!mapByLower.has(key)) {
        mapByLower.set(key, clean);
      }
    };

    addOption(unitAktif);

    for (const item of daftarJadwal) {
      if (item.posyandu_unit?.toLowerCase() === unitAktif.toLowerCase()) {
        addOption(item.lokasi);
      }
    }

    const storedForUnit = Object.entries(lokasiHistory).find(
      ([k]) => k.toLowerCase() === unitAktif.toLowerCase()
    )?.[1];
    if (Array.isArray(storedForUnit)) {
      for (const loc of storedForUnit) {
        addOption(loc);
      }
    }

    return Array.from(mapByLower.values());
  }, [daftarJadwal, lokasiHistory, unitAktif]);

  const totalTargetBalita = jadwalTerdekat?.target_balita ?? 0;
  const totalPetugas = jadwalTerdekat?.petugas_kader ?? 0;

  const tanggalDenganJadwal = useMemo(() => {
    const map = new Map<string, JadwalApi>();
    for (const item of daftarJadwal) {
      map.set(item.tanggal_kegiatan, item);
    }
    return map;
  }, [daftarJadwal]);

  const selKalender = useMemo(() => {
    let year: number;
    let month: number;

    if (jadwalTerdekat?.tanggal_kegiatan) {
      const [y, m] = jadwalTerdekat.tanggal_kegiatan.split("-").map(Number);
      year = y;
      month = (m || 1) - 1;
    } else if (fallbackMonth) {
      year = fallbackMonth.year;
      month = fallbackMonth.month;
    } else {
      return {
        label: "Memuat kalender...",
        cells: [] as {
          iso: string | null;
          day: number;
          hasEvent: boolean;
          jadwalId?: number;
        }[],
      };
    }

    const firstDay = new Date(Date.UTC(year, month, 1));
    const startOffset = (firstDay.getUTCDay() + 6) % 7;
    const daysInMonth = new Date(Date.UTC(year, month + 1, 0)).getUTCDate();

    const cells: {
      iso: string | null;
      day: number;
      hasEvent: boolean;
      jadwalId?: number;
    }[] = [];

    for (let i = 0; i < startOffset; i++) {
      cells.push({ iso: null, day: 0, hasEvent: false });
    }
    for (let d = 1; d <= daysInMonth; d++) {
      const iso = `${year}-${String(month + 1).padStart(2, "0")}-${String(d).padStart(2, "0")}`;
      const match = tanggalDenganJadwal.get(iso);
      cells.push({
        iso,
        day: d,
        hasEvent: Boolean(match),
        jadwalId: match?.id_jadwal,
      });
    }

    const bulanIndo = [
      "Januari",
      "Februari",
      "Maret",
      "April",
      "Mei",
      "Juni",
      "Juli",
      "Agustus",
      "September",
      "Oktober",
      "November",
      "Desember",
    ];
    const label = `${bulanIndo[month] ?? ""} ${year}`.trim();

    return { label, cells };
  }, [jadwalTerdekat, tanggalDenganJadwal, fallbackMonth]);

  function bukaModalBaru() {
    setPosyanduUnitBaru(unitAktif);
    setModeLokasi("saved");
    setLokasiBaru(unitAktif);
    setLokasiCustomBaru("");
    setModalTerbuka(true);
  }

  async function handleSalinTemplate() {
    if (!templatePengumuman) return;
    try {
      if (navigator.clipboard && window.isSecureContext) {
        await navigator.clipboard.writeText(templatePengumuman);
      } else {
        const textarea = document.createElement("textarea");
        textarea.value = templatePengumuman;
        textarea.style.position = "fixed";
        textarea.style.opacity = "0";
        document.body.appendChild(textarea);
        textarea.focus();
        textarea.select();
        const ok = document.execCommand("copy");
        document.body.removeChild(textarea);
        if (!ok) throw new Error("Copy gagal");
      }
      setCopyStatus("copied");
      setTimeout(() => setCopyStatus("idle"), 2500);
    } catch {
      setCopyStatus("error");
      setTimeout(() => setCopyStatus("idle"), 2500);
    }
  }

  async function handleSinkronKalender() {
    await loadJadwal();
    setSinkronStatus("Kalender Posyandu tersinkronisasi dari database.");
    setTimeout(() => setSinkronStatus(null), 3000);
  }

  async function handleTambahJadwal(e: React.FormEvent) {
    e.preventDefault();
    if (!judulBaru.trim()) return;

    const unitFinal = unitAktif;
    const lokasiFinal =
      modeLokasi === "new"
        ? lokasiCustomBaru.trim()
        : lokasiBaru.trim() || unitFinal;

    if (!lokasiFinal) {
      setErrorMsg("Lokasi kegiatan wajib diisi.");
      return;
    }

    setSubmitting(true);
    setErrorMsg(null);
    try {
      const token = getKaderToken();
      if (!token) {
        window.location.href = "/login";
        return;
      }

      const res = await fetch(`${API_BASE_URL}/jadwal-posyandu`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          posyandu_unit: unitFinal,
          judul: judulBaru.trim(),
          tanggal_kegiatan: tanggalBaru,
          waktu: waktuBaru.trim(),
          lokasi: lokasiFinal,
          target_balita: Number(targetBaru) || 0,
          petugas_kader: Number(petugasBaru) || 0,
          status: "Terjadwal",
        }),
      });

      const json = await res.json();
      if (res.status === 401) {
        localStorage.removeItem("poligizi_kader_token");
        window.location.href = "/login";
        return;
      }
      if (!res.ok) {
        throw new Error(json.message || "Gagal menyimpan jadwal ke database.");
      }

      const created: JadwalApi = json.data;
      saveLokasiToHistory(unitFinal, lokasiFinal);
      setLokasiHistory(readLokasiHistory());

      setDaftarJadwal((prev) => [created, ...prev]);
      setSelectedId(created.id_jadwal);
      setJudulBaru("");
      setLokasiCustomBaru("");
      setModeLokasi("saved");
      setLokasiBaru(lokasiFinal);
      setModeWaktu("preset");
      setWaktuBaru(PRESET_WAKTU[1]);
      setModalTerbuka(false);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan jadwal."
      );
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900 print:min-h-0 print:bg-white">
      <div className="print:hidden">
        <SidebarKader />
      </div>

      {/* Lembar SOP khusus cetak (hanya muncul saat print/save PDF) */}
      <article className="hidden p-8 text-slate-900 print:block">
        <div className="border-b-2 border-[#00A896] pb-4">
          <p className="text-xs font-bold uppercase tracking-wider text-[#008f80]">
            PoliGizi — Dokumen Operasional Posyandu
          </p>
          <h1 className="mt-1 text-2xl font-bold">
            SOP Penimbangan Balita &amp; Pencegahan Stunting
          </h1>
          <p className="mt-1 text-sm text-slate-600">
            Unit: <strong>{unitAktif}</strong> · Target Sasaran:{" "}
            <strong>{totalTargetBalita} Balita</strong> · Petugas Kader:{" "}
            <strong>{totalPetugas} Kader</strong>
          </p>
          {jadwalTerdekat && (
            <p className="mt-1 text-xs text-slate-500">
              Jadwal Acuan: {jadwalTerdekat.judul} ({jadwalTerdekat.hari},{" "}
              {formatTanggalSingkat(jadwalTerdekat.tanggal_kegiatan)},{" "}
              {jadwalTerdekat.waktu} — {jadwalTerdekat.lokasi})
            </p>
          )}
        </div>

        <section className="mt-6 space-y-3 text-sm">
          <h2 className="text-base font-bold">1. Persiapan &amp; Kalibrasi Alat</h2>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Pastikan timbangan digital/dacin dan alat ukur panjang/tinggi badan
              (infantometer/stadiometer) dalam kondisi bersih, rata, dan
              terkalibrasi.
            </li>
            <li>
              Siapkan form pencatatan, Buku KIA/KMS, serta akses akun kader ke
              portal PoliGizi.
            </li>
            <li>
              Koordinasikan pembagian tugas meja pendaftaran, penimbangan,
              pencatatan Z-Score, dan PMT bersama bidan pendamping.
            </li>
          </ol>

          <h2 className="pt-3 text-base font-bold">
            2. Pelaksanaan &amp; Input Sistem
          </h2>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Timbang balita dengan pakaian seminimal mungkin; ukur panjang/tinggi
              badan, lingkar kepala, dan LILA sesuai usia.
            </li>
            <li>
              Input hasil pengukuran ke menu <strong>Penimbangan</strong> agar
              sistem menghitung Z-Score dan klasifikasi status gizi.
            </li>
            <li>
              Pantau notifikasi dan daftar kasus berisiko (stunting, wasting,
              underweight, overweight).
            </li>
          </ol>

          <h2 className="pt-3 text-base font-bold">
            3. Tindak Lanjut &amp; Edukasi Orang Tua
          </h2>
          <ol className="list-decimal space-y-1.5 pl-5">
            <li>
              Berikan konseling gizi, anjuran MPASI, dan jadwal kontrol lanjutan
              kepada orang tua.
            </li>
            <li>
              Rujuk balita dengan indikasi risiko berat ke Puskesmas/bidan desa
              dan catat rencana PMT.
            </li>
          </ol>
        </section>
      </article>

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-[19rem] lg:pr-8 lg:pt-7 lg:pb-10 print:hidden">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link
                className="font-semibold text-[#008f80] hover:underline"
                href="/kader/dashboard"
              >
                {unitAktif}
              </Link>
              <span>/</span>
              <span>Operasional</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Jadwal &amp; Agenda
              </span>
            </div>

            <div className="flex items-center gap-3">
              {sinkronStatus && (
                <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                  {sinkronStatus}
                </span>
              )}
              <NotificationBell role="kader" unitFilter={unitAktif} />
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Jadwal &amp; Agenda Posyandu
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Atur jadwal kegiatan Posyandu tersimpan di database dan
                sinkronkan dengan portal orang tua.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={handleSinkronKalender}
                type="button"
              >
                <RefreshCw className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Sinkronisasi Database</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={bukaModalBaru}
                type="button"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Buat Jadwal Posyandu Baru</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="flex items-start gap-2.5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-800">
              <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-rose-600" />
              <span>{errorMsg}</span>
            </div>
          )}

          {loading ? (
            <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-white p-10 text-sm text-slate-500">
              <Loader2 className="h-5 w-5 animate-spin text-[#008f80]" />
              <span>Memuat jadwal Posyandu...</span>
            </div>
          ) : (
            <>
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
                      {jadwalTerdekat?.status ?? "-"}
                    </span>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Jadwal Terdekat
                  </p>
                  <p className="mt-1 text-lg font-bold text-slate-900 sm:text-xl">
                    {jadwalTerdekat
                      ? formatTanggalSingkat(jadwalTerdekat.tanggal_kegiatan)
                      : "Belum ada"}
                  </p>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {jadwalTerdekat?.waktu ?? "-"}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                      <Users className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Target Sasaran
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                      {totalTargetBalita}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Balita
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    {jadwalTerdekat?.posyandu_unit ?? unitAktif}
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                      <CheckCircle2 className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Kader Bertugas
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                      {totalPetugas}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Kader
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    Pelayanan Posyandu
                  </p>
                </div>

                <div className="min-w-0 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
                  <div className="flex items-start justify-between gap-2">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-50 text-amber-600">
                      <Send className="h-5 w-5" />
                    </span>
                  </div>
                  <p className="mt-4 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    Total Agenda
                  </p>
                  <div className="mt-1 flex items-baseline gap-1.5">
                    <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                      {daftarJadwal.length}
                    </span>
                    <span className="text-xs font-medium text-slate-500">
                      Jadwal
                    </span>
                  </div>
                  <p className="mt-1 truncate text-xs text-slate-500">
                    Tersimpan di DB
                  </p>
                </div>
              </section>

              <div className="flex flex-col gap-3 rounded-2xl border border-[#00A896]/20 bg-[#00A896]/5 p-4 sm:flex-row sm:items-center sm:justify-between sm:p-5">
                <div className="min-w-0">
                  <span className="inline-block rounded-full bg-[#00A896] px-2.5 py-0.5 text-[11px] font-semibold text-white">
                    Panduan Operasional
                  </span>
                  <h2 className="mt-1.5 text-sm font-bold text-slate-900 sm:text-base">
                    SOP Penimbangan Balita &amp; Pencegahan Stunting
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
                  <span>Cetak SOP</span>
                </button>
              </div>

              <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
                <section className="min-w-0 space-y-6 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 xl:col-span-8">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div>
                      <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                        Kalender Kegiatan Posyandu
                      </h2>
                      <p className="text-xs text-slate-500">
                        Klik tanggal bertitik teal untuk memilih jadwal aktif
                      </p>
                    </div>
                    <span className="rounded-xl bg-slate-100 px-3 py-1.5 text-xs font-bold text-slate-700">
                      {selKalender.label}
                    </span>
                  </div>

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
                        {selKalender.cells.map((sel, idx) => {
                          if (!sel.iso) {
                            return <div className="h-11" key={`empty-${idx}`} />;
                          }
                          const isSelected =
                            jadwalTerdekat?.tanggal_kegiatan === sel.iso;
                          return (
                            <button
                              className={`flex h-11 flex-col items-center justify-center rounded-xl border text-xs font-semibold transition ${
                                isSelected
                                  ? "border-[#00A896] bg-[#00A896] text-white shadow-2xs"
                                  : sel.hasEvent
                                    ? "border-[#00A896]/30 bg-[#00A896]/5 text-slate-900 hover:bg-[#00A896]/10"
                                    : "border-slate-100 bg-white text-slate-700 hover:bg-slate-50"
                              }`}
                              key={sel.iso}
                              onClick={() => {
                                if (sel.jadwalId) setSelectedId(sel.jadwalId);
                              }}
                              type="button"
                            >
                              <span>{sel.day}</span>
                              {sel.hasEvent && (
                                <span
                                  className={`mt-1 h-1.5 w-1.5 rounded-full ${
                                    isSelected ? "bg-white" : "bg-[#00A896]"
                                  }`}
                                />
                              )}
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  </div>

                  <div className="border-t border-slate-100 pt-5">
                    <h3 className="text-sm font-bold text-slate-900 sm:text-base">
                      Daftar Agenda Posyandu
                    </h3>
                    {daftarJadwal.length === 0 ? (
                      <p className="mt-3 rounded-xl bg-slate-50 p-4 text-xs text-slate-500">
                        Belum ada jadwal di database. Klik &ldquo;Buat Jadwal
                        Posyandu Baru&rdquo;.
                      </p>
                    ) : (
                      <div className="mt-3 space-y-3">
                        {daftarJadwal.map((item) => (
                          <div
                            className={`cursor-pointer rounded-xl border p-4 transition ${
                              jadwalTerdekat?.id_jadwal === item.id_jadwal
                                ? "border-[#00A896]/50 bg-[#00A896]/5"
                                : "border-slate-100 bg-slate-50/70 hover:bg-slate-50"
                            }`}
                            key={item.id_jadwal}
                            onClick={() => setSelectedId(item.id_jadwal)}
                          >
                            <div className="flex flex-wrap items-start justify-between gap-2">
                              <div className="min-w-0">
                                <p className="text-sm font-bold text-slate-900">
                                  {item.judul}
                                </p>
                                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-slate-500">
                                  <span className="inline-flex items-center gap-1">
                                    <CalendarIcon className="h-3.5 w-3.5 text-[#008f80]" />
                                    {item.hari},{" "}
                                    {formatTanggalSingkat(item.tanggal_kegiatan)}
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
                            {item.catatan && (
                              <p className="mt-2.5 text-xs text-slate-600">
                                {item.catatan}
                              </p>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>
                </section>

                <aside className="flex min-w-0 flex-col gap-6 xl:col-span-4">
                  <div className="rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs sm:p-6">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                          <MessageSquare className="h-5 w-5" />
                        </span>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">
                            Template Pengumuman
                          </h2>
                          <p className="text-xs text-slate-500">
                            Siap salin manual untuk grup WA warga
                          </p>
                        </div>
                      </div>
                    </div>

                    <div className="mt-4 rounded-xl border border-slate-200/80 bg-slate-50 p-4 text-xs leading-relaxed text-slate-700">
                      <p className="mb-2 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                        Teks Pengumuman Jadwal
                      </p>
                      {jadwalTerdekat ? (
                        <p className="whitespace-pre-line">
                          {templatePengumuman}
                        </p>
                      ) : (
                        <p>Pilih atau buat jadwal terlebih dahulu.</p>
                      )}
                    </div>

                    <div className="mt-3 flex flex-col gap-2">
                      <button
                        className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-[#008f80] disabled:opacity-50 sm:text-sm"
                        disabled={!jadwalTerdekat}
                        onClick={handleSalinTemplate}
                        type="button"
                      >
                        {copyStatus === "copied" ? (
                          <>
                            <Check className="h-4 w-4 shrink-0" />
                            <span>Teks Tersalin</span>
                          </>
                        ) : (
                          <>
                            <Copy className="h-4 w-4 shrink-0" />
                            <span>Salin Teks Pengumuman</span>
                          </>
                        )}
                      </button>
                      {copyStatus === "error" && (
                        <p className="text-center text-[11px] text-rose-600">
                          Gagal menyalin otomatis. Blok teks lalu tekan Ctrl+C.
                        </p>
                      )}
                      <p className="text-[11px] leading-snug text-slate-400">
                        Belum terhubung ke WhatsApp API otomatis. Sapaan nama
                        orang tua/anak tampil otomatis di portal masing-masing
                        akun.
                      </p>
                    </div>

                    <div className="mt-4 flex items-center justify-between border-t border-slate-100 pt-3 text-xs text-slate-500">
                      <span>Target rencana</span>
                      <span className="font-bold text-slate-800">
                        {totalTargetBalita} Balita
                      </span>
                    </div>
                  </div>
                </aside>
              </div>
            </>
          )}
        </div>
      </main>

      {modalTerbuka && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-2xs print:hidden">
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
                  Unit Posyandu
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3.5 py-2 text-sm text-slate-700 focus:outline-none"
                  readOnly
                  type="text"
                  value={posyanduUnitBaru}
                />
              </div>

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
                    type="date"
                    value={tanggalBaru}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Waktu
                  </label>
                  <select
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => {
                      if (e.target.value === "__custom__") {
                        setModeWaktu("custom");
                        setWaktuBaru(
                          `${jamMulai.replace(":", ".")} – ${jamSelesai.replace(":", ".")} WIB`
                        );
                      } else {
                        setModeWaktu("preset");
                        setWaktuBaru(e.target.value);
                      }
                    }}
                    value={modeWaktu === "custom" ? "__custom__" : waktuBaru}
                  >
                    {PRESET_WAKTU.map((slot) => (
                      <option key={slot} value={slot}>
                        {slot}
                      </option>
                    ))}
                    <option value="__custom__">Atur jam manual...</option>
                  </select>

                  {modeWaktu === "custom" && (
                    <div className="mt-2 flex items-center gap-2">
                      <input
                        aria-label="Jam mulai"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#00A896] focus:outline-none"
                        onChange={(e) => {
                          const mulai = e.target.value;
                          setJamMulai(mulai);
                          setWaktuBaru(
                            `${mulai.replace(":", ".")} – ${jamSelesai.replace(":", ".")} WIB`
                          );
                        }}
                        type="time"
                        value={jamMulai}
                      />
                      <span className="text-xs text-slate-400">-</span>
                      <input
                        aria-label="Jam selesai"
                        className="w-full rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs text-slate-800 focus:border-[#00A896] focus:outline-none"
                        onChange={(e) => {
                          const selesai = e.target.value;
                          setJamSelesai(selesai);
                          setWaktuBaru(
                            `${jamMulai.replace(":", ".")} – ${selesai.replace(":", ".")} WIB`
                          );
                        }}
                        type="time"
                        value={jamSelesai}
                      />
                    </div>
                  )}
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Lokasi Kegiatan
                </label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                  onChange={(e) => {
                    if (e.target.value === "__new__") {
                      setModeLokasi("new");
                    } else {
                      setModeLokasi("saved");
                      setLokasiBaru(e.target.value);
                    }
                  }}
                  value={modeLokasi === "new" ? "__new__" : lokasiBaru}
                >
                  {opsiLokasi.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                  <option value="__new__">+ Tambah lokasi baru...</option>
                </select>

                {modeLokasi === "new" && (
                  <input
                    className="mt-2 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => setLokasiCustomBaru(e.target.value)}
                    placeholder="Contoh: Balai RW 02"
                    required
                    type="text"
                    value={lokasiCustomBaru}
                  />
                )}
                <p className="mt-1 text-[11px] text-slate-400">
                  Lokasi baru akan tersimpan otomatis ke daftar pilihan unit ini.
                </p>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Target Balita
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => setTargetBaru(e.target.value)}
                    required
                    type="number"
                    value={targetBaru}
                  />
                </div>
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Jumlah Kader
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2 text-sm text-slate-800 focus:border-[#00A896] focus:outline-none"
                    onChange={(e) => setPetugasBaru(e.target.value)}
                    required
                    type="number"
                    value={petugasBaru}
                  />
                </div>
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
                  className="rounded-xl bg-[#00A896] px-4 py-2 text-xs font-semibold text-white hover:bg-[#008f80] disabled:opacity-60 sm:text-sm"
                  disabled={submitting}
                  type="submit"
                >
                  {submitting ? "Menyimpan..." : "Simpan Jadwal"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}