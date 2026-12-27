<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Product;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;

class ProductController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $products = Product::with('category')->when($request->boolean('all'), fn ($query) => $query->withTrashed())->when($request->filled('search'), fn ($query) => $query->where(fn ($search) => $search->where('name', 'ilike', '%' . $request->string('search') . '%')->orWhere('product_code', 'ilike', '%' . $request->string('search') . '%')))->orderBy('name')->paginate(100);
        return response()->json($products);
    }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['required', 'exists:categories,id'], 'name' => ['required', 'string', 'max:150'],
            'cost_price' => ['required', 'integer', 'min:0'], 'sale_price' => ['required', 'integer', 'min:0'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'], 'is_active' => ['sometimes', 'boolean'],
            'image' => ['nullable', 'image', 'max:5120'],
        ]);
        $imagePath = isset($data['image']) ? $request->file('image')->store('products', 'public') : null;
        $product = Product::create([
            'product_code' => 'PRD-' . str_pad((string) (Product::withTrashed()->count() + 1), 3, '0', STR_PAD_LEFT) . '-' . now()->format('ymd') . '-' . Str::upper(Str::random(3)),
            'category_id' => $data['category_id'], 'name' => trim($data['name']), 'cost_price' => $data['cost_price'],
            'sale_price' => $data['sale_price'], 'stock_quantity' => $data['stock_quantity'] ?? 0,
            'is_active' => $data['is_active'] ?? true, 'image_path' => $imagePath,
        ]);
        return response()->json($product->load('category'), 201);
    }

    public function show(Product $product): JsonResponse { return response()->json($product->load('category')); }

    public function update(Request $request, Product $product): JsonResponse
    {
        $data = $request->validate([
            'category_id' => ['sometimes', 'exists:categories,id'], 'name' => ['sometimes', 'string', 'max:150'],
            'cost_price' => ['sometimes', 'integer', 'min:0'], 'sale_price' => ['sometimes', 'integer', 'min:0'],
            'stock_quantity' => ['sometimes', 'integer', 'min:0'], 'is_active' => ['sometimes', 'boolean'],
            'image' => ['nullable', 'image', 'max:5120'], 'remove_image' => ['sometimes', 'boolean'],
        ]);
        if ($request->boolean('remove_image') && $product->image_path) Storage::disk('public')->delete($product->image_path);
        if ($request->hasFile('image')) {
            if ($product->image_path) Storage::disk('public')->delete($product->image_path);
            $data['image_path'] = $request->file('image')->store('products', 'public');
        }
        unset($data['image'], $data['remove_image']);
        $product->update($data);
        return response()->json($product->fresh()->load('category'));
    }

    public function destroy(Product $product): JsonResponse
    {
        $product->delete();
        return response()->json(['message' => 'Produk diarsipkan.']);
    }
}
