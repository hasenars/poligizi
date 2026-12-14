<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Balita;
use App\Models\HasilKlasifikasi;
use App\Models\Kader;
use App\Models\OrangTua;
use App\Models\Penimbangan;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Http;

class AdminController extends Controller
{
    private function getMasterPosyanduUnits(): array
    {
        $defaults = [
            'Posyandu Mawar RW 02',
            'Posyandu Melati RW 01',
            'Posyandu Anggrek RW 03',
            'Posyandu Kenanga RW 04',
        ];

        $path = storage_path('app/master_posyandu.json');
        $custom = [];

        if (is_file($path)) {
            $decoded = json_decode((string) file_get_contents($path), true);
            if (is_array($decoded)) {
                $custom = array_values(array_filter(array_map(
                    fn ($item) => trim((string) $item),
                    $decoded
                )));
            }
        }

        return array_values(array_unique(array_merge($defaults, $custom)));
    }

    public function listPosyandu()
    {
        $units = $this->getMasterPosyanduUnits();

        return response()->json([
            'status' => 'success',
            'data' => $units,
        ]);
    }

    public function storePosyandu(Request $request)
    {
        $validated = $request->validate([
            'nama_posyandu' => 'required|string|max:120',
        ]);

        $nama = trim($validated['nama_posyandu']);
        $path = storage_path('app/master_posyandu.json');

        if (!is_dir(dirname($path))) {
            mkdir(dirname($path), 0755, true);
        }

        $current = [];
        if (is_file($path)) {
            $decoded = json_decode((string) file_get_contents($path), true);
            if (is_array($decoded)) {
                $current = $decoded;
            }
        }

        if (!in_array($nama, $current, true)) {
            $current[] = $nama;
            file_put_contents($path, json_encode(array_values($current), JSON_PRETTY_PRINT));
        }

        return response()->json([
            'status' => 'success',
            'message' => "Unit \"{$nama}\" berhasil ditambahkan.",
            'data' => $this->getMasterPosyanduUnits(),
        ], 201);
    }

    public function dashboard()
    {
        $sebaranStatus = HasilKlasifikasi::select('status_gizi_ml', DB::raw('count(*) as total'))
            ->groupBy('status_gizi_ml')
            ->pluck('total', 'status_gizi_ml');

        $balitaBerisiko = HasilKlasifikasi::with(['penimbangan.balita.orangTua'])
            ->where('is_flagged', true)
            ->latest('id_hasil')
            ->limit(10)
            ->get();

        $balitaList = Balita::with([
            'penimbangan' => fn ($q) => $q->orderBy('tanggal_pengukuran', 'desc')->orderBy('id_penimbangan', 'desc'),
            'penimbangan.hasilKlasifikasi',
        ])->get();

        $rekapGrouped = [];

        foreach ($this->getMasterPosyanduUnits() as $masterUnit) {
            $rekapGrouped[$masterUnit] = [
                'posyandu' => $masterUnit,
                'total_balita' => 0,
                'normal' => 0,
                'stunting' => 0,
                'wasting' => 0,
                'underweight' => 0,
                'overweight' => 0,
            ];
        }

        foreach ($balitaList as $balita) {
            $unit = trim((string) ($balita->posyandu_unit ?: 'Belum Terdaftar'));

            if (!isset($rekapGrouped[$unit])) {
                $rekapGrouped[$unit] = [
                    'posyandu' => $unit,
                    'total_balita' => 0,
                    'normal' => 0,
                    'stunting' => 0,
                    'wasting' => 0,
                    'underweight' => 0,
                    'overweight' => 0,
                ];
            }

            $rekapGrouped[$unit]['total_balita'] += 1;

            $latestPenimbangan = $balita->penimbangan->first();
            $klasifikasi = $latestPenimbangan?->hasilKlasifikasi;
            $rawStatus = strtolower(trim((string) ($klasifikasi?->status_gizi_ml ?? 'normal')));

            if (str_contains($rawStatus, 'stunt')) {
                $rekapGrouped[$unit]['stunting'] += 1;
            } elseif (str_contains($rawStatus, 'wast')) {
                $rekapGrouped[$unit]['wasting'] += 1;
            } elseif (str_contains($rawStatus, 'under')) {
                $rekapGrouped[$unit]['underweight'] += 1;
            } elseif (str_contains($rawStatus, 'over')) {
                $rekapGrouped[$unit]['overweight'] += 1;
            } else {
                $rekapGrouped[$unit]['normal'] += 1;
            }
        }

        return response()->json([
            'status' => 'success',
            'data' => [
                'total_balita' => Balita::count(),
                'total_orang_tua' => OrangTua::count(),
                'total_kader' => Kader::count(),
                'total_penimbangan' => Penimbangan::count(),
                'sebaran_status_gizi' => $sebaranStatus,
                'rekap_posyandu' => array_values($rekapGrouped),
                'balita_berisiko_terbaru' => $balitaBerisiko,
            ],
        ]);
    }

    public function simulasiModel(Request $request)
    {
        $validated = $request->validate([
            'umur_bulan' => 'required|integer|min:0|max:60',
            'jenis_kelamin' => 'required|in:L,P,l,p',
            'bb_kg' => 'required|numeric|min:1|max:50',
            'tb_cm' => 'required|numeric|min:20|max:150',
        ]);

        $response = Http::timeout(10)->post(
            env('ML_SERVICE_URL', 'http://127.0.0.1:8001') . '/simulate',
            $validated
        );

        if (!$response->successful()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal terhubung ke layanan ML Python.',
            ], 502);
        }

        return response()->json($response->json());
    }

    public function metricsModel()
    {
        $response = Http::timeout(5)->get(
            env('ML_SERVICE_URL', 'http://127.0.0.1:8001') . '/metrics'
        );

        if (!$response->successful()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Gagal mengambil metrik model dari ML Service.',
            ], 502);
        }

        return response()->json($response->json());
    }
}