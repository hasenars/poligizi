<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Balita;
use App\Models\Notifikasi;
use App\Models\OrangTua;
use Illuminate\Http\Request;

class OrangTuaController extends Controller
{
    public function dashboard(Request $request)
    {
        $user = $request->user();
        $userId = $user->id_user ?? $user->id;

        // Cari profil orang tua berdasarkan user yang sedang login
        $orangTua = OrangTua::where('id_user', $userId)->first();

        if (!$orangTua) {
            return response()->json([
                'status' => 'error',
                'message' => 'Profil orang tua tidak ditemukan untuk akun ini.',
            ], 404);
        }

        // Ambil balita milik orang tua tersebut beserta riwayat penimbangan & rekomendasi
        $daftarBalita = Balita::with([
            'penimbangan' => function ($query) {
                $query->orderBy('tanggal_pengukuran', 'asc');
            },
            'penimbangan.kader',
            'penimbangan.hasilKlasifikasi.rekomendasiBalita.aturanRekomendasi',
        ])
            ->where('id_orangtua', $orangTua->id_orangtua)
            ->get();

        // Ambil notifikasi terbaru milik orang tua tersebut
        $notifikasi = Notifikasi::where('id_orangtua', $orangTua->id_orangtua)
            ->orderBy('created_at', 'desc')
            ->limit(20)
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => [
                'profil_orang_tua' => $orangTua,
                'daftar_balita' => $daftarBalita,
                'notifikasi' => $notifikasi,
                'unread_notifikasi_count' => $notifikasi->where('is_read', false)->count(),
            ],
        ]);
    }

    public function bacaNotifikasi(Request $request, $id_notifikasi)
    {
        $user = $request->user();
        $userId = $user->id_user ?? $user->id;
        $orangTua = OrangTua::where('id_user', $userId)->firstOrFail();

        $notif = Notifikasi::where('id_notifikasi', $id_notifikasi)
            ->where('id_orangtua', $orangTua->id_orangtua)
            ->firstOrFail();

        $notif->update(['is_read' => true]);

        return response()->json([
            'status' => 'success',
            'message' => 'Notifikasi ditandai sudah dibaca.',
            'data' => $notif,
        ]);
    }
}