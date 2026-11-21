<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ComplaintEvidence extends Model
{
    use HasFactory;

    protected $table = 'complaint_evidence';

    protected $fillable = [
        'complaint_id',
        'uploaded_by',
        'original_name',
        'storage_path',
        'mime_type',
        'size',
    ];

    protected $hidden = ['storage_path'];

    public function complaint(): BelongsTo
    {
        return $this->belongsTo(Complaint::class);
    }
}
