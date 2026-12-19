"use client";

import { Suspense, useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  AlertTriangle,
  ArrowLeft,
  Baby,
  Bell,
  CalendarDays,
  CheckCheck,
  Loader2,
  RefreshCw,
} from "lucide-react";
import type { NotifikasiItem } from "@/components/NotificationBell";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

export type NotifRoleType = "kader" | "admin" | "orangtua";
type FilterTab = "semua" | "belum_dibaca" | "jadwal" | "risiko" | "gizi";

interface NotifikasiCenterProps {
  forcedRole?: NotifRoleType;
}

function getToken(role: NotifRoleType): string {
  if (typeof window === "undefined") return "";
  if (role === "orangtua") {
    return (
      localStorage.getItem("poligizi_ortu_token") ||
      localStorage.getItem("poligizi_token") ||
      localStorage.getItem("poligizi_auth_token") ||
      ""
    );
  }
  return (
    localStorage.getItem("poligizi_kader_token") ||
    localStorage.getItem("poligizi_token") ||
    localStorage.getItem("poligizi_auth_token") ||
    ""
  );
}

function backHrefForRole(role: NotifRoleType): string {
  if (role === "admin") return "/admin/dashboard";
  if (role === "orangtua") return "/orangtua/dashboard";
  return "/kader/dashboard";
}

function NotifikasiCenterContent({ forcedRole }: NotifikasiCenterProps) {
  const searchParams = useSearchParams();
  const rawRole = (
    forcedRole ||
    searchParams.get("role") ||
    "kader"
  ).toLowerCase();
  const role: NotifRoleType =
    rawRole === "admin" || rawRole === "orangtua" ? rawRole : "kader";
  const unitParam = (searchParams.get("unit") || "").trim();

  const [items, setItems] = useState<NotifikasiItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [tab, setTab] = useState<FilterTab>("semua");
  const [loading, setLoading] = useState(true);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const storageKey = `poligizi_notif_read_${role}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setReadIds(saved);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  const loadNotifikasi = useCallback(async () => {
    setLoading(true);
    setErrorMsg(null);
    const token = getToken(role);
    try {
      const params = new URLSearchParams({ role });
      if (unitParam) params.set("unit", unitParam);

      const res = await fetch(`${API_BASE_URL}/notifikasi?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          ...(token ? { Authorization: `Bearer ${token}` } : {}),
        },
      });
      if (!res.ok) {
        throw new Error(`Gagal memuat notifikasi (HTTP ${res.status}).`);
      }
      const json = await res.json();
      setItems(Array.isArray(json?.data) ? json.data : []);
    } catch (err) {
      setErrorMsg(
        err instanceof Error ? err.message : "Gagal terhubung ke server API."
      );
    } finally {
      setLoading(false);
    }
  }, [role, unitParam]);

  useEffect(() => {
    loadNotifikasi();
  }, [loadNotifikasi]);

  const enriched = useMemo(
    () =>
      items.map((it) => ({
        ...it,
        is_read: Boolean(it.is_read || readIds.includes(it.id_notifikasi)),
      })),
    [items, readIds]
  );

  const unreadCount = enriched.filter((it) => !it.is_read).length;

  const filtered = useMemo(() => {
    return enriched.filter((it) => {
      if (tab === "belum_dibaca") return !it.is_read;
      if (tab === "jadwal") return it.jenis === "jadwal";
      if (tab === "risiko") return it.jenis === "risiko";
      if (tab === "gizi") return it.jenis === "gizi" || it.jenis === "risiko";
      return true;
    });
  }, [enriched, tab]);

  function markAllRead() {
    const allIds = items.map((it) => it.id_notifikasi);
    setReadIds(allIds);
    localStorage.setItem(storageKey, JSON.stringify(allIds));
  }

  function markOneRead(id: string) {
    setReadIds((prev) => {
      if (prev.includes(id)) return prev;
      const next = [...prev, id];
      localStorage.setItem(storageKey, JSON.stringify(next));
      return next;
    });
  }

  const roleTitle =
    role === "admin"
      ? "Pusat Notifikasi Admin / Nakes"
      : role === "orangtua"
        ? "Notifikasi Orang Tua"
        : "Pusat Notifikasi Kader";

  return (
    <div className="min-h-screen w-full overflow-x-clip bg-[#F8FAFC] text-slate-900">
      <main className="mx-auto w-full max-w-4xl space-y-5 px-4 py-6 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-slate-100 bg-white px-4 py-3.5 shadow-xs sm:px-6">
          <div className="flex items-center gap-3">
            <Link
              className="inline-flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 text-slate-700 hover:bg-slate-50"
              href={backHrefForRole(role)}
            >
              <ArrowLeft className="h-4 w-4" />
            </Link>
            <div>
              <h1 className="text-lg font-bold text-slate-900 sm:text-xl">
                {roleTitle}
              </h1>
              <p className="text-xs text-slate-500 sm:text-sm">
                {unitParam ? `${unitParam} · ` : ""}
                {unreadCount} belum dibaca dari {enriched.length} pesan
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 sm:text-sm"
              onClick={loadNotifikasi}
              type="button"
            >
              <RefreshCw className="h-4 w-4" />
              <span>Muat Ulang</span>
            </button>
            {unreadCount > 0 && (
              <button
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#00A896] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#008f80] sm:text-sm"
                onClick={markAllRead}
                type="button"
              >
                <CheckCheck className="h-4 w-4" />
                <span>Tandai Semua Dibaca</span>
              </button>
            )}
          </div>
        </div>

        <div className="flex gap-2 overflow-x-auto pb-1">
          {(
            [
              { id: "semua", label: `Semua (${enriched.length})` },
              { id: "belum_dibaca", label: `Belum Dibaca (${unreadCount})` },
              { id: "jadwal", label: "Jadwal Posyandu" },
              ...(role === "orangtua"
                ? [{ id: "gizi" as const, label: "Hasil Gizi Anak" }]
                : [{ id: "risiko" as const, label: "Risiko Gizi" }]),
            ] as { id: FilterTab; label: string }[]
          ).map((item) => (
            <button
              className={`shrink-0 rounded-xl px-4 py-2.5 text-xs font-semibold transition sm:text-sm ${
                tab === item.id
                  ? "bg-[#00A896] text-white shadow-xs"
                  : "border border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
              }`}
              key={item.id}
              onClick={() => setTab(item.id)}
              type="button"
            >
              {item.label}
            </button>
          ))}
        </div>

        {errorMsg && (
          <div className="rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm font-medium text-rose-700">
            {errorMsg}
          </div>
        )}

        {loading ? (
          <div className="flex items-center justify-center gap-2 rounded-2xl border border-slate-100 bg-white py-14 text-sm text-slate-500">
            <Loader2 className="h-5 w-5 animate-spin text-[#008f80]" />
            <span>Memuat daftar notifikasi...</span>
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-slate-100 bg-white p-10 text-center">
            <Bell className="mx-auto h-8 w-8 text-slate-300" />
            <p className="mt-3 text-sm font-semibold text-slate-700">
              Tidak ada notifikasi di tab ini
            </p>
          </div>
        ) : (
          <div className="space-y-3">
            {filtered.map((item) => (
              <article
                className={`rounded-2xl border p-4 transition sm:p-5 ${
                  item.is_read
                    ? "border-slate-100 bg-white"
                    : "border-[#00A896]/35 bg-[#00A896]/5 shadow-xs"
                }`}
                key={item.id_notifikasi}
              >
                <div className="flex items-start gap-3.5">
                  <span
                    className={`mt-0.5 flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${
                      item.jenis === "risiko"
                        ? "bg-rose-100 text-rose-700"
                        : item.jenis === "gizi"
                          ? "bg-teal-100 text-[#008f80]"
                          : "bg-[#00A896]/15 text-[#008f80]"
                    }`}
                  >
                    {item.jenis === "risiko" ? (
                      <AlertTriangle className="h-5 w-5" />
                    ) : item.jenis === "gizi" ? (
                      <Baby className="h-5 w-5" />
                    ) : (
                      <CalendarDays className="h-5 w-5" />
                    )}
                  </span>

                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <h2 className="text-sm font-bold text-slate-900 sm:text-base">
                        {item.judul}
                      </h2>
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-semibold ${
                          item.is_read
                            ? "bg-slate-100 text-slate-600"
                            : "bg-[#00A896] text-white"
                        }`}
                      >
                        {item.is_read ? "Sudah dibaca" : "Baru"}
                      </span>
                    </div>

                    <p className="mt-1.5 text-sm leading-relaxed text-slate-700">
                      {item.pesan}
                    </p>

                    <div className="mt-3.5 flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 pt-3">
                      <span className="text-xs font-medium text-slate-500">
                        Status: {item.waktu || "Terbaru"}
                      </span>

                      <div className="flex items-center gap-2.5">
                        {!item.is_read && (
                          <button
                            className="rounded-xl border border-[#00A896]/30 bg-white px-3 py-1.5 text-xs font-semibold text-[#008f80] hover:bg-[#00A896]/10"
                            onClick={() => markOneRead(item.id_notifikasi)}
                            type="button"
                          >
                            Tandai dibaca
                          </button>
                        )}
                        {item.href && (
                          <Link
                            className="rounded-xl bg-slate-900 px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-slate-800"
                            href={item.href}
                            onClick={() => markOneRead(item.id_notifikasi)}
                          >
                            Buka detail
                          </Link>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
    </div>
  );
}

export function NotifikasiCenter({ forcedRole }: NotifikasiCenterProps) {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
          Memuat notifikasi...
        </div>
      }
    >
      <NotifikasiCenterContent forcedRole={forcedRole} />
    </Suspense>
  );
}