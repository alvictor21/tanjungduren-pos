<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Payment;
use App\Models\StockMovement;
use App\Models\Product;
use Illuminate\Validation\ValidationException;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class TransactionController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $payments = Payment::with(['order.items', 'receiver'])->when($request->filled('from'), fn ($query) => $query->whereDate('paid_at', '>=', $request->date('from')))->when($request->filled('to'), fn ($query) => $query->whereDate('paid_at', '<=', $request->date('to')))->latest('paid_at')->paginate(100);
        return response()->json($payments);
    }

    public function show(Payment $transaction): JsonResponse { return response()->json($transaction->load(['order.items', 'receiver'])); }

    public function pay(Request $request, Order $order): JsonResponse
    {
        $data = $request->validate(['method' => ['sometimes', 'string', 'max:30'], 'reference' => ['nullable', 'string', 'max:150']]);
        $payment = DB::transaction(function () use ($order, $request, $data) {
            $locked = Order::whereKey($order->id)->lockForUpdate()->firstOrFail();
            abort_unless(in_array($locked->status, ['active', 'saved'], true), 409, 'Order sudah dibayar atau tidak aktif.');
            abort_if(!$locked->items()->exists(), 422, 'Order kosong tidak dapat dibayar.');
            foreach ($locked->items()->get() as $item) {
                $product = Product::lockForUpdate()->findOrFail($item->product_id);
                if ($product->stock_quantity < $item->quantity) {
                    throw ValidationException::withMessages(['stock' => ["Stok {$product->name} tidak mencukupi."]]);
                }
                $before = $product->stock_quantity;
                $after = $before - $item->quantity;
                $product->update(['stock_quantity' => $after]);
                StockMovement::create([
                    'product_id' => $product->id, 'user_id' => $request->user()->id,
                    'movement_type' => 'out', 'quantity' => $item->quantity,
                    'stock_before' => $before, 'stock_after' => $after, 'note' => 'Penjualan ' . $locked->order_number,
                ]);
            }
            $paidAt = now();
            $locked->update(['status' => 'completed', 'paid_at' => $paidAt]);
            return Payment::create([
                'order_id' => $locked->id, 'received_by' => $request->user()->id,
                'method' => $data['method'] ?? 'cash', 'amount' => $locked->total,
                'reference' => $data['reference'] ?? null, 'paid_at' => $paidAt,
            ]);
        });
        return response()->json($payment->load('order.items'), 201);
    }
}
