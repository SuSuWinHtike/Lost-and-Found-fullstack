<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class PlatformSetting extends Model
{
    protected $fillable = [
        'matching_threshold',
        'maintenance_mode',
        'notify_admins_on_new_reports',
    ];

    protected function casts(): array
    {
        return [
            'maintenance_mode' => 'boolean',
            'notify_admins_on_new_reports' => 'boolean',
        ];
    }

    public static function current(): self
    {
        return static::query()->firstOrCreate(
            ['id' => 1],
            ['matching_threshold' => 50],
        );
    }
}
