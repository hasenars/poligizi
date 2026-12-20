'use client';

import { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams } from 'next/navigation';
import { ArrowLeft, Bell, CalendarDays, HeartPulse } from 'lucide-react';
import { SidebarKader } from '@/components/SidebarKader';
import { BadgeStatus } from '@/components/ui/Badge';
import type { KaderBalita, KaderPenimbanganRecord } from '@/types';
import {
  readKaderBalita,
  readKaderPenimbangan,
} from '../data';

function DetailBalitaContent() {
  const { id } = useParams<{ id: string }>();
  const [balita, setBalita] = useState<KaderBalita | null>(null);
  const [riwayat, setRiwayat] = useState<KaderPenimbanganRecord[]>([]);
  const [errorMessage, setErrorMessage] = useState('');
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    let active = true;
    Promise.resolve().then(() => {
      if (!active) return;
      try {
        const balitaList = readKaderBalita();
        const selectedBalita = balitaList.find((item) => item.id === id);
        setBalita(selectedBalita ?? null);
        setRiwayat(
          readKaderPenimbangan()
            .filter((record) => record.balitaId === id)
            .sort((a, b) => b.tanggal.localeCompare(a.tanggal)),
        );
        setIsLoading(false);
      } catch (error) {
        setErrorMessage(
          error instanceof Error
            ? error.message
            : 'Data balita tidak dapat dimuat.',
        );
        setIsLoading(false);
      }
    });

    return () => {
      active = false;
    };
  }, [id]);

  const displayedBalita = balita;

  return (
    <div className="flex min-h-screen bg-[#F9FAFB] font-sans text-slate-800">
      <SidebarKader />
      <main className="flex min-w-0 flex-1 flex-col overflow-y-auto">
        <header className="sticky top-0 z-10 flex items-center justify-between border-b border-gray-100 bg-white px-8 py-4 shadow-sm">
          <div className="flex items-center gap-4 text-xs font-medium text-slate-500">
            <span className="font-semibold text-[#00A896]">
              Posyandu Mawar 04, Kelurahan Sukamaju
            </span>
            <span>/</span>
            <Link
              className="hover:text-[#00A896]"
              href="/kader/data-balita"
            >
              Data Balita
            </Link>
            <span>/</span>
            <span className="font-semibold text-slate-800">Detail Balita</span>
          </div>
          <div className="flex items-center gap-4">
            <Bell aria-hidden="true" className="h-5 w-5 text-slate-500" />
            <div className="flex items-center gap-3 border-l border-gray-200 pl-4">
              <div className="flex h-9 w-9 items-center justify-center rounded-full bg-[#00A896]/10 text-sm font-bold text-[#00A896]">
                SR
              </div>
              <div>
                <p className="text-xs font-bold text-slate-800">Ibu Siti Rahayu</p>
                <p className="text-[11px] text-slate-500">
                  Kader Posyandu Mawar 04
                </p>
              </div>
            </div>
          </div>
        </header>

        <div className="w-full space-y-6 p-8">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
            <div>
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">
                Detail Balita
              </h1>
              <p className="mt-1 text-xs text-slate-500">
                Profil dan riwayat pengukuran balita Posyandu Mawar 04.
              </p>
            </div>
            <Link
              className="inline-flex items-center gap-2 self-start rounded-xl border border-gray-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 shadow-sm transition hover:bg-gray-50"
              href="/kader/data-balita"
            >
              <ArrowLeft aria-hidden="true" className="h-4 w-4" />
              Kembali ke Data Balita
            </Link>
          </div>

          {errorMessage && (
            <p
              className="rounded-xl border border-rose-200 bg-rose-50 p-4 text-sm text-rose-700"
              role="alert"
            >
              {errorMessage}
            </p>
          )}

          {isLoading ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center text-sm text-slate-500 shadow-sm">
              Memuat data balita...
            </div>
          ) : !displayedBalita ? (
            <div className="rounded-2xl border border-gray-100 bg-white p-8 text-center shadow-sm">
              <p className="font-semibold text-slate-800">Balita tidak ditemukan.</p>
              <p className="mt-1 text-sm text-slate-500">
                Data mungkin sudah dihapus atau tautannya tidak valid.
              </p>
            </div>
          ) : (
            <>
              <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-6 flex items-center gap-4 border-b border-gray-100 pb-5">
                  <div
                    className={`flex h-14 w-14 items-center justify-center rounded-full text-lg font-bold ${
                      displayedBalita.gender === 'L'
                        ? 'bg-sky-100 text-sky-700'
                        : 'bg-pink-100 text-pink-700'
                    }`}
                  >
                    {displayedBalita.gender}
                  </div>
                  <div className="min-w-0 flex-1">
                    <h2 className="truncate text-lg font-bold text-slate-900">
                      {displayedBalita.nama}
                    </h2>
                    <p className="font-mono text-xs text-slate-500">
                      NIK: {displayedBalita.nik}
                    </p>
                  </div>
                  <BadgeStatus status={displayedBalita.status} />
                </div>

                <h3 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
                  <HeartPulse
                    aria-hidden="true"
                    className="h-4 w-4 text-[#00A896]"
                  />
                  Informasi Identitas & Orang Tua
                </h3>
                <dl className="grid gap-4 text-sm sm:grid-cols-2 lg:grid-cols-3">
                  <div>
                    <dt className="text-xs text-slate-500">Tanggal Lahir / Usia</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {displayedBalita.tglLahir} ({displayedBalita.usia})
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Jenis Kelamin</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {displayedBalita.gender === 'L' ? 'Laki-laki' : 'Perempuan'}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Nama Ibu</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {displayedBalita.namaIbu}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">NIK Ibu</dt>
                    <dd className="mt-1 font-mono font-semibold text-slate-800">
                      {displayedBalita.nikIbu}
                    </dd>
                  </div>
                  <div>
                    <dt className="text-xs text-slate-500">Wilayah Domisili</dt>
                    <dd className="mt-1 font-semibold text-slate-800">
                      {displayedBalita.rtRw}, Posyandu Mawar 04
                    </dd>
                  </div>
                </dl>
              </section>

              <section className="rounded-2xl border border-gray-100 bg-white p-6 shadow-sm">
                <div className="mb-4 flex items-center gap-2">
                  <CalendarDays
                    aria-hidden="true"
                    className="h-4 w-4 text-[#00A896]"
                  />
                  <h3 className="text-sm font-bold text-slate-900">
                    Riwayat Pengukuran
                  </h3>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="border-b border-gray-100 text-xs font-semibold uppercase text-slate-400">
                        <th className="py-3 pr-4">Tanggal</th>
                        <th className="py-3 pr-4">BB</th>
                        <th className="py-3 pr-4">TB</th>
                        <th className="py-3 pr-4">LiLA</th>
                        <th className="py-3 pr-4">Lingkar Kepala</th>
                        <th className="py-3">Status Gizi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-50">
                      {riwayat.length ? (
                        riwayat.map((record) => (
                          <tr key={record.id}>
                            <td className="py-3 pr-4">
                              {new Intl.DateTimeFormat('id-ID', {
                                day: '2-digit',
                                month: 'short',
                                year: 'numeric',
                                timeZone: 'UTC',
                              }).format(new Date(`${record.tanggal}T00:00:00Z`))}
                            </td>
                            <td className="py-3 pr-4">{record.bb} kg</td>
                            <td className="py-3 pr-4">{record.tb} cm</td>
                            <td className="py-3 pr-4">{record.lila} cm</td>
                            <td className="py-3 pr-4">{record.lk} cm</td>
                            <td className="py-3">
                              <BadgeStatus status={displayedBalita.status} />
                            </td>
                          </tr>
                        ))
                      ) : (
                        <tr>
                          <td className="py-3 pr-4 text-slate-600">
                            {displayedBalita.tglTimbangTerakhir}
                          </td>
                          <td className="py-3 pr-4">
                            {displayedBalita.bbTerakhir}
                          </td>
                          <td className="py-3 pr-4">
                            {displayedBalita.tbTerakhir}
                          </td>
                          <td className="py-3 pr-4">
                            {displayedBalita.lilaTerakhir}
                          </td>
                          <td className="py-3 pr-4">-</td>
                          <td className="py-3">
                            <BadgeStatus status={displayedBalita.status} />
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </>
          )}
        </div>
      </main>
    </div>
  );
}

export default function DetailBalitaKaderPage() {
  return (
    <Suspense
      fallback={
        <div className="flex min-h-screen items-center justify-center bg-[#F9FAFB] text-sm text-slate-500">
          Memuat data balita...
        </div>
      }
    >
      <DetailBalitaContent />
    </Suspense>
  );
}