<?php

namespace App\Services;

use App\Models\AturanRekomendasi;
use App\Models\Balita;
use App\Models\Penimbangan;
use Illuminate\Support\Collection;

class RekomendasiContentService
{
    /**
     * Bangun profil fitur konten balita untuk Content-Based Filtering.
     */
    public function buildBalitaProfile(
        Balita $balita,
        int $usiaBulan,
        string $statusGizi,
        float $lilaCm,
        ?float $zscoreBbu = null,
        ?float $zscoreTbu = null,
        ?float $zscoreBbtb = null,
        ?int $excludePenimbanganId = null
    ): array {
        $riwayatQuery = Penimbangan::where('id_balita', $balita->id_balita)
            ->orderBy('tanggal_pengukuran', 'desc')
            ->orderBy('id_penimbangan', 'desc');

        if ($excludePenimbanganId !== null) {
            $riwayatQuery->where('id_penimbangan', '!=', $excludePenimbanganId);
        }

        $riwayatTerakhir = $riwayatQuery->take(2)->get();
        $polaBb = 'belum_cukup_riwayat';

        if ($riwayatTerakhir->count() >= 2) {
            $bbTerbaru = (float) $riwayatTerakhir[0]->berat_badan_kg;
            $bbSebelumnya = (float) $riwayatTerakhir[1]->berat_badan_kg;
            if ($bbTerbaru > $bbSebelumnya) {
                $polaBb = 'naik_adekuat';
            } elseif ($bbTerbaru <= $bbSebelumnya) {
                $polaBb = 'tidak_naik_2t';
            }
        } elseif ($riwayatTerakhir->count() === 1) {
            $polaBb = 'satu_riwayat';
        }

        $ageGroupLabel = $this->resolveAgeGroupLabel($usiaBulan);

        return [
            'id_balita' => $balita->id_balita,
            'nama_balita' => $balita->nama_balita,
            'jenis_kelamin' => $balita->jenis_kelamin,
            'usia_bulan' => $usiaBulan,
            'age_group' => $ageGroupLabel,
            'status_gizi' => strtolower($statusGizi),
            'lila_cm' => $lilaCm,
            'pola_bb' => $polaBb,
            'zscore_bbu' => $zscoreBbu,
            'zscore_tbu' => $zscoreTbu,
            'zscore_bbtb' => $zscoreBbtb,
            'is_lila_risk' => $usiaBulan < 6 ? ($lilaCm < 11.0) : ($lilaCm < 12.5),
        ];
    }

    /**
     * Hitung skor kecocokan konten (Content-Based Filtering) dan kembalikan aturan terpilih + POV.
     */
    public function recommend(array $profile): array
    {
        $allRules = AturanRekomendasi::all();

        $scoredRules = $allRules->map(function (AturanRekomendasi $rule) use ($profile) {
            $score = 0.0;
            $reasons = [];

            $statusTarget = strtolower((string) $rule->status_gizi_target);
            $usia = (int) $profile['usia_bulan'];
            $minUsia = $rule->kelompok_usia_min !== null ? (int) $rule->kelompok_usia_min : 0;
            $maxUsia = $rule->kelompok_usia_max !== null ? (int) $rule->kelompok_usia_max : 59;
            $inAgeRange = ($usia >= $minUsia && $usia <= $maxUsia);

            // 1. Kecocokan status gizi hasil klasifikasi ML
            if ($statusTarget === $profile['status_gizi']) {
                $score += 0.50;
                $reasons[] = "Cocok dengan status gizi {$profile['status_gizi']}";
            }

            // 2. Kecocokan kelompok usia Buku KIA 2024
            if ($inAgeRange) {
                $score += $statusTarget === 'panduan_usia' ? 0.55 : 0.20;
                $reasons[] = "Sesuai rentang usia {$minUsia}-{$maxUsia} bulan ({$profile['age_group']})";
            }

            // 3. Kecocokan kondisi riwayat BB / risiko gizi
            $kondisiBb = (string) $rule->kondisi_riwayat_bb;
            if ($kondisiBb === 'semua') {
                $score += 0.05;
            } elseif ($kondisiBb === 'naik_adekuat' && $profile['pola_bb'] === 'naik_adekuat') {
                $score += 0.15;
                $reasons[] = 'Riwayat kenaikan BB adekuat';
            } elseif ($kondisiBb === 'tidak_naik_atau_turun' && ($profile['pola_bb'] === 'tidak_naik_2t' || $profile['is_lila_risk'])) {
                $score += 0.15;
                $reasons[] = 'Terdeteksi risiko BB tidak naik / LiLA rendah';
            } elseif ($kondisiBb === 'naik_berlebih' && $profile['status_gizi'] === 'overweight') {
                $score += 0.15;
                $reasons[] = 'Selaras dengan kondisi gizi lebih / overweight';
            }

            return [
                'rule' => $rule,
                'score' => round(min($score, 1.0), 4),
                'in_age_range' => $inAgeRange,
                'reasons' => $reasons,
            ];
        });

        // Pilih aturan status gizi terbaik + aturan panduan usia yang paling sesuai usia balita
        $bestStatusRule = $scoredRules
            ->filter(fn ($item) => strtolower((string) $item['rule']->status_gizi_target) === $profile['status_gizi'])
            ->sortByDesc('score')
            ->first();

        $bestAgeRule = $scoredRules
            ->filter(fn ($item) => strtolower((string) $item['rule']->status_gizi_target) === 'panduan_usia' && $item['in_age_range'])
            ->sortByDesc('score')
            ->first();

        $selectedItems = collect([$bestStatusRule, $bestAgeRule])->filter()->values();

        return [
            'profile' => $profile,
            'selected_items' => $selectedItems,
            'by_pov' => $this->formatByPov($profile, $bestStatusRule['rule'] ?? null, $bestAgeRule['rule'] ?? null),
            'scored_candidates' => $this->summarizeCandidates($scoredRules),
        ];
    }

    private function formatByPov(array $profile, ?AturanRekomendasi $statusRule, ?AturanRekomendasi $ageRule): array
    {
        $usia = $profile['usia_bulan'];
        $statusLabel = strtoupper($profile['status_gizi']);

        $panduanMakanOrtu = [];
        if ($statusRule?->teks_edukasi_gizi) {
            $panduanMakanOrtu[] = $statusRule->teks_edukasi_gizi;
        }
        if ($ageRule?->teks_edukasi_gizi) {
            $panduanMakanOrtu[] = $ageRule->teks_edukasi_gizi;
        }
        if ($ageRule?->teks_pmt_lokal) {
            $panduanMakanOrtu[] = "Jadwal & Porsi Harian: " . $ageRule->teks_pmt_lokal;
        }

        $tandaBahayaOrtu = $ageRule?->tindak_lanjut_rujukan
            ? "Perhatikan tanda bahaya & anjuran faskes: " . $ageRule->tindak_lanjut_rujukan
            : "Segera bawa anak ke fasilitas kesehatan jika BB tidak naik, lemas, tidak mau makan/minum, demam tinggi, diare, muntah, atau sesak napas.";

        $pemantauanKader = [];
        if ($statusRule?->teks_pmt_lokal) {
            $pemantauanKader[] = $statusRule->teks_pmt_lokal;
        }
        if ($ageRule?->tindak_lanjut_rujukan) {
            $pemantauanKader[] = $ageRule->tindak_lanjut_rujukan;
        }
        if ($profile['pola_bb'] === 'tidak_naik_2t') {
            $pemantauanKader[] = "Peringatan Sistem: Terdeteksi tren BB tidak naik pada 2 pencatatan terakhir (waspada 2T), prioritaskan verifikasi & tindak lanjut.";
        }

        $rujukanKader = $statusRule?->tindak_lanjut_rujukan
            ?? "Lakukan konfirmasi pengukuran ulang dan rujuk ke Puskesmas / TPG sesuai juknis Kemenkes.";

        return [
            'orang_tua' => [
                'judul' => "Panduan Gizi & Perawatan Harian ({$profile['nama_balita']} - {$usia} Bln)",
                'ringkasan_status' => "Status terdeteksi: {$statusLabel} (Kelompok usia {$profile['age_group']}).",
                'pola_makan_dan_asupan' => $panduanMakanOrtu,
                'kapan_ke_faskes' => $tandaBahayaOrtu,
            ],
            'kader_medis' => [
                'judul' => "Skrining Posyandu, Pemantauan & Rujukan ({$statusLabel})",
                'ringkasan_status' => "Usia {$usia} bln ({$profile['age_group']}) | Status: {$statusLabel} | LiLA: {$profile['lila_cm']} cm | Pola BB: {$profile['pola_bb']}.",
                'pemantauan_rutin' => $pemantauanKader,
                'alur_tindak_lanjut_dan_rujukan' => $rujukanKader,
            ],
        ];
    }

    private function summarizeCandidates(Collection $scoredRules): array
    {
        return $scoredRules
            ->sortByDesc('score')
            ->take(5)
            ->map(fn ($item) => [
                'id_aturan' => $item['rule']->id_aturan,
                'status_gizi_target' => $item['rule']->status_gizi_target,
                'rentang_usia' => "{$item['rule']->kelompok_usia_min}-{$item['rule']->kelompok_usia_max} bln",
                'similarity_score' => $item['score'],
                'alasan_kecocokan' => $item['reasons'],
            ])
            ->values()
            ->all();
    }

    private function resolveAgeGroupLabel(int $usiaBulan): string
    {
        return match (true) {
            $usiaBulan <= 5 => '0-5 Bulan',
            $usiaBulan <= 8 => '6-8 Bulan',
            $usiaBulan <= 11 => '9-11 Bulan',
            $usiaBulan <= 23 => '12-23 Bulan',
            default => '24-59 Bulan',
        };
    }
}