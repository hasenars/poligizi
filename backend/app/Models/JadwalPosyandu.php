<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class JadwalPosyandu extends Model
{
    protected $table = 'jadwal_posyandu';
    protected $primaryKey = 'id_jadwal';
    public $timestamps = false;

    protected $fillable = [
        'kode_jadwal',
        'posyandu_unit',
        'judul',
        'tanggal_kegiatan',
        'hari',
        'waktu',
        'lokasi',
        'alamat',
        'petugas_kader',
        'target_balita',
        'status',
        'catatan',
        'layanan',
        'persiapan',
        'created_by_user',
        'created_at',
        'updated_at',
    ];

    protected $casts = [
        'tanggal_kegiatan' => 'date:Y-m-d',
        'layanan' => 'array',
        'petugas_kader' => 'integer',
        'target_balita' => 'integer',
    ];
}