<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Order;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;

class OrderController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $orders = Order::with(['items', 'payment'])->when($request->filled('status'), fn ($query) => $query->where('status', $request->string('status')))->latest()->paginate(100);
        return response()->json($orders);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'customer_name' => ['nullable', 'string', 'max:150'], 'discount_percent' => ['sometimes', 'numeric', 'between:0,100'],
            'tax_percent' => ['sometimes', 'numeric', 'between:0,100'], 'items' => ['sometimes', 'array'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'], 'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.discount_type' => ['sometimes', 'in:percent,idr'], 'items.*.discount_value' => ['sometimes', 'integer', 'min:0'],
        ]);
        $order = DB::transaction(function () use ($data, $request) {
            $order = Order::create([
                'order_number' => 'ORD-' . now()->format('ymdHis') . '-' . Str::upper(Str::random(3)),
                'customer_name' => $data['customer_name'] ?? 'Umum', 'status' => 'active',
                'discount_percent' => $data['discount_percent'] ?? 0, 'tax_percent' => $data['tax_percent'] ?? 0,
                'created_by' => $request->user()->id,
            ]);
            $this->syncItems($order, $data['items'] ?? []);
            $this->recalculate($order);
            return $order;
        });
        return response()->json($order->load('items'), 201);
    }

    public function show(Order $order): JsonResponse { return response()->json($order->load(['items.product.category', 'payment'])); }

    public function update(Request $request, Order $order): JsonResponse
    {
        abort_unless(in_array($order->status, ['active', 'saved'], true), 409, 'Order lunas tidak dapat diedit.');
        $data = $request->validate([
            'customer_name' => ['sometimes', 'string', 'max:150'], 'status' => ['sometimes', 'in:active,saved'], 'discount_percent' => ['sometimes', 'numeric', 'between:0,100'],
            'tax_percent' => ['sometimes', 'numeric', 'between:0,100'], 'items' => ['sometimes', 'array'],
            'items.*.product_id' => ['required', 'integer', 'exists:products,id'], 'items.*.quantity' => ['required', 'integer', 'min:1'],
            'items.*.discount_type' => ['sometimes', 'in:percent,idr'], 'items.*.discount_value' => ['sometimes', 'integer', 'min:0'],
        ]);
        DB::transaction(function () use ($order, $data) {
            $order->fill(collect($data)->except('items')->all())->save();
            if (array_key_exists('items', $data)) $this->syncItems($order, $data['items']);
            $this->recalculate($order);
        });
        return response()->json($order->fresh()->load('items'));
    }

    public function destroy(Order $order): JsonResponse
    {
        abort_unless(in_array($order->status, ['active', 'saved'], true), 409, 'Transaksi yang sudah lunas tidak dapat dihapus.');
        $order->delete();
        return response()->json(['message' => 'Order dihapus.']);
    }

    private function syncItems(Order $order, array $items): void
    {
        $order->items()->delete();
        foreach ($items as $line) {
            $product = Product::with('category')->findOrFail($line['product_id']);
            $order->items()->create([
                'product_id' => $product->id, 'category_id' => $product->category_id,
                'product_name_snapshot' => $product->name, 'category_name_snapshot' => $product->category->name,
                'unit_price' => $product->sale_price, 'cost_price_snapshot' => $product->cost_price,
                'quantity' => $line['quantity'], 'discount_type' => $line['discount_type'] ?? 'percent',
                'discount_value' => $line['discount_value'] ?? 0,
            ]);
        }
    }

    private function recalculate(Order $order): void
    {
        $order->unsetRelation('items')->load('items');
        $subtotal = (int) $order->items->sum(function ($item) {
            $unit = $item->discount_type === 'idr' ? max(0, $item->unit_price - $item->discount_value) : max(0, $item->unit_price * (1 - $item->discount_value / 100));
            return $unit * $item->quantity;
        });
        $afterDiscount = max(0, $subtotal * (1 - $order->discount_percent / 100));
        $order->update(['subtotal' => $subtotal, 'total' => (int) round($afterDiscount * (1 + $order->tax_percent / 100))]);
    }
}
