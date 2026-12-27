<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyReport;
use App\Models\Payment;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $data = $request->validate(['granularity' => ['sometimes', 'in:daily,monthly,yearly'], 'year' => ['sometimes', 'integer', 'min:2000', 'max:2200'], 'month' => ['sometimes', 'integer', 'between:1,12']]);
        $granularity = $data['granularity'] ?? 'daily';
        $year = $data['year'] ?? now()->year;
        $month = $data['month'] ?? now()->month;
        $payments = Payment::with(['order.items'])->when($granularity === 'daily', fn ($query) => $query->whereYear('paid_at', $year)->whereMonth('paid_at', $month))->when($granularity === 'monthly', fn ($query) => $query->whereYear('paid_at', $year))->when($granularity === 'yearly', fn ($query) => $query->whereYear('paid_at', '<=', $year))->get();
        $groups = $payments->groupBy(fn ($payment) => match ($granularity) { 'daily' => $payment->paid_at->toDateString(), 'monthly' => $payment->paid_at->format('Y-m'), default => $payment->paid_at->format('Y') });
        $rows = $groups->map(function ($group, $period) {
            $revenue = (int) $group->sum('amount');
            $cost = (int) $group->sum(fn ($payment) => $payment->order->items->sum(fn ($item) => $item->cost_price_snapshot * $item->quantity));
            return ['period' => $period, 'report_code' => 'RPT-' . str_replace('-', '', $period), 'revenue' => $revenue, 'cost' => $cost, 'profit' => $revenue - $cost, 'transaction_count' => $group->count()];
        })->values();
        return response()->json(['granularity' => $granularity, 'year' => $year, 'month' => $month, 'data' => $rows]);
    }

    public function show(DailyReport $report): JsonResponse { return response()->json($report->load(['categories', 'workSession', 'generator'])); }
}
