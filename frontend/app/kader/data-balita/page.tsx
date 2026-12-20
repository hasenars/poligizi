"use client";


import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  Activity,
  Baby,
  CheckCircle2,
  Download,
  Eye,
  Pencil,
  Plus,
  Search,
  Trash2,
  Users,
  X,
} from "lucide-react";
import { SidebarKader } from "@/components/SidebarKader";
import { NotificationBell } from "@/components/NotificationBell";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

const OPSI_UNIT_POSYANDU = [
  "Posyandu Mawar RW 02",
  "Posyandu Melati RW 01",
  "Posyandu Anggrek RW 03",
  "Posyandu Kenanga RW 04",
];

type StatusGiziBalita =
  | "Normal Gizi Baik"
  | "Risiko Stunting"
  | "Indikasi Stunting"
  | "Underweight (BB Kurang)"
  | "Wasting (Gizi Kurang)"
  | "Overweight (Gizi Lebih)";

interface OrangTuaOption {
  id_orangtua: number;
  nama_ibu?: string | null;
  nama_ayah?: string | null;
  no_kk?: string | null;
  alamat_rumah?: string | null;
}

interface HasilKlasifikasiApi {
  status_gizi_ml?: string | null;
}

interface PenimbanganApi {
  tanggal_pengukuran?: string | null;
  usia_bulan?: number | null;
  berat_badan_kg?: number | string | null;
  tinggi_badan_cm?: number | string | null;
  lingkar_lengan_lila_cm?: number | string | null;
  hasil_klasifikasi?: HasilKlasifikasiApi | HasilKlasifikasiApi[] | null;
}

interface BalitaApiRecord {
  id_balita: number | string;
  id_orangtua?: number | null;
  nik_balita?: string | null;
  nama_balita?: string | null;
  tanggal_lahir?: string | null;
  jenis_kelamin?: "L" | "P" | string | null;
  bb_lahir_kg?: number | string | null;
  tb_lahir_cm?: number | string | null;
  posyandu_unit?: string | null;
  orang_tua?: OrangTuaOption | null;
  orangTua?: OrangTuaOption | null;
  penimbangan?: PenimbanganApi[] | null;
}

interface DataBalitaItem {
  id: string;
  nama: string;
  jenisKelamin: "L" | "P";
  usiaBulan: number;
  namaOrangTua: string;
  posyandu: string;
  tanggalUkur: string;
  bbKg: number;
  tbCm: number;
  lilaCm: number;
  status: StatusGiziBalita;
}

function getAuthToken(): string {
  if (typeof window === "undefined") return "";
  return (
    localStorage.getItem("poligizi_kader_token") ||
    localStorage.getItem("poligizi_token") ||
    localStorage.getItem("poligizi_auth_token") ||
    ""
  );
}

function hitungUsiaBulan(tanggalLahir?: string | null): number {
  if (!tanggalLahir) return 0;
  const lahir = new Date(tanggalLahir);
  const sekarang = new Date();
  if (Number.isNaN(lahir.getTime())) return 0;

  let bulan =
    (sekarang.getFullYear() - lahir.getFullYear()) * 12 +
    (sekarang.getMonth() - lahir.getMonth());
  if (sekarang.getDate() < lahir.getDate()) {
    bulan -= 1;
  }
  return Math.max(0, Math.min(60, bulan));
}

function mapStatusLabel(raw?: string | null): StatusGiziBalita {
  const s = (raw || "").toLowerCase().trim();
  if (s.includes("stunt")) return "Indikasi Stunting";
  if (s.includes("wast")) return "Wasting (Gizi Kurang)";
  if (s.includes("under")) return "Underweight (BB Kurang)";
  if (s.includes("over")) return "Overweight (Gizi Lebih)";
  return "Normal Gizi Baik";
}

function mapBalitaRow(item: BalitaApiRecord): DataBalitaItem {
  const listTimbang = Array.isArray(item.penimbangan) ? item.penimbangan : [];
  const latest =
    listTimbang.length > 0 ? listTimbang[listTimbang.length - 1] : null;

  const klasifikasiRaw = latest?.hasil_klasifikasi;
  const klasifikasi = Array.isArray(klasifikasiRaw)
    ? klasifikasiRaw[0]
    : klasifikasiRaw || null;

  const ortu = item.orang_tua || item.orangTua || null;
  const namaOrtu = ortu?.nama_ibu || ortu?.nama_ayah || "Belum Terhubung";

  const bbVal =
    latest?.berat_badan_kg != null
      ? Number(latest.berat_badan_kg)
      : item.bb_lahir_kg != null
        ? Number(item.bb_lahir_kg)
        : 0;

  const tbVal =
    latest?.tinggi_badan_cm != null
      ? Number(latest.tinggi_badan_cm)
      : item.tb_lahir_cm != null
        ? Number(item.tb_lahir_cm)
        : 0;

  const lilaVal =
    latest?.lingkar_lengan_lila_cm != null
      ? Number(latest.lingkar_lengan_lila_cm)
      : 0;

  const usiaVal =
    latest?.usia_bulan != null
      ? Number(latest.usia_bulan)
      : hitungUsiaBulan(item.tanggal_lahir);

  const tglLabel = latest?.tanggal_pengukuran
    ? String(latest.tanggal_pengukuran).slice(0, 10)
    : item.tanggal_lahir
      ? `Lahir: ${String(item.tanggal_lahir).slice(0, 10)}`
      : "-";

  return {
    id: String(item.id_balita),
    nama: item.nama_balita || "Tanpa Nama",
    jenisKelamin: item.jenis_kelamin === "P" ? "P" : "L",
    usiaBulan: usiaVal,
    namaOrangTua: namaOrtu,
    posyandu: (item.posyandu_unit || "").trim() || "Posyandu Mawar RW 02",
    tanggalUkur: tglLabel,
    bbKg: Number.isNaN(bbVal) ? 0 : bbVal,
    tbCm: Number.isNaN(tbVal) ? 0 : tbVal,
    lilaCm: Number.isNaN(lilaVal) ? 0 : lilaVal,
    status: mapStatusLabel(klasifikasi?.status_gizi_ml),
  };
}

function escapeCsvCell(value: string | number): string {
  const str = String(value ?? "");
  const escaped = str.replace(/"/g, '""');
  return `"${escaped}"`;
}

function BadgeStatusGizi({ status }: { status: StatusGiziBalita }) {
  switch (status) {
    case "Normal Gizi Baik":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-xs font-semibold text-emerald-700">
          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
          Normal Gizi Baik
        </span>
      );
    case "Risiko Stunting":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-700">
          <span className="h-1.5 w-1.5 rounded-full bg-amber-500" />
          Risiko Stunting
        </span>
      );
    case "Indikasi Stunting":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-rose-50 px-2.5 py-1 text-xs font-semibold text-rose-700">
          <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
          Indikasi Stunting
        </span>
      );
    case "Wasting (Gizi Kurang)":
    case "Underweight (BB Kurang)":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-orange-50 px-2.5 py-1 text-xs font-semibold text-orange-700">
          <span className="h-1.5 w-1.5 rounded-full bg-orange-500" />
          {status}
        </span>
      );
    case "Overweight (Gizi Lebih)":
      return (
        <span className="inline-flex items-center gap-1.5 rounded-full bg-purple-50 px-2.5 py-1 text-xs font-semibold text-purple-700">
          <span className="h-1.5 w-1.5 rounded-full bg-purple-500" />
          Overweight (Gizi Lebih)
        </span>
      );
  }
}

function KaderDataBalitaContent() {
  const searchParams = useSearchParams();
  const initialIntervensi = searchParams.get("filter") === "intervensi";

  const [daftarBalita, setDaftarBalita] = useState<DataBalitaItem[]>([]);
  const [daftarOrangTua, setDaftarOrangTua] = useState<OrangTuaOption[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [suksesMsg, setSuksesMsg] = useState<string | null>(null);
  const [popupSukses, setPopupSukses] = useState<string | null>(null);

  const [pencarian, setPencarian] = useState("");
  const [filterStatus, setFilterStatus] = useState<"Semua" | StatusGiziBalita>(
    "Semua"
  );
  const [onlyIntervensi, setOnlyIntervensi] =
    useState<boolean>(initialIntervensi);
  const [filterPosyandu, setFilterPosyandu] = useState("Semua");

  const [openModal, setOpenModal] = useState(false);
  const [savingBalita, setSavingBalita] = useState(false);
  const [cariOrangTua, setCariOrangTua] = useState("");
  const [idOrangTua, setIdOrangTua] = useState("");
  const [nikBalita, setNikBalita] = useState("");
  const [namaBalita, setNamaBalita] = useState("");
  const [tanggalLahir, setTanggalLahir] = useState("");
  const [jenisKelamin, setJenisKelamin] = useState<"L" | "P">("L");
  const [bbLahir, setBbLahir] = useState("3.2");
  const [tbLahir, setTbLahir] = useState("49.0");
  const [posyanduUnit, setPosyanduUnit] = useState("Posyandu Mawar RW 02");

  const [petugas, setPetugas] = useState<string>("Kader Posyandu");

  useEffect(() => {
    setOnlyIntervensi(searchParams.get("filter") === "intervensi");
  }, [searchParams]);

  useEffect(() => {
    const savedNama = localStorage.getItem("poligizi_nama_kader");
    if (savedNama) {
      setPetugas(savedNama);
    }
  }, []);

  const loadData = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const token = getAuthToken();
    const headers: HeadersInit = {
      Accept: "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    };

    try {
      const [balitaRes, ortuRes] = await Promise.allSettled([
        fetch(`${API_BASE_URL}/balita`, { headers }),
        fetch(`${API_BASE_URL}/orang-tua`, { headers }),
      ]);

      if (balitaRes.status === "fulfilled" && balitaRes.value.ok) {
        const bJson = await balitaRes.value.json();
        const rawList: BalitaApiRecord[] = Array.isArray(bJson?.data)
          ? bJson.data
          : [];
        setDaftarBalita(rawList.map(mapBalitaRow));
      } else {
        setDaftarBalita([]);
        setErrorMsg("Gagal memuat data balita dari server.");
      }

      if (ortuRes.status === "fulfilled" && ortuRes.value.ok) {
        const oJson = await ortuRes.value.json();
        const ortuList: OrangTuaOption[] = Array.isArray(oJson?.data)
          ? oJson.data
          : [];
        setDaftarOrangTua(ortuList);
        if (ortuList.length > 0) {
          setIdOrangTua((prev) => prev || String(ortuList[0].id_orangtua));
        }
      }
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal terhubung ke server API."
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const daftarOrangTuaTersaring = useMemo(() => {
    const q = cariOrangTua.trim().toLowerCase();
    if (!q) return daftarOrangTua;
    return daftarOrangTua.filter((ortu) => {
      const ibu = (ortu.nama_ibu || "").toLowerCase();
      const ayah = (ortu.nama_ayah || "").toLowerCase();
      return ibu.includes(q) || ayah.includes(q);
    });
  }, [daftarOrangTua, cariOrangTua]);

  const daftarPosyandu = useMemo(() => {
    return Array.from(
      new Set([
        ...OPSI_UNIT_POSYANDU,
        ...daftarBalita.map((b) => b.posyandu).filter(Boolean),
      ])
    );
  }, [daftarBalita]);

  const hasilFilter = useMemo(() => {
    const kata = pencarian.trim().toLowerCase();
    return daftarBalita.filter((item) => {
      const cocokIntervensi =
        !onlyIntervensi || item.status !== "Normal Gizi Baik";
      const cocokStatus =
        filterStatus === "Semua" || item.status === filterStatus;
      const cocokPosyandu =
        filterPosyandu === "Semua" || item.posyandu === filterPosyandu;
      const cocokPencarian =
        !kata ||
        item.nama.toLowerCase().includes(kata) ||
        item.namaOrangTua.toLowerCase().includes(kata) ||
        item.posyandu.toLowerCase().includes(kata);
      return (
        cocokIntervensi && cocokStatus && cocokPosyandu && cocokPencarian
      );
    });
  }, [
    daftarBalita,
    onlyIntervensi,
    pencarian,
    filterStatus,
    filterPosyandu,
  ]);

  const jumlahLaki = daftarBalita.filter((b) => b.jenisKelamin === "L").length;
  const jumlahPerempuan = daftarBalita.filter(
    (b) => b.jenisKelamin === "P"
  ).length;
  const jumlahIntervensi = daftarBalita.filter(
    (b) => b.status !== "Normal Gizi Baik"
  ).length;

  const unitNotif =
    filterPosyandu !== "Semua"
      ? filterPosyandu
      : daftarBalita[0]?.posyandu || "Posyandu Mawar RW 02";

  async function handleTambahBalita(e: React.FormEvent) {
    e.preventDefault();
    setErrorMsg(null);
    setSuksesMsg(null);

    const nikBersih = nikBalita.trim();
    if (!idOrangTua || !namaBalita.trim() || !tanggalLahir) {
      setErrorMsg("Pilih orang tua, isi nama balita, dan tanggal lahir.");
      return;
    }

    if (nikBersih.length !== 16) {
      setErrorMsg("NIK Balita harus 16 digit.");
      return;
    }

    setSavingBalita(true);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/balita`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
        body: JSON.stringify({
          id_orangtua: Number(idOrangTua),
          nik_balita: nikBersih,
          nama_balita: namaBalita.trim(),
          tanggal_lahir: tanggalLahir,
          jenis_kelamin: jenisKelamin,
          bb_lahir_kg: Number(bbLahir),
          tb_lahir_cm: Number(tbLahir),
          posyandu_unit: posyanduUnit.trim() || "Posyandu Mawar RW 02",
        }),
      });

      const json = await res.json();
      if (!res.ok) {
        throw new Error(json?.message || "Gagal menambah data balita.");
      }

      const namaTersimpan = json?.data?.nama_balita || namaBalita.trim();
      setNikBalita("");
      setNamaBalita("");
      setTanggalLahir("");
      setCariOrangTua("");
      setOpenModal(false);

      const pesan = `Data "${namaTersimpan}" berhasil disimpan dan ditautkan ke akun orang tua.`;
      setSuksesMsg(pesan);
      setPopupSukses(pesan);
      await loadData();
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menyimpan data balita."
      );
    } finally {
      setSavingBalita(false);
    }
  }

  async function handleHapus(id: string) {
    setErrorMsg(null);
    try {
      const token = getAuthToken();
      const res = await fetch(`${API_BASE_URL}/balita/${id}`, {
        method: "DELETE",
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        throw new Error("Gagal menghapus data balita dari server.");
      }
      setDaftarBalita((prev) => prev.filter((item) => item.id !== id));
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal menghapus data balita."
      );
    }
  }

  function handleEksporCsv() {
    const header = [
      "ID",
      "Nama Balita",
      "JK",
      "Usia (Bulan)",
      "Orang Tua",
      "Posyandu",
      "Tanggal Ukur",
      "BB (kg)",
      "TB (cm)",
      "LiLA (cm)",
      "Status Gizi",
    ];
    const baris = hasilFilter.map((item) =>
      [
        escapeCsvCell(item.id),
        escapeCsvCell(item.nama),
        escapeCsvCell(item.jenisKelamin),
        escapeCsvCell(item.usiaBulan),
        escapeCsvCell(item.namaOrangTua),
        escapeCsvCell(item.posyandu),
        escapeCsvCell(item.tanggalUkur),
        escapeCsvCell(item.bbKg.toFixed(2)),
        escapeCsvCell(item.tbCm.toFixed(1)),
        escapeCsvCell(item.lilaCm.toFixed(1)),
        escapeCsvCell(item.status),
      ].join(";")
    );
    const csvContent =
      "\uFEFF" +
      [header.map(escapeCsvCell).join(";"), ...baris].join("\r\n");
    const blob = new Blob([csvContent], {
      type: "text/csv;charset=utf-8;",
    });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = "data-balita-posyandu.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <SidebarKader />

      <main className="w-full min-w-0 px-4 pt-5 pb-24 sm:px-6 lg:pl-[19rem] lg:pr-8 lg:pt-7 lg:pb-10">
        <div className="mx-auto w-full max-w-7xl min-w-0 space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3 shadow-2xs sm:px-6">
            <div className="flex min-w-0 flex-wrap items-center gap-1.5 text-xs font-medium text-slate-400">
              <Link
                className="font-semibold text-[#008f80] hover:underline"
                href="/kader/dashboard"
              >
                {unitNotif}
              </Link>
              <span>/</span>
              <span>Monitoring Balita</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">Data Balita</span>
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell role="kader" unitFilter={unitNotif} />
              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Kader: {petugas}
              </span>
            </div>
          </div>

          <div className="flex flex-col gap-4 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6 md:flex-row md:items-center md:justify-between">
            <div className="min-w-0">
              <h1 className="text-xl font-bold tracking-tight text-slate-900 sm:text-2xl">
                Data Balita Terdaftar
              </h1>
              <p className="mt-1 text-xs text-slate-500 sm:text-sm">
                Daftarkan balita baru, tautkan ke akun orang tua, dan pantau
                riwayat pengukuran.
              </p>
            </div>

            <div className="flex flex-col gap-2.5 sm:flex-row sm:flex-wrap sm:items-center">
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl border border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                onClick={handleEksporCsv}
                type="button"
              >
                <Download className="h-4 w-4 shrink-0 text-slate-500" />
                <span>Ekspor Data</span>
              </button>
              <button
                className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-[#00A896]/20 transition hover:bg-[#008f80] sm:w-auto"
                onClick={() => {
                  setErrorMsg(null);
                  setOpenModal(true);
                }}
                type="button"
              >
                <Plus className="h-4 w-4 shrink-0" />
                <span>Tambah Balita Baru</span>
              </button>
            </div>
          </div>

          {errorMsg && (
            <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-semibold text-rose-700">
              {errorMsg}
            </div>
          )}

          {suksesMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 px-4 py-3 text-xs font-semibold text-emerald-800">
              <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-600" />
              <span>{suksesMsg}</span>
            </div>
          )}

          <section className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-3">
            <button
              className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl border bg-white p-5 text-left shadow-2xs transition ${
                !onlyIntervensi && filterStatus === "Semua"
                  ? "border-[#00A896]/40"
                  : "border-slate-100 hover:border-slate-200"
              }`}
              onClick={() => {
                setOnlyIntervensi(false);
                setFilterStatus("Semua");
              }}
              type="button"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Total Balita Terdaftar
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {daftarBalita.length}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Anak
                  </span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#00A896]/10 text-[#008f80]">
                <Users className="h-5 w-5" />
              </span>
            </button>

            <div className="flex min-w-0 items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white p-5 shadow-2xs">
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Laki-Laki / Perempuan
                </p>
                <div className="mt-1.5 flex flex-wrap items-baseline gap-2">
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {jumlahLaki}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">L</span>
                  <span className="text-slate-300">/</span>
                  <span className="text-2xl font-bold text-slate-900 sm:text-3xl">
                    {jumlahPerempuan}
                  </span>
                  <span className="text-xs font-semibold text-slate-400">P</span>
                </div>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-sky-50 text-sky-600">
                <Baby className="h-5 w-5" />
              </span>
            </div>

            <button
              aria-pressed={onlyIntervensi}
              className={`flex min-w-0 items-center justify-between gap-3 rounded-2xl border bg-white p-5 text-left shadow-2xs transition ${
                onlyIntervensi
                  ? "border-rose-400 ring-2 ring-rose-100"
                  : "border-slate-100 hover:border-rose-200"
              }`}
              onClick={() => {
                setFilterStatus("Semua");
                setOnlyIntervensi((prev) => !prev);
              }}
              type="button"
            >
              <div>
                <p className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                  Balita Butuh Intervensi
                </p>
                <div className="mt-1.5 flex items-baseline gap-1.5">
                  <span className="text-2xl font-bold text-rose-600 sm:text-3xl">
                    {jumlahIntervensi}
                  </span>
                  <span className="text-xs font-medium text-slate-500">
                    Anak
                  </span>
                </div>
                <p className="mt-1 text-[11px] font-semibold text-rose-600">
                  {onlyIntervensi
                    ? "Filter aktif · Klik untuk reset"
                    : "Klik untuk filter non-normal"}
                </p>
              </div>
              <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <Activity className="h-5 w-5" />
              </span>
            </button>
          </section>

          <section className="min-w-0 rounded-2xl border border-slate-100 bg-white p-4 shadow-2xs sm:p-6">
            <div className="grid grid-cols-1 gap-3 md:grid-cols-12">
              <div className="relative md:col-span-6">
                <Search className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-400" />
                <input
                  aria-label="Cari nama balita atau nama orang tua"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 py-2.5 pr-4 pl-10 text-sm text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setPencarian(e.target.value)}
                  placeholder="Cari nama balita, nama ibu, atau posyandu..."
                  type="text"
                  value={pencarian}
                />
              </div>

              <div className="md:col-span-3">
                <select
                  aria-label="Filter status gizi"
                  className="w-full rounded-xl border border-slate-200 bg-slate-50/60 px-3.5 py-2.5 text-sm font-medium text-slate-700 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => {
                    setOnlyIntervensi(false);
                    setFilterStatus(
                      e.target.value as "Semua" | StatusGiziBalita
                    );
                  }}
                  value={filterStatus}
                >
                  <option value="Semua">Semua Status Gizi</option>
                  <option value="Normal Gizi Baik">Normal Gizi Baik</option>
                  <option value="Risiko Stunting">Risiko Stunting</option>
                  <option value="Indikasi Stunting">Indikasi Stunting</option>
                  <option value="Wasting (Gizi Kurang)">
                    Wasting (Gizi Kurang)
                  </option>
                  <option value="Underweight (BB Kurang)">
                    Underweight (BB Kurang)
                  </option>
                  <option value="Overweight (Gizi Lebih)">
                    Overweight (Gizi Lebih)
                  </option>
                </select>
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
            </div>

            <div className="mt-5 w-full overflow-x-auto">
              <table className="w-full min-w-[740px] text-left text-sm">
                <thead>
                  <tr className="border-b border-slate-100 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                    <th className="py-3 pr-4">Nama Balita</th>
                    <th className="px-3 py-3">Usia</th>
                    <th className="px-3 py-3">Orang Tua (Ibu)</th>
                    <th className="px-3 py-3">Posyandu</th>
                    <th className="px-3 py-3">Pengukuran Terakhir</th>
                    <th className="px-3 py-3">Status Gizi</th>
                    <th className="py-3 pl-3 text-right">Aksi</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td
                        className="py-10 text-center text-sm text-slate-500"
                        colSpan={7}
                      >
                        Memuat data balita dari server...
                      </td>
                    </tr>
                  ) : hasilFilter.length === 0 ? (
                    <tr>
                      <td
                        className="py-10 text-center text-sm text-slate-500"
                        colSpan={7}
                      >
                        {daftarBalita.length === 0
                          ? "Belum ada data balita tersimpan. Klik 'Tambah Balita Baru' untuk mendaftarkan anak."
                          : "Tidak ada data balita yang sesuai dengan filter."}
                      </td>
                    </tr>
                  ) : (
                    hasilFilter.map((item) => (
                      <tr
                        className="transition hover:bg-slate-50/80"
                        key={item.id}
                      >
                        <td className="py-3.5 pr-4 font-bold text-slate-900">
                          {item.nama}
                        </td>
                        <td className="px-3 py-3.5 text-xs font-semibold text-slate-700 whitespace-nowrap">
                          {item.usiaBulan} Bln
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {item.namaOrangTua}
                        </td>
                        <td className="px-3 py-3.5 text-xs text-slate-600 whitespace-nowrap">
                          {item.posyandu}
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <p className="text-xs font-bold text-slate-800">
                            {item.bbKg.toFixed(2)} kg · {item.tbCm.toFixed(1)}{" "}
                            cm
                          </p>
                          <p className="text-[11px] text-slate-400">
                            {item.tanggalUkur}
                          </p>
                        </td>
                        <td className="px-3 py-3.5 whitespace-nowrap">
                          <BadgeStatusGizi status={item.status} />
                        </td>
                        <td className="py-3.5 pl-3 text-right whitespace-nowrap">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <Link
                              className="inline-flex items-center gap-1 rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80] transition hover:bg-[#00A896]/20"
                              href={`/kader/data-balita/${item.id}`}
                            >
                              <Eye className="h-3.5 w-3.5" />
                              <span>Detail</span>
                            </Link>
                            <Link
                              aria-label={`Timbang ${item.nama}`}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
                              href={`/kader/penimbangan?balita=${item.id}`}
                            >
                              <Pencil className="h-4 w-4" />
                            </Link>
                            <button
                              aria-label={`Hapus ${item.nama}`}
                              className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-50 hover:text-rose-600"
                              onClick={() => handleHapus(item.id)}
                              type="button"
                            >
                              <Trash2 className="h-4 w-4" />
                            </button>
                          </div>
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

      {openModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-2xs">
          <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl border border-slate-100 bg-white p-5 shadow-xl sm:p-6">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3.5">
              <div>
                <h2 className="text-base font-bold text-slate-900 sm:text-lg">
                  Tambah Balita Baru
                </h2>
                <p className="text-xs text-slate-500">
                  Tautkan balita ke akun orang tua yang sudah terdaftar.
                </p>
              </div>
              <button
                aria-label="Tutup modal"
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
                onClick={() => setOpenModal(false)}
                type="button"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {errorMsg && (
              <div className="mt-3 rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2.5 text-xs font-semibold text-rose-700">
                {errorMsg}
              </div>
            )}

            <form className="mt-4 space-y-4" onSubmit={handleTambahBalita}>
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Akun Orang Tua (Ibu)
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-800 placeholder:text-slate-400 focus:border-[#00A896] focus:outline-none sm:text-sm"
                  onChange={(e) => {
                    const val = e.target.value;
                    setCariOrangTua(val);
                    const q = val.trim().toLowerCase();
                    if (q) {
                      const match = daftarOrangTua.find((o) =>
                        (o.nama_ibu || "").toLowerCase().includes(q)
                      );
                      if (match) setIdOrangTua(String(match.id_orangtua));
                    }
                  }}
                  placeholder="Ketik nama ibu untuk mencari cepat..."
                  type="text"
                  value={cariOrangTua}
                />
                <select
                  className="mt-2 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setIdOrangTua(e.target.value)}
                  required
                  value={idOrangTua}
                >
                  <option value="">-- Pilih Orang Tua --</option>
                  {daftarOrangTuaTersaring.map((ortu) => (
                    <option
                      key={ortu.id_orangtua}
                      value={String(ortu.id_orangtua)}
                    >
                      {ortu.nama_ibu || `Orang Tua #${ortu.id_orangtua}`}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  NIK Balita (16 Digit)
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  inputMode="numeric"
                  maxLength={16}
                  minLength={16}
                  onChange={(e) =>
                    setNikBalita(e.target.value.replace(/\D/g, ""))
                  }
                  placeholder="16 digit NIK anak"
                  required
                  type="text"
                  value={nikBalita}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Nama Lengkap Balita
                </label>
                <input
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setNamaBalita(e.target.value)}
                  placeholder="Contoh: Rizal Pratama"
                  required
                  type="text"
                  value={namaBalita}
                />
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Tanggal Lahir
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    onChange={(e) => setTanggalLahir(e.target.value)}
                    required
                    type="date"
                    value={tanggalLahir}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    Jenis Kelamin
                  </label>
                  <select
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    onChange={(e) =>
                      setJenisKelamin(e.target.value as "L" | "P")
                    }
                    value={jenisKelamin}
                  >
                    <option value="L">Laki-Laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              </div>

              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    BB Lahir (kg)
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    min="0.5"
                    onChange={(e) => setBbLahir(e.target.value)}
                    required
                    step="0.01"
                    type="number"
                    value={bbLahir}
                  />
                </div>

                <div>
                  <label className="block text-xs font-semibold text-slate-700">
                    TB Lahir (cm)
                  </label>
                  <input
                    className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm text-slate-900 focus:border-[#00A896] focus:bg-white focus:outline-none"
                    min="20"
                    onChange={(e) => setTbLahir(e.target.value)}
                    required
                    step="0.1"
                    type="number"
                    value={tbLahir}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Unit Posyandu
                </label>
                <select
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-medium text-slate-800 focus:border-[#00A896] focus:bg-white focus:outline-none"
                  onChange={(e) => setPosyanduUnit(e.target.value)}
                  required
                  value={posyanduUnit}
                >
                  {Array.from(
                    new Set([...OPSI_UNIT_POSYANDU, posyanduUnit])
                  ).map((unit) => (
                    <option key={unit} value={unit}>
                      {unit}
                    </option>
                  ))}
                </select>
              </div>

              <div className="flex justify-end gap-2 border-t border-slate-100 pt-4">
                <button
                  className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
                  onClick={() => setOpenModal(false)}
                  type="button"
                >
                  Batal
                </button>
                <button
                  className="rounded-xl bg-[#00A896] px-4 py-2 text-xs font-semibold text-white hover:bg-[#008f80] disabled:opacity-60 sm:text-sm"
                  disabled={savingBalita}
                  type="submit"
                >
                  {savingBalita ? "Menyimpan..." : "Simpan Balita"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {popupSukses && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-2xs">
          <div className="w-full max-w-sm rounded-2xl border border-emerald-100 bg-white p-6 text-center shadow-xl">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-emerald-50 text-emerald-600">
              <CheckCircle2 className="h-8 w-8" />
            </div>
            <h3 className="mt-4 text-lg font-bold text-slate-900">
              Data Berhasil Disimpan
            </h3>
            <p className="mt-1.5 text-xs text-slate-600 sm:text-sm">
              {popupSukses}
            </p>
            <button
              className="mt-5 w-full rounded-xl bg-[#00A896] px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-[#008f80]"
              onClick={() => setPopupSukses(null)}
              type="button"
            >
              Oke, Mengerti
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

export default function KaderDataBalitaPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
          Memuat data balita...
        </div>
      }
    >
      <KaderDataBalitaContent />
    </Suspense>
  );
}