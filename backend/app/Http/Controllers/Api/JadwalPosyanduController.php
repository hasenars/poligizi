<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Balita;
use App\Models\JadwalPosyandu;
use App\Models\Kader;
use App\Models\OrangTua;
use Carbon\Carbon;
use Illuminate\Http\Request;

class JadwalPosyanduController extends Controller
{
    private function namaHariIndo(string $tanggal): string
    {
        $map = [
            'Sunday' => 'Minggu',
            'Monday' => 'Senin',
            'Tuesday' => 'Selasa',
            'Wednesday' => 'Rabu',
            'Thursday' => 'Kamis',
            'Friday' => 'Jumat',
            'Saturday' => 'Sabtu',
        ];
        $eng = Carbon::parse($tanggal)->locale('en')->dayName;
        return $map[$eng] ?? 'Jumat';
    }

    public function index(Request $request)
    {
        $user = $request->user();
        $userId = $user->id_user ?? $user->id;

        $query = JadwalPosyandu::query();

        $posyanduFilter = $request->query('posyandu_unit');
        if ($posyanduFilter) {
            $query->where('posyandu_unit', $posyanduFilter);
        } elseif ($user->role === 'orang_tua') {
            $ortu = OrangTua::where('id_user', $userId)->first();
            if ($ortu) {
                $units = Balita::where('id_orangtua', $ortu->id_orangtua)
                    ->pluck('posyandu_unit')
                    ->filter()
                    ->unique()
                    ->values();
                if ($units->isNotEmpty()) {
                    $query->whereIn('posyandu_unit', $units);
                }
            }
        } elseif ($user->role === 'kader') {
            $kader = Kader::where('id_user', $userId)->first();
            if ($kader && $kader->posyandu_unit) {
                $query->where('posyandu_unit', $kader->posyandu_unit);
            }
        }

        $jadwals = $query
            ->orderBy('tanggal_kegiatan', 'asc')
            ->orderBy('id_jadwal', 'desc')
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $jadwals,
        ]);
    }

    public function store(Request $request)
    {
        $user = $request->user();
        $userId = $user->id_user ?? $user->id;

        if (!in_array($user->role, ['admin', 'kader'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya admin atau kader yang boleh membuat jadwal.',
            ], 403);
        }

        $validated = $request->validate([
            'posyandu_unit' => 'required|string|max:100',
            'judul' => 'required|string|max:150',
            'tanggal_kegiatan' => 'required|date',
            'waktu' => 'required|string|max:50',
            'lokasi' => 'required|string|max:150',
            'alamat' => 'nullable|string|max:255',
            'petugas_kader' => 'nullable|integer|min:1|max:200',
            'target_balita' => 'nullable|integer|min:1|max:5000',
            'status' => 'nullable|in:Terjadwal,Persiapan,Selesai',
            'catatan' => 'nullable|string',
            'layanan' => 'nullable|array',
            'layanan.*' => 'string|max:150',
            'persiapan' => 'nullable|string',
        ]);

        $nextNum = (JadwalPosyandu::max('id_jadwal') ?? 0) + 1;
        $kode = 'JDW-' . str_pad((string) $nextNum, 3, '0', STR_PAD_LEFT);

        $jadwal = JadwalPosyandu::create([
            'kode_jadwal' => $kode,
            'posyandu_unit' => trim($validated['posyandu_unit']),
            'judul' => trim($validated['judul']),
            'tanggal_kegiatan' => $validated['tanggal_kegiatan'],
            'hari' => $this->namaHariIndo($validated['tanggal_kegiatan']),
            'waktu' => trim($validated['waktu']),
            'lokasi' => trim($validated['lokasi']),
            'alamat' => $validated['alamat'] ?? 'Kelurahan Padangsari, Kecamatan Banyumanik, Semarang',
            'petugas_kader' => $validated['petugas_kader'] ?? 16,
            'target_balita' => $validated['target_balita'] ?? 100,
            'status' => $validated['status'] ?? 'Terjadwal',
            'catatan' => $validated['catatan'] ?? 'Jadwal kegiatan Posyandu baru telah ditambahkan.',
            'layanan' => $validated['layanan'] ?? [
                'Penimbangan berat badan',
                'Pengukuran tinggi/panjang badan',
                'Pengukuran lingkar kepala & LiLA',
                'Konseling gizi & MPASI/makanan keluarga',
            ],
            'persiapan' => $validated['persiapan'] ?? 'Bawa Buku KIA dan pastikan anak dalam kondisi nyaman.',
            'created_by_user' => $userId,
            'created_at' => now(),
            'updated_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Jadwal Posyandu berhasil disimpan.',
            'data' => $jadwal,
        ], 201);
    }

    public function update(Request $request, $id)
    {
        $user = $request->user();
        if (!in_array($user->role, ['admin', 'kader'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya admin atau kader yang boleh mengubah jadwal.',
            ], 403);
        }

        $jadwal = JadwalPosyandu::findOrFail($id);

        $validated = $request->validate([
            'posyandu_unit' => 'sometimes|string|max:100',
            'judul' => 'sometimes|string|max:150',
            'tanggal_kegiatan' => 'sometimes|date',
            'waktu' => 'sometimes|string|max:50',
            'lokasi' => 'sometimes|string|max:150',
            'alamat' => 'nullable|string|max:255',
            'petugas_kader' => 'nullable|integer|min:1|max:200',
            'target_balita' => 'nullable|integer|min:1|max:5000',
            'status' => 'nullable|in:Terjadwal,Persiapan,Selesai',
            'catatan' => 'nullable|string',
            'layanan' => 'nullable|array',
            'persiapan' => 'nullable|string',
        ]);

        if (isset($validated['tanggal_kegiatan'])) {
            $validated['hari'] = $this->namaHariIndo($validated['tanggal_kegiatan']);
        }
        $validated['updated_at'] = now();

        $jadwal->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Jadwal Posyandu berhasil diperbarui.',
            'data' => $jadwal,
        ]);
    }

    public function destroy(Request $request, $id)
    {
        $user = $request->user();
        if (!in_array($user->role, ['admin', 'kader'], true)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Hanya admin atau kader yang boleh menghapus jadwal.',
            ], 403);
        }

        $jadwal = JadwalPosyandu::findOrFail($id);
        $jadwal->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Jadwal Posyandu berhasil dihapus.',
        ]);
    }
}