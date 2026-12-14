<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\OrangTua;
use App\Models\User;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

class AuthController extends Controller
{
    public function register(Request $request)
    {
        $validated = $request->validate([
            'nama_ibu' => 'nullable|string|max:100',
            'nama' => 'nullable|string|max:100',
            'email' => 'required|email|max:100|unique:users,email',
            'nik_ibu' => 'required|string|max:16|unique:orang_tua,nik_ibu',
            'no_kk' => 'nullable|string|max:16',
            'no_hp_wa' => 'required|string|max:20',
            'alamat_rumah' => 'nullable|string',
            'password' => 'required|string|min:8|confirmed',
        ]);

        $namaIbu = trim($validated['nama_ibu'] ?? $validated['nama'] ?? '');
        if ($namaIbu === '') {
            return response()->json([
                'status' => 'error',
                'message' => 'Nama lengkap orang tua wajib diisi.',
            ], 422);
        }

        $noKk = trim($validated['no_kk'] ?? '');
        if ($noKk === '') {
            $noKk = '0000000000000000';
        }

        $alamatRumah = trim($validated['alamat_rumah'] ?? '');
        if ($alamatRumah === '') {
            $alamatRumah = 'Belum dilengkapi';
        }

        $result = DB::transaction(function () use ($validated, $namaIbu, $noKk, $alamatRumah) {
            $user = User::create([
                'email' => trim($validated['email']),
                'password' => Hash::make($validated['password']),
                'role' => 'orang_tua',
                'status_aktif' => true,
                'created_at' => now(),
            ]);

            $orangTua = OrangTua::create([
                'id_user' => $user->id_user,
                'no_kk' => $noKk,
                'nama_ibu' => $namaIbu,
                'nik_ibu' => trim($validated['nik_ibu']),
                'no_hp_wa' => trim($validated['no_hp_wa']),
                'alamat_rumah' => $alamatRumah,
                'created_at' => now(),
            ]);

            $token = $user->createToken('poligizi-token')->plainTextToken;

            return [
                'user' => $user,
                'orang_tua' => $orangTua,
                'token' => $token,
            ];
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Registrasi akun orang tua berhasil.',
            'token' => $result['token'],
            'user' => [
                'id_user' => $result['user']->id_user,
                'email' => $result['user']->email,
                'role' => $result['user']->role,
                'profil' => $result['orang_tua'],
            ],
        ], 201);
    }

    public function login(Request $request)
    {
        $request->validate([
            'email' => 'required|email',
            'password' => 'required',
        ]);

        $user = User::where('email', $request->email)->first();

        if (!$user || !Hash::check($request->password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Email atau password salah.',
            ], 401);
        }

        if (!$user->status_aktif) {
            return response()->json([
                'status' => 'error',
                'message' => 'Akun Anda nonaktif. Hubungi admin Puskesmas.',
            ], 403);
        }

        $profil = match ($user->role) {
            'admin' => $user->admin,
            'kader' => $user->kader,
            'orang_tua' => $user->orangTua,
            default => null,
        };

        $token = $user->createToken('poligizi-token')->plainTextToken;

        return response()->json([
            'status' => 'success',
            'message' => 'Login berhasil.',
            'token' => $token,
            'user' => [
                'id_user' => $user->id_user,
                'email' => $user->email,
                'role' => $user->role,
                'profil' => $profil,
            ],
        ]);
    }

    public function me(Request $request)
    {
        $user = $request->user();
        $profil = match ($user->role) {
            'admin' => $user->admin,
            'kader' => $user->kader,
            'orang_tua' => $user->orangTua,
            default => null,
        };

        return response()->json([
            'status' => 'success',
            'user' => [
                'id_user' => $user->id_user,
                'email' => $user->email,
                'role' => $user->role,
                'profil' => $profil,
            ],
        ]);
    }

    public function logout(Request $request)
    {
        $request->user()->currentAccessToken()->delete();

        return response()->json([
            'status' => 'success',
            'message' => 'Logout berhasil.',
        ]);
    }

    public function changePassword(Request $request)
    {
        $request->validate([
            'current_password' => 'required',
            'new_password' => 'required|string|min:8|confirmed',
        ]);

        $user = $request->user();

        if (!Hash::check($request->current_password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Password lama tidak sesuai.',
            ], 422);
        }

        $user->update([
            'password' => Hash::make($request->new_password),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Password berhasil diperbarui.',
        ]);
    }
}