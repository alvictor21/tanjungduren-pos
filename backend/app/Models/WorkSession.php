<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;

class WorkSession extends Model
{
    protected $fillable = ['started_by', 'ended_by', 'status', 'opened_at', 'closed_at', 'closing_note'];
    protected $casts = ['opened_at' => 'datetime', 'closed_at' => 'datetime'];

    public function starter(): BelongsTo { return $this->belongsTo(User::class, 'started_by'); }
    public function ender(): BelongsTo { return $this->belongsTo(User::class, 'ended_by'); }
    public function dailyReport(): HasOne { return $this->hasOne(DailyReport::class); }
}
