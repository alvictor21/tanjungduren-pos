<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class DailyReport extends Model
{
    protected $fillable = ['report_code', 'work_session_id', 'report_date', 'period_start', 'period_end', 'total_revenue', 'total_cost', 'total_profit', 'transaction_count', 'notes', 'generated_by', 'generated_at'];
    protected $casts = ['report_date' => 'date', 'period_start' => 'datetime', 'period_end' => 'datetime', 'total_revenue' => 'integer', 'total_cost' => 'integer', 'total_profit' => 'integer', 'transaction_count' => 'integer', 'generated_at' => 'datetime'];

    public function workSession(): BelongsTo { return $this->belongsTo(WorkSession::class); }
    public function generator(): BelongsTo { return $this->belongsTo(User::class, 'generated_by'); }
    public function categories(): HasMany { return $this->hasMany(ReportCategorySummary::class); }
}
