"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Bell, Calendar, CheckCheck, ExternalLink, AlertTriangle } from "lucide-react";

const API_BASE_URL =
  process.env.NEXT_PUBLIC_API_URL || "http://127.0.0.1:8001/api";

export interface NotifikasiItem {
  id_notifikasi: string;
  judul: string;
  pesan: string;
  waktu?: string;
  jenis?: "jadwal" | "risiko" | "gizi" | string;
  href?: string | null;
  is_read?: boolean;
}

interface NotificationBellProps {
  role?: "kader" | "admin" | "orangtua";
  unitFilter?: string;
  pageHref?: string;
}

function getToken(role: "kader" | "admin" | "orangtua"): string {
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

function buildNotifikasiUrl(
  pageHref: string,
  role: "kader" | "admin" | "orangtua",
  unitFilter?: string
): string {
  const [pathname, existingQuery] = pageHref.split("?");
  const params = new URLSearchParams(existingQuery || "");
  if (!pathname.endsWith("/notifikasi") && !params.get("role")) {
    params.set("role", role);
  } else if (pathname === "/notifikasi" && !params.get("role")) {
    params.set("role", role);
  }
  if (unitFilter && unitFilter.trim() !== "") {
    params.set("unit", unitFilter.trim());
  }
  const qs = params.toString();
  return qs ? `${pathname}?${qs}` : pathname;
}

export function NotificationBell({
  role = "kader",
  unitFilter,
  pageHref = "/notifikasi",
}: NotificationBellProps) {
  const router = useRouter();
  const containerRef = useRef<HTMLDivElement | null>(null);

  const [open, setOpen] = useState(false);
  const [items, setItems] = useState<NotifikasiItem[]>([]);
  const [readIds, setReadIds] = useState<string[]>([]);
  const [loading, setLoading] = useState(false);

  const storageKey = `poligizi_notif_read_${role}`;

  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem(storageKey) || "[]");
      if (Array.isArray(saved)) setReadIds(saved);
    } catch {
      setReadIds([]);
    }
  }, [storageKey]);

  const fetchNotif = useCallback(async () => {
    const token = getToken(role);
    if (!token) return;
    setLoading(true);
    try {
      const params = new URLSearchParams({ role });
      if (unitFilter) params.set("unit", unitFilter);

      const res = await fetch(`${API_BASE_URL}/notifikasi?${params.toString()}`, {
        headers: {
          Accept: "application/json",
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) return;
      const json = await res.json();
      const list: NotifikasiItem[] = Array.isArray(json?.data) ? json.data : [];
      setItems(list);
    } finally {
      setLoading(false);
    }
  }, [role, unitFilter]);

  useEffect(() => {
    fetchNotif();
  }, [fetchNotif]);

  useEffect(() => {
    function onOutsideClick(e: MouseEvent) {
      if (
        containerRef.current &&
        !containerRef.current.contains(e.target as Node)
      ) {
        setOpen(false);
      }
    }
    document.addEventListener("mousedown", onOutsideClick);
    return () => document.removeEventListener("mousedown", onOutsideClick);
  }, []);

  const enriched = items.map((it) => ({
    ...it,
    is_read: Boolean(it.is_read || readIds.includes(it.id_notifikasi)),
  }));
  const unreadCount = enriched.filter((it) => !it.is_read).length;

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

  const targetPageUrl = buildNotifikasiUrl(pageHref, role, unitFilter);

  function handleBellClick() {
    if (typeof window !== "undefined" && window.innerWidth < 640) {
      router.push(targetPageUrl);
      return;
    }
    setOpen((prev) => !prev);
  }

  return (
    <div className="relative" ref={containerRef}>
      <button
        aria-label="Notifikasi"
        className="relative flex h-10 w-10 items-center justify-center rounded-xl border border-slate-200 bg-white text-slate-700 transition hover:bg-slate-50"
        onClick={handleBellClick}
        type="button"
      >
        <Bell className="h-4 w-4" />
        {unreadCount > 0 && (
          <span className="absolute -top-1.5 -right-1.5 flex h-5 min-w-5 items-center justify-center rounded-full bg-[#00A896] px-1 text-[11px] font-bold text-white">
            {unreadCount > 99 ? "99+" : unreadCount}
          </span>
        )}
      </button>

      {open && (
        <div className="fixed inset-x-3 top-20 z-50 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl sm:absolute sm:inset-auto sm:top-12 sm:right-0 sm:w-[420px]">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">Notifikasi</h3>
              <p className="text-xs text-slate-500">
                {unreadCount} belum dibaca
              </p>
            </div>
            <div className="flex items-center gap-2">
              {unreadCount > 0 && (
                <button
                  className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-[#008f80] hover:bg-[#00A896]/10"
                  onClick={markAllRead}
                  type="button"
                >
                  <CheckCheck className="h-3.5 w-3.5" />
                  <span>Tandai dibaca</span>
                </button>
              )}
              <Link
                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1 text-xs font-semibold text-slate-700 hover:bg-slate-200"
                href={targetPageUrl}
                onClick={() => setOpen(false)}
              >
                <span>Buka halaman</span>
                <ExternalLink className="h-3 w-3" />
              </Link>
            </div>
          </div>

          <div className="mt-3 max-h-80 space-y-2 overflow-y-auto pr-1">
            {loading && items.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Memuat notifikasi...
              </p>
            ) : enriched.length === 0 ? (
              <p className="py-6 text-center text-xs text-slate-500">
                Belum ada notifikasi.
              </p>
            ) : (
              enriched.slice(0, 5).map((item) => (
                <div
                  className={`rounded-xl border p-3 transition ${
                    item.is_read
                      ? "border-slate-100 bg-white"
                      : "border-[#00A896]/25 bg-[#00A896]/5"
                  }`}
                  key={item.id_notifikasi}
                >
                  <div className="flex items-start gap-2.5">
                    <span
                      className={`mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${
                        item.jenis === "risiko"
                          ? "bg-rose-50 text-rose-600"
                          : "bg-[#00A896]/10 text-[#008f80]"
                      }`}
                    >
                      {item.jenis === "risiko" ? (
                        <AlertTriangle className="h-4 w-4" />
                      ) : (
                        <Calendar className="h-4 w-4" />
                      )}
                    </span>
                    <div className="min-w-0 flex-1">
                      <div className="flex items-start justify-between gap-2">
                        <p className="text-xs font-bold text-slate-900">
                          {item.judul}
                        </p>
                        {!item.is_read && (
                          <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[#00A896]" />
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-slate-600">
                        {item.pesan}
                      </p>
                      <div className="mt-2 flex items-center justify-between text-[11px] text-slate-400">
                        <span>{item.waktu || "Terbaru"}</span>
                        <div className="flex items-center gap-3">
                          {!item.is_read && (
                            <button
                              className="font-semibold text-[#008f80] hover:underline"
                              onClick={() => markOneRead(item.id_notifikasi)}
                              type="button"
                            >
                              Tandai dibaca
                            </button>
                          )}
                          {item.href && (
                            <Link
                              className="font-semibold text-slate-700 hover:underline"
                              href={item.href}
                              onClick={() => {
                                markOneRead(item.id_notifikasi);
                                setOpen(false);
                              }}
                            >
                              Lihat
                            </Link>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      )}
    </div>
  );
}