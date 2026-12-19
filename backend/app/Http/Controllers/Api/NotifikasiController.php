<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Log;
use Illuminate\Support\Facades\Schema;

class NotifikasiController extends Controller
{
    private function resolveOrangTua($user)
    {
        if (!$user || !Schema::hasTable('orang_tua')) {
            return null;
        }

        $columns = Schema::getColumnListing('orang_tua');
        $userId = $user->id_user ?? $user->id ?? null;

        if ($userId !== null) {
            foreach (['id_user', 'user_id'] as $col) {
                if (in_array($col, $columns, true)) {
                    $row = DB::table('orang_tua')->where($col, $userId)->first();
                    if ($row) {
                        return $row;
                    }
                }
            }
        }

        if (!empty($user->email) && in_array('email', $columns, true)) {
            $row = DB::table('orang_tua')->where('email', $user->email)->first();
            if ($row) {
                return $row;
            }
        }

        if ($userId !== null && Schema::hasTable('users')) {
            $dbUser = DB::table('users')
                ->where(Schema::hasColumn('users', 'id_user') ? 'id_user' : 'id', $userId)
                ->first();

            if ($dbUser && !empty($dbUser->email) && in_array('email', $columns, true)) {
                return DB::table('orang_tua')->where('email', $dbUser->email)->first();
            }
        }

        return null;
    }

    public function index(Request $request)
    {
        try {
            $role = strtolower((string) $request->query('role', 'kader'));
            $unitFilter = trim((string) $request->query('unit', ''));
            $user = $request->user();

            $items = [];

            if ($role === 'orangtua' || $role === 'orang_tua') {
                $balitaIds = [];
                $ortuId = null;
                $units = [];

                $ortu = $this->resolveOrangTua($user);
                if ($ortu) {
                    $ortuId = $ortu->id_orangtua ?? ($ortu->id ?? null);

                    if (Schema::hasTable('balita') && $ortuId !== null) {
                        $balitaCols = Schema::getColumnListing('balita');
                        $ownerCol = in_array('id_orangtua', $balitaCols, true)
                            ? 'id_orangtua'
                            : (in_array('orang_tua_id', $balitaCols, true) ? 'orang_tua_id' : null);

                        if ($ownerCol) {
                            $balitas = DB::table('balita')->where($ownerCol, $ortuId)->get();
                            foreach ($balitas as $b) {
                                $bid = $b->id_balita ?? ($b->id ?? null);
                                if ($bid !== null) {
                                    $balitaIds[] = $bid;
                                }
                                if (!empty($b->posyandu_unit)) {
                                    $units[] = strtolower(trim((string) $b->posyandu_unit));
                                }
                            }
                        }
                    }
                }

                if ($unitFilter !== '' && strtolower($unitFilter) !== 'semua') {
                    $units[] = strtolower($unitFilter);
                }

                if (Schema::hasTable('notifikasi') && (!empty($balitaIds) || $ortuId !== null)) {
                    try {
                        $notifCols = Schema::getColumnListing('notifikasi');
                        $hasBalitaCol = in_array('id_balita', $notifCols, true);
                        $hasOrtuCol = in_array('id_orangtua', $notifCols, true);

                        if ($hasBalitaCol || $hasOrtuCol) {
                            $notifQuery = DB::table('notifikasi')->where(function ($q) use ($balitaIds, $ortuId, $hasBalitaCol, $hasOrtuCol) {
                                $added = false;
                                if ($hasBalitaCol && !empty($balitaIds)) {
                                    $q->whereIn('id_balita', $balitaIds);
                                    $added = true;
                                }
                                if ($hasOrtuCol && $ortuId !== null) {
                                    $q->{$added ? 'orWhere' : 'where'}('id_orangtua', $ortuId);
                                }
                            });

                            if (in_array('created_at', $notifCols, true)) {
                                $notifQuery->orderByDesc('created_at');
                            } elseif (in_array('id_notifikasi', $notifCols, true)) {
                                $notifQuery->orderByDesc('id_notifikasi');
                            }

                            foreach ($notifQuery->limit(8)->get() as $n) {
                                $judul = (string) ($n->judul_notif ?? $n->judul ?? 'Pemberitahuan Anak');
                                $pesan = (string) ($n->pesan_notif ?? $n->pesan ?? '');
                                $items[] = [
                                    'id_notifikasi' => 'notif-' . ($n->id_notifikasi ?? uniqid()),
                                    'judul' => $judul,
                                    'pesan' => $pesan,
                                    'waktu' => isset($n->created_at) ? substr((string) $n->created_at, 0, 10) : 'Terbaru',
                                    'jenis' => (string) ($n->jenis ?? 'gizi'),
                                    'href' => '/orangtua/dashboard',
                                    'is_read' => (bool) ($n->is_read ?? false),
                                ];
                            }
                        }
                    } catch (\Throwable $e) {
                        Log::warning('NotifikasiController tabel notifikasi warning: ' . $e->getMessage());
                    }
                }

                if (Schema::hasTable('penimbangan') && Schema::hasTable('balita') && !empty($balitaIds)) {
                    try {
                        $hasKlas = Schema::hasTable('hasil_klasifikasi');
                        $tglCol = Schema::hasColumn('penimbangan', 'tanggal_pengukuran')
                            ? 'p.tanggal_pengukuran'
                            : 'p.id_penimbangan';

                        $q = DB::table('penimbangan as p')
                            ->join('balita as b', 'b.id_balita', '=', 'p.id_balita')
                            ->whereIn('p.id_balita', $balitaIds)
                            ->orderByDesc($tglCol)
                            ->limit(5);

                        if ($hasKlas && Schema::hasColumn('hasil_klasifikasi', 'status_gizi_ml')) {
                            $q->leftJoin('hasil_klasifikasi as hk', 'hk.id_penimbangan', '=', 'p.id_penimbangan')
                                ->select(
                                    'p.id_penimbangan',
                                    DB::raw("{$tglCol} as tgl_ukur"),
                                    'b.nama_balita',
                                    'hk.status_gizi_ml'
                                );
                        } else {
                            $q->select(
                                'p.id_penimbangan',
                                DB::raw("{$tglCol} as tgl_ukur"),
                                'b.nama_balita',
                                DB::raw("'normal' as status_gizi_ml")
                            );
                        }

                        foreach ($q->get() as $t) {
                            $status = strtolower((string) ($t->status_gizi_ml ?? 'normal'));
                            $isRisk = $status !== '' && $status !== 'normal';
                            $items[] = [
                                'id_notifikasi' => 'timbang-' . $t->id_penimbangan,
                                'judul' => $isRisk
                                    ? "Perlu Perhatian: {$t->nama_balita} (" . strtoupper($status) . ')'
                                    : "Hasil Timbang Terbaru: {$t->nama_balita}",
                                'pesan' => $isRisk
                                    ? 'Ada indikasi status gizi perlu tindak lanjut. Cek anjuran & jadwal kontrol.'
                                    : 'Pengukuran rutin tercatat dengan status normal.',
                                'waktu' => substr((string) ($t->tgl_ukur ?? ''), 0, 10),
                                'jenis' => $isRisk ? 'risiko' : 'gizi',
                                'href' => '/orangtua/dashboard',
                                'is_read' => false,
                            ];
                        }
                    } catch (\Throwable $e) {
                        Log::warning('NotifikasiController penimbangan warning: ' . $e->getMessage());
                    }
                }

                if (Schema::hasTable('jadwal_posyandu')) {
                    try {
                        $jq = DB::table('jadwal_posyandu');
                        if (Schema::hasColumn('jadwal_posyandu', 'tanggal_kegiatan')) {
                            $jq->orderByDesc('tanggal_kegiatan');
                        }
                        if (!empty($units) && Schema::hasColumn('jadwal_posyandu', 'posyandu_unit')) {
                            $jq->whereIn(DB::raw('LOWER(TRIM(posyandu_unit))'), array_unique($units));
                        }

                        foreach ($jq->limit(5)->get() as $row) {
                            $items[] = [
                                'id_notifikasi' => 'jadwal-' . ($row->id_jadwal ?? uniqid()),
                                'judul' => 'Jadwal Posyandu: ' . ($row->judul ?? 'Kegiatan'),
                                'pesan' => ($row->tanggal_kegiatan ?? '') . ' (' . ($row->waktu ?? '') . ') di ' . ($row->lokasi ?? $row->posyandu_unit ?? 'Posyandu') . '.',
                                'waktu' => (string) ($row->status ?? 'Terjadwal'),
                                'jenis' => 'jadwal',
                                'href' => '/orangtua/jadwal',
                                'is_read' => false,
                            ];
                        }
                    } catch (\Throwable $e) {
                        Log::warning('NotifikasiController jadwal warning: ' . $e->getMessage());
                    }
                }

                return response()->json([
                    'status' => 'success',
                    'data' => array_slice($items, 0, 12),
                ]);
            }

            if ($role === 'admin' && Schema::hasTable('hasil_klasifikasi') && Schema::hasTable('penimbangan') && Schema::hasTable('balita')) {
                $hkPk = Schema::hasColumn('hasil_klasifikasi', 'id_hasil')
                    ? 'hk.id_hasil'
                    : (Schema::hasColumn('hasil_klasifikasi', 'id_klasifikasi') ? 'hk.id_klasifikasi' : 'p.id_penimbangan');

                $riskRows = DB::table('hasil_klasifikasi as hk')
                    ->join('penimbangan as p', 'p.id_penimbangan', '=', 'hk.id_penimbangan')
                    ->join('balita as b', 'b.id_balita', '=', 'p.id_balita')
                    ->whereRaw("LOWER(COALESCE(hk.status_gizi_ml, '')) NOT IN ('normal', '')")
                    ->orderByDesc('p.tanggal_pengukuran')
                    ->limit(6)
                    ->select(
                        DB::raw("{$hkPk} as id_ref"),
                        'hk.status_gizi_ml',
                        'p.tanggal_pengukuran',
                        'b.nama_balita',
                        'b.posyandu_unit'
                    )
                    ->get();

                foreach ($riskRows as $r) {
                    $status = strtoupper((string) $r->status_gizi_ml);
                    $nama = (string) ($r->nama_balita ?? 'Balita');
                    $unit = (string) ($r->posyandu_unit ?? 'Posyandu');
                    $tgl = substr((string) ($r->tanggal_pengukuran ?? ''), 0, 10);

                    $items[] = [
                        'id_notifikasi' => 'risiko-' . ($r->id_ref ?? uniqid()),
                        'judul' => "Kasus {$status}: {$nama}",
                        'pesan' => "Terdeteksi di {$unit} pada {$tgl}. Perlu koordinasi tindak lanjut.",
                        'waktu' => 'Risiko Gizi',
                        'jenis' => 'risiko',
                        'href' => '/admin/data-balita',
                        'is_read' => false,
                    ];
                }
            }

            if (Schema::hasTable('jadwal_posyandu')) {
                $query = DB::table('jadwal_posyandu')
                    ->orderByDesc('tanggal_kegiatan')
                    ->limit(8);

                if ($unitFilter !== '' && strtolower($unitFilter) !== 'semua') {
                    $query->whereRaw('LOWER(TRIM(posyandu_unit)) = ?', [strtolower($unitFilter)]);
                }

                foreach ($query->get() as $row) {
                    $unit = (string) ($row->posyandu_unit ?? 'Posyandu');
                    $judul = (string) ($row->judul ?? 'Kegiatan Posyandu');
                    $tgl = (string) ($row->tanggal_kegiatan ?? '');
                    $waktu = (string) ($row->waktu ?? '');
                    $lokasi = (string) ($row->lokasi ?? $unit);

                    $items[] = [
                        'id_notifikasi' => 'jadwal-' . ($row->id_jadwal ?? uniqid()),
                        'judul' => $role === 'admin' ? "Agenda {$unit}" : "Jadwal: {$judul}",
                        'pesan' => "{$tgl} ({$waktu}) di {$lokasi}.",
                        'waktu' => (string) ($row->status ?? 'Terjadwal'),
                        'jenis' => 'jadwal',
                        'href' => $role === 'kader' ? '/kader/jadwal' : null,
                        'is_read' => false,
                    ];
                }
            }

            return response()->json([
                'status' => 'success',
                'data' => array_slice($items, 0, 12),
            ]);
        } catch (\Throwable $e) {
            Log::error('NotifikasiController@index error: ' . $e->getMessage());
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal memuat notifikasi dari server.',
                'detail' => config('app.debug') ? $e->getMessage() : null,
                'data' => [],
            ], 500);
        }
    }
}