"use client";

import { useEffect, useMemo, useState } from "react";
import {
  AlertTriangle,
  Bell,
  BellRing,
  BookOpen,
  CalendarCheck,
  CalendarDays,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock3,
  Loader2,
  MapPin,
  Scale,
  Syringe,
  UsersRound,
} from "lucide-react";
import SidebarOrangTua from "@/components/SidebarOrangTua";
import { NotificationBell } from "@/components/NotificationBell";
import type { User } from "@/types";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

interface PenimbanganApi {
  id_penimbangan: number;
  tanggal_pengukuran: string;
  usia_bulan: number;
  berat_badan_kg: number;
  tinggi_badan_cm: number;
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
  layanan?: string[] | null;
  persiapan?: string | null;
}

interface PosyanduSchedule {
  id: string;
  date: string;
  weekday: string;
  time: string;
  title: string;
  location: string;
  address: string;
  services: string[];
  preparation: string;
  status: "Mendatang" | "Terjadwal" | "Persiapan" | "Selesai";
}

interface AttendanceRecord {
  id: string;
  date: string;
  title: string;
  location: string;
  status: "Hadir";
  note: string;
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

function mapJadwalToCard(item: JadwalApi): PosyanduSchedule {
  const services =
    Array.isArray(item.layanan) && item.layanan.length > 0
      ? item.layanan
      : [
          "Penimbangan berat badan",
          "Pengukuran tinggi/panjang badan",
          "Pengukuran lingkar kepala & LiLA",
          "Konseling gizi & MPASI/makanan keluarga",
        ];

  return {
    id: String(item.id_jadwal),
    date: formatTanggalIndo(item.tanggal_kegiatan),
    weekday: item.hari || "Jadwal",
    time: item.waktu,
    title: item.judul,
    location: item.lokasi || item.posyandu_unit,
    address:
      item.alamat || "Kelurahan Padangsari, Kecamatan Banyumanik, Semarang",
    services,
    preparation:
      item.persiapan ||
      "Bawa Buku KIA dan pastikan anak dalam kondisi nyaman sebelum pengukuran.",
    status: item.status === "Terjadwal" ? "Mendatang" : item.status,
  };
}

function ScheduleCard({ schedule }: { schedule: PosyanduSchedule }) {
  return (
    <article className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div className="flex items-start gap-3">
          <span className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-teal-50 text-[#008f80]">
            <CalendarDays aria-hidden="true" className="h-5 w-5" />
          </span>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h3 className="font-bold text-slate-900">{schedule.title}</h3>
              <span className="rounded-full border border-teal-200 bg-teal-50 px-2.5 py-1 text-[11px] font-semibold text-teal-700">
                {schedule.status}
              </span>
            </div>
            <p className="mt-1 text-sm font-medium text-[#008f80]">
              {schedule.weekday}, {schedule.date}
            </p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500">
              <Clock3 aria-hidden="true" className="h-3.5 w-3.5" />
              {schedule.time}
            </p>
          </div>
        </div>
        <div className="sm:text-right">
          <p className="flex items-center gap-1.5 text-sm font-semibold text-slate-700 sm:justify-end">
            <MapPin aria-hidden="true" className="h-4 w-4 text-[#008f80]" />
            {schedule.location}
          </p>
          <p className="mt-1 text-xs leading-5 text-slate-500">
            {schedule.address}
          </p>
        </div>
      </div>

      <div className="mt-5 grid gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">
            Layanan tersedia
          </p>
          <ul className="mt-2 grid gap-2">
            {schedule.services.map((service) => (
              <li
                className="flex items-center gap-2 text-sm text-slate-600"
                key={service}
              >
                <CheckCircle2
                  aria-hidden="true"
                  className="h-4 w-4 shrink-0 text-[#00A896]"
                />
                {service}
              </li>
            ))}
          </ul>
        </div>
        <div className="rounded-xl bg-amber-50/80 p-4">
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-amber-800">
            <BookOpen aria-hidden="true" className="h-4 w-4" />
            Persiapan orang tua
          </p>
          <p className="mt-2 text-sm leading-6 text-amber-900/80">
            {schedule.preparation}
          </p>
        </div>
      </div>
    </article>
  );
}

export default function JadwalOrangTuaPage() {
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<"upcoming" | "history">("upcoming");
  const [parentUser, setParentUser] = useState<User>({
    id: "ortu-001",
    nama: "Orang Tua Balita",
    email: "ortu@poligizi.test",
    role: "orangtua",
    posyandu: "Posyandu Mawar RW 02",
  });
  const [daftarBalita, setDaftarBalita] = useState<BalitaDashboardApi[]>([]);
  const [selectedChildId, setSelectedChildId] = useState<number | null>(null);
  const [jadwalApi, setJadwalApi] = useState<JadwalApi[]>([]);
  const [isConfirmed, setIsConfirmed] = useState(false);
  const [isReminderSet, setIsReminderSet] = useState(false);

  useEffect(() => {
    let active = true;

    async function fetchJadwalData() {
      setLoading(true);
      setErrorMsg(null);

      try {
        const ortuToken = localStorage.getItem("poligizi_ortu_token") ?? "";
        if (!ortuToken) {
          window.location.href = "/login";
          return;
        }

        const headers = {
          Accept: "application/json",
          Authorization: `Bearer ${ortuToken}`,
        };

        const [dashRes, jadwalRes] = await Promise.all([
          fetch(`${API_BASE_URL}/orang-tua/dashboard`, { headers }),
          fetch(`${API_BASE_URL}/jadwal-posyandu`, { headers }),
        ]);

        const dashJson = await dashRes.json();
        if (!dashRes.ok) {
          throw new Error(
            dashJson.message || "Gagal mengambil data profil dari server."
          );
        }

        const jadwalJson = await jadwalRes.json();
        if (!jadwalRes.ok) {
          throw new Error(
            jadwalJson.message || "Gagal mengambil jadwal Posyandu dari server."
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

        setJadwalApi(Array.isArray(jadwalJson.data) ? jadwalJson.data : []);
      } catch (err) {
        if (!active) return;
        setErrorMsg(
          err instanceof Error
            ? err.message
            : "Gagal memuat data jadwal dari server."
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    fetchJadwalData();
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

  const posyanduName =
    selectedChild?.posyandu_unit || parentUser.posyandu || "Posyandu Mawar RW 02";

  const schedules = useMemo(() => {
    const filtered = jadwalApi.filter(
      (j) => j.posyandu_unit.toLowerCase() === posyanduName.toLowerCase()
    );
    const source = filtered.length > 0 ? filtered : jadwalApi;
    return source.map(mapJadwalToCard);
  }, [jadwalApi, posyanduName]);

  const attendanceHistory: AttendanceRecord[] = useMemo(() => {
    const raw = selectedChild?.penimbangan ?? [];
    return [...raw]
      .sort(
        (a, b) =>
          new Date(b.tanggal_pengukuran).getTime() -
            new Date(a.tanggal_pengukuran).getTime() ||
          b.id_penimbangan - a.id_penimbangan
      )
      .map((item) => ({
        id: String(item.id_penimbangan),
        date: formatTanggalIndo(item.tanggal_pengukuran),
        title: `Penimbangan Bulanan (Usia ${item.usia_bulan} bln)`,
        location: posyanduName,
        status: "Hadir",
        note: `Tercatat BB ${Number(item.berat_badan_kg).toFixed(1)} kg dan TB ${Number(
          item.tinggi_badan_cm
        ).toFixed(1)} cm.`,
      }));
  }, [selectedChild, posyanduName]);

  const featuredSchedule = schedules[0] ?? null;
  const upcomingSchedules = schedules.slice(1);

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
              <span>{posyanduName}</span>
              <span>/</span>
              <span className="font-semibold text-slate-700">
                Jadwal Posyandu
              </span>
            </div>

            <div className="flex items-center gap-3">
              <NotificationBell
                pageHref="/notifikasi?role=orangtua"
                role="orangtua"
                unitFilter={posyanduName}
              />
              <span className="rounded-full bg-[#00A896]/10 px-3 py-1 text-xs font-semibold text-[#008f80]">
                Orang Tua Balita
              </span>
            </div>
          </div>

          <header className="mb-7 flex flex-col gap-5 sm:mb-8 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <p className="mb-1 text-sm font-medium text-[#008f80]">
                {posyanduName} · Padangsari, Banyumanik
              </p>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Jadwal &amp; kegiatan Posyandu
              </h1>
              <p className="mt-2 text-sm leading-6 text-slate-500">
                Atur kunjungan dan lihat riwayat kehadiran balita di Posyandu.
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
                  onChange={(event) => {
                    setSelectedChildId(Number(event.target.value));
                    setIsConfirmed(false);
                    setIsReminderSet(false);
                  }}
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
              <span>Memuat data jadwal dan kehadiran...</span>
            </div>
          ) : (
            <>
              <div
                aria-label="Filter jadwal"
                className="mb-6 flex w-full max-w-md gap-1 rounded-2xl border border-slate-100 bg-white p-1.5 shadow-sm"
                role="tablist"
              >
                <button
                  aria-selected={activeTab === "upcoming"}
                  className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
                    activeTab === "upcoming"
                      ? "bg-[#00A896]/10 text-[#008f80]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                  onClick={() => setActiveTab("upcoming")}
                  role="tab"
                  type="button"
                >
                  <CalendarDays aria-hidden="true" className="h-4 w-4" />
                  Jadwal Mendatang
                </button>
                <button
                  aria-selected={activeTab === "history"}
                  className={`flex min-h-11 flex-1 items-center justify-center gap-2 rounded-xl px-3 text-sm font-semibold transition ${
                    activeTab === "history"
                      ? "bg-[#00A896]/10 text-[#008f80]"
                      : "text-slate-500 hover:bg-slate-50"
                  }`}
                  onClick={() => setActiveTab("history")}
                  role="tab"
                  type="button"
                >
                  <UsersRound aria-hidden="true" className="h-4 w-4" />
                  Riwayat Kehadiran ({attendanceHistory.length})
                </button>
              </div>

              {activeTab === "upcoming" ? (
                <div aria-label="Jadwal mendatang" role="tabpanel">
                  {!featuredSchedule ? (
                    <div className="rounded-2xl border border-slate-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
                      Belum ada jadwal Posyandu yang terdaftar di database untuk{" "}
                      {posyanduName}.
                    </div>
                  ) : (
                    <>
                      <section className="mb-7 overflow-hidden rounded-3xl bg-gradient-to-br from-[#00A896] to-[#078f83] p-5 text-white shadow-sm sm:p-7">
                        <div className="flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
                          <div className="max-w-2xl">
                            <span className="mb-4 inline-flex items-center gap-2 rounded-full border border-white/25 bg-white/15 px-3 py-1.5 text-xs font-semibold">
                              <CalendarCheck
                                aria-hidden="true"
                                className="h-4 w-4"
                              />
                              Jadwal terdekat ·{" "}
                              {selectedChild?.nama_balita || "Balita"}
                            </span>
                            <h2 className="text-2xl font-bold tracking-tight sm:text-3xl">
                              {featuredSchedule.title}
                            </h2>
                            <p className="mt-2 text-sm text-teal-50 sm:text-base">
                              {featuredSchedule.weekday}, {featuredSchedule.date}{" "}
                              · {featuredSchedule.time}
                            </p>

                            <div className="mt-5 flex items-start gap-3 rounded-2xl border border-white/20 bg-white/10 p-4">
                              <MapPin
                                aria-hidden="true"
                                className="mt-0.5 h-5 w-5 shrink-0 text-teal-100"
                              />
                              <div>
                                <p className="font-semibold">
                                  {featuredSchedule.location}
                                </p>
                                <p className="mt-1 text-sm leading-5 text-teal-50">
                                  {featuredSchedule.address}
                                </p>
                              </div>
                            </div>

                            <div className="mt-5 flex flex-wrap gap-2">
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                <Scale
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5"
                                />
                                Penimbangan Bulanan
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                <Syringe
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5"
                                />
                                Konseling Gizi
                              </span>
                              <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1.5 text-xs font-medium">
                                <CalendarCheck
                                  aria-hidden="true"
                                  className="h-3.5 w-3.5"
                                />
                                Pemantauan Kurva
                              </span>
                            </div>
                          </div>

                          <div className="flex w-full flex-col gap-3 rounded-2xl border border-white/20 bg-white/10 p-4 lg:max-w-xs">
                            <p className="text-sm font-semibold">
                              Siapkan kunjungan Anda
                            </p>
                            <button
                              aria-pressed={isConfirmed}
                              className={`flex min-h-12 items-center justify-center gap-2 rounded-xl px-4 text-sm font-semibold transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white ${
                                isConfirmed
                                  ? "bg-white/20 text-white hover:bg-white/25"
                                  : "bg-white text-[#007f72] hover:bg-teal-50"
                              }`}
                              onClick={() => setIsConfirmed((prev) => !prev)}
                              type="button"
                            >
                              {isConfirmed ? (
                                <Check
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />
                              ) : (
                                <CalendarCheck
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />
                              )}
                              {isConfirmed
                                ? "Kehadiran dikonfirmasi"
                                : "Konfirmasi Hadir"}
                            </button>
                            <button
                              aria-pressed={isReminderSet}
                              className="flex min-h-11 items-center justify-center gap-2 rounded-xl border border-white/35 px-4 text-sm font-semibold text-white transition hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-white"
                              onClick={() => setIsReminderSet((prev) => !prev)}
                              type="button"
                            >
                              {isReminderSet ? (
                                <BellRing
                                  aria-hidden="true"
                                  className="h-4 w-4"
                                />
                              ) : (
                                <Bell aria-hidden="true" className="h-4 w-4" />
                              )}
                              {isReminderSet
                                ? "Pengingat dipasang"
                                : "Pasang Pengingat"}
                            </button>
                          </div>
                        </div>
                      </section>

                      <section aria-labelledby="schedule-list-heading">
                        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
                          <div>
                            <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                              Catat tanggalnya
                            </p>
                            <h2
                              className="mt-1 text-lg font-bold text-slate-900"
                              id="schedule-list-heading"
                            >
                              Jadwal kegiatan berikutnya
                            </h2>
                          </div>
                          <span className="text-xs text-slate-400">
                            {schedules.length} jadwal tersedia
                          </span>
                        </div>
                        <div className="space-y-4">
                          {upcomingSchedules.map((schedule) => (
                            <ScheduleCard
                              key={schedule.id}
                              schedule={schedule}
                            />
                          ))}
                        </div>
                      </section>
                    </>
                  )}
                </div>
              ) : (
                <section
                  aria-label="Riwayat kehadiran"
                  className="rounded-2xl border border-slate-100 bg-white p-5 shadow-sm sm:p-6"
                  role="tabpanel"
                >
                  <div className="mb-5">
                    <p className="text-xs font-semibold uppercase tracking-wide text-[#008f80]">
                      Catatan kunjungan
                    </p>
                    <h2 className="mt-1 text-lg font-bold text-slate-900">
                      Riwayat kehadiran anak
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Berdasarkan pencatatan penimbangan untuk{" "}
                      {selectedChild?.nama_balita || "balita"}
                    </p>
                  </div>

                  {attendanceHistory.length === 0 ? (
                    <p className="rounded-xl bg-slate-50 p-6 text-center text-sm text-slate-500">
                      Belum ada riwayat kehadiran/penimbangan yang tercatat.
                    </p>
                  ) : (
                    <div className="divide-y divide-slate-100">
                      {attendanceHistory.map((record) => (
                        <article
                          className="flex flex-col gap-3 py-4 first:pt-0 last:pb-0 sm:flex-row sm:items-center sm:justify-between"
                          key={record.id}
                        >
                          <div className="flex items-start gap-3">
                            <span className="mt-0.5 flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-green-50 text-green-700">
                              <CheckCircle2
                                aria-hidden="true"
                                className="h-5 w-5"
                              />
                            </span>
                            <div>
                              <div className="flex flex-wrap items-center gap-2">
                                <h3 className="font-semibold text-slate-900">
                                  {record.title}
                                </h3>
                                <span className="rounded-full border border-green-200 bg-green-50 px-2.5 py-1 text-[11px] font-semibold text-green-700">
                                  {record.status}
                                </span>
                              </div>
                              <p className="mt-1 text-sm text-slate-500">
                                Ananda {selectedChild?.nama_balita || "Balita"}
                              </p>
                              <p className="mt-1 text-xs leading-5 text-slate-500">
                                {record.note}
                              </p>
                            </div>
                          </div>
                          <div className="pl-[3.25rem] text-left sm:pl-0 sm:text-right">
                            <p className="text-sm font-semibold text-slate-700">
                              {record.date}
                            </p>
                            <p className="mt-1 flex items-center gap-1.5 text-xs text-slate-500 sm:justify-end">
                              <MapPin
                                aria-hidden="true"
                                className="h-3.5 w-3.5"
                              />
                              {record.location}
                            </p>
                          </div>
                        </article>
                      ))}
                    </div>
                  )}
                </section>
              )}
            </>
          )}
        </div>
      </main>
    </>
  );
}