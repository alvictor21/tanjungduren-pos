<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\DailyReport;
use App\Models\Payment;
use App\Models\ReportCategorySummary;
use App\Models\WorkSession;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class WorkSessionController extends Controller
{
    public function index(): JsonResponse { return response()->json(WorkSession::with(['starter', 'ender', 'dailyReport'])->latest('opened_at')->paginate(100)); }
    public function show(WorkSession $workSession): JsonResponse { return response()->json($workSession->load(['starter', 'ender', 'dailyReport.categories'])); }

    public function start(Request $request): JsonResponse
    {
        if (WorkSession::where('status', 'open')->exists()) return response()->json(['message' => 'Jam kerja masih berjalan.', 'session' => WorkSession::where('status', 'open')->first()], 409);
        $session = WorkSession::create(['started_by' => $request->user()->id, 'status' => 'open', 'opened_at' => now()]);
        return response()->json($session, 201);
    }

    public function stop(Request $request, WorkSession $workSession): JsonResponse
    {
        $data = $request->validate(['closing_note' => ['nullable', 'string', 'max:2000']]);
        $report = DB::transaction(function () use ($request, $workSession, $data) {
            $session = WorkSession::whereKey($workSession->id)->lockForUpdate()->firstOrFail();
            abort_unless($session->status === 'open', 409, 'Jam kerja sudah ditutup.');
            $closedAt = now();
            $payments = Payment::with(['order.items'])->whereBetween('paid_at', [$session->opened_at, $closedAt])->get();
            $categoryTotals = [];
            $revenue = 0; $cost = 0;
            foreach ($payments as $payment) {
                $order = $payment->order;
                $revenue += $payment->amount;
                $rawSubtotal = (float) $order->items->sum(function ($item) {
                    $unit = $item->discount_type === 'idr' ? max(0, $item->unit_price - $item->discount_value) : max(0, $item->unit_price * (1 - $item->discount_value / 100));
                    return $unit * $item->quantity;
                });
                foreach ($order->items as $item) {
                    $category = $item->category_name_snapshot ?: 'Lainnya';
                    $unit = $item->discount_type === 'idr' ? max(0, $item->unit_price - $item->discount_value) : max(0, $item->unit_price * (1 - $item->discount_value / 100));
                    $line = $unit * $item->quantity * (1 - $order->discount_percent / 100);
                    $allocated = $rawSubtotal > 0 ? (int) round($line / $rawSubtotal * $payment->amount) : 0;
                    $categoryTotals[$category] ??= ['category_id' => $item->category_id, 'quantity' => 0, 'revenue' => 0, 'cost' => 0];
                    $categoryTotals[$category]['quantity'] += $item->quantity;
                    $categoryTotals[$category]['revenue'] += $allocated;
                    $categoryTotals[$category]['cost'] += $item->cost_price_snapshot * $item->quantity;
                    $cost += $item->cost_price_snapshot * $item->quantity;
                }
            }
            $session->update(['status' => 'closed', 'ended_by' => $request->user()->id, 'closed_at' => $closedAt, 'closing_note' => $data['closing_note'] ?? null]);
            $report = DailyReport::create([
                'report_code' => 'RPT-' . $closedAt->format('Ymd') . '-' . Str::upper(Str::random(4)),
                'work_session_id' => $session->id, 'report_date' => $closedAt->toDateString(),
                'period_start' => $session->opened_at, 'period_end' => $closedAt,
                'total_revenue' => $revenue, 'total_cost' => $cost, 'total_profit' => $revenue - $cost,
                'transaction_count' => $payments->count(), 'notes' => $data['closing_note'] ?? null,
                'generated_by' => $request->user()->id, 'generated_at' => $closedAt,
            ]);
            foreach ($categoryTotals as $name => $summary) {
                ReportCategorySummary::create([
                    'daily_report_id' => $report->id, 'category_id' => $summary['category_id'],
                    'category_name_snapshot' => $name, 'quantity' => $summary['quantity'],
                    'revenue' => $summary['revenue'], 'cost' => $summary['cost'],
                    'profit' => $summary['revenue'] - $summary['cost'],
                ]);
            }
            return $report;
        });
        return response()->json($report->load('categories'), 201);
    }
}
