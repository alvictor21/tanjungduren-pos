<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use App\Models\StockMovement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\ValidationException;

class InventoryMovementController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        return response()->json(StockMovement::with(['product', 'user'])->when($request->filled('product_id'), fn ($query) => $query->where('product_id', $request->integer('product_id')))->latest()->paginate(100));
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'product_id' => ['required', 'exists:products,id'], 'movement_type' => ['required', 'in:in,out,adjustment'],
            'quantity' => ['required', 'integer', 'min:0'], 'note' => ['nullable', 'string', 'max:500'],
        ]);
        $movement = DB::transaction(function () use ($data, $request) {
            $product = Product::lockForUpdate()->findOrFail($data['product_id']);
            $before = $product->stock_quantity;
            $after = match ($data['movement_type']) {
                'in' => $before + $data['quantity'],
                'out' => $before - $data['quantity'],
                'adjustment' => $data['quantity'],
            };
            if ($after < 0) throw ValidationException::withMessages(['quantity' => ['Stok tidak mencukupi.']]);
            $movement = StockMovement::create([
                'product_id' => $product->id, 'user_id' => $request->user()->id,
                'movement_type' => $data['movement_type'], 'quantity' => abs($after - $before),
                'stock_before' => $before, 'stock_after' => $after, 'note' => $data['note'] ?? null,
            ]);
            $product->update(['stock_quantity' => $after]);
            return $movement;
        });
        return response()->json($movement->load('product'), 201);
    }

    public function show(StockMovement $inventoryMovement): JsonResponse { return response()->json($inventoryMovement->load(['product', 'user'])); }

    public function update(Request $request, StockMovement $inventoryMovement): JsonResponse
    {
        return response()->json(['message' => 'Mutasi stok bersifat immutable. Buat mutasi koreksi baru.'], 405);
    }

    public function destroy(StockMovement $inventoryMovement): JsonResponse
    {
        return response()->json(['message' => 'Mutasi stok tidak dapat dihapus. Buat mutasi koreksi baru.'], 405);
    }
}
