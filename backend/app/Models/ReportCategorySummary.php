<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ReportCategorySummary extends Model
{
    protected $fillable = ['daily_report_id', 'category_id', 'category_name_snapshot', 'quantity', 'revenue', 'cost', 'profit'];
    protected $casts = ['quantity' => 'integer', 'revenue' => 'integer', 'cost' => 'integer', 'profit' => 'integer'];

    public function report(): BelongsTo { return $this->belongsTo(DailyReport::class, 'daily_report_id'); }
    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
}
