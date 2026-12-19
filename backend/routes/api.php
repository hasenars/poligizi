<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\BalitaController;
use App\Http\Controllers\Api\JadwalPosyanduController;
use App\Http\Controllers\Api\NotifikasiController;
use App\Http\Controllers\Api\OrangTuaController;
use App\Http\Controllers\Api\PenimbanganController;

// Endpoint Publik (Tanpa Token)
Route::post('/register', [AuthController::class, 'register']);
Route::post('/login', [AuthController::class, 'login']);

// Endpoint Terproteksi (Wajib Header Authorization: Bearer <token>)
Route::middleware('auth:sanctum')->group(function () {
    Route::get('/me', [AuthController::class, 'me']);
    Route::post('/logout', [AuthController::class, 'logout']);
    Route::post('/change-password', [AuthController::class, 'changePassword']);

    // Manajemen Data Balita & Orang Tua
    Route::get('/orang-tua', [BalitaController::class, 'listOrangTua']);
    Route::apiResource('/balita', BalitaController::class);

    // Jadwal Posyandu (Database)
    Route::get('/jadwal-posyandu', [JadwalPosyanduController::class, 'index']);
    Route::post('/jadwal-posyandu', [JadwalPosyanduController::class, 'store']);
    Route::patch('/jadwal-posyandu/{id}', [JadwalPosyanduController::class, 'update']);
    Route::delete('/jadwal-posyandu/{id}', [JadwalPosyanduController::class, 'destroy']);

    // Input & Riwayat Penimbangan + Klasifikasi + Rekomendasi
    Route::get('/penimbangan', [PenimbanganController::class, 'index']);
    Route::post('/penimbangan', [PenimbanganController::class, 'store']);

    // Dashboard Admin, Master Posyandu & Simulasi Perbandingan 4 Model ML
    Route::get('/admin/dashboard', [AdminController::class, 'dashboard']);
    Route::get('/admin/posyandu', [AdminController::class, 'listPosyandu']);
    Route::post('/admin/posyandu', [AdminController::class, 'storePosyandu']);
    Route::post('/simulasi-model', [AdminController::class, 'simulasiModel']);
    Route::get('/simulasi-model/metrics', [AdminController::class, 'metricsModel']);

    // Notifikasi Kader & Admin
    Route::get('/notifikasi', [NotifikasiController::class, 'index']);

    // Portal Khusus Role Orang Tua (Terisolasi Per Akun)
    Route::get('/orang-tua/dashboard', [OrangTuaController::class, 'dashboard']);
    Route::patch('/orang-tua/notifikasi/{id_notifikasi}/read', [OrangTuaController::class, 'bacaNotifikasi']);
});