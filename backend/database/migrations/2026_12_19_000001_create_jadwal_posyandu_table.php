<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('jadwal_posyandu', function (Blueprint $table) {
            $table->increments('id_jadwal');
            $table->string('kode_jadwal', 20)->unique();
            $table->string('posyandu_unit', 100);
            $table->string('judul', 150);
            $table->date('tanggal_kegiatan');
            $table->string('hari', 20);
            $table->string('waktu', 50);
            $table->string('lokasi', 150);
            $table->string('alamat', 255)->default('Kelurahan Padangsari, Kecamatan Banyumanik, Semarang');
            $table->unsignedInteger('petugas_kader')->default(16);
            $table->unsignedInteger('target_balita')->default(100);
            $table->string('status', 20)->default('Terjadwal'); // Terjadwal / Persiapan / Selesai
            $table->text('catatan')->nullable();
            $table->json('layanan')->nullable();
            $table->text('persiapan')->nullable();
            $table->unsignedInteger('created_by_user')->nullable();
            $table->timestamp('created_at')->useCurrent();
            $table->timestamp('updated_at')->nullable();

            $table->foreign('created_by_user')
                ->references('id_user')
                ->on('users')
                ->onDelete('set null');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('jadwal_posyandu');
    }
};