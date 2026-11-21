<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Support\Facades\DB;

return new class extends Migration
{
    private array $colorHexCodes = [
        'Golden / Cream' => '#E5A93C',
        'Black & Tan' => '#30251F',
        'White & Grey' => '#9CA3AF',
        'Orange & White' => '#F97316',
        'Cream' => '#FFFDD0',
        'White' => '#FFFFFF',
        'Black' => '#1C1917',
        'Brown' => '#78350F',
        'Grey' => '#94A3B8',
        'Tricolor' => '#B45309',
        'Ginger / Red' => '#DC5A23',
        'blue' => '#3B82F6',
    ];

    public function up(): void
    {
        foreach ($this->colorHexCodes as $name => $hexCode) {
            DB::table('colors')
                ->where('name', $name)
                ->where(function ($query) {
                    $query->whereNull('hex_code')->orWhere('hex_code', '');
                })
                ->update(['hex_code' => $hexCode]);
        }
    }

    public function down(): void
    {
        foreach ($this->colorHexCodes as $name => $hexCode) {
            DB::table('colors')
                ->where('name', $name)
                ->where('hex_code', $hexCode)
                ->update(['hex_code' => null]);
        }
    }
};
