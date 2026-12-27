<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Category;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Str;

class CategoryController extends Controller
{
    public function index(): JsonResponse { return response()->json(Category::withCount('products')->orderBy('name')->paginate(100)); }

    public function store(Request $request): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:100', 'unique:categories,name']]);
        $category = Category::create(['name' => trim($data['name']), 'category_code' => 'CAT-' . now()->format('ymd') . '-' . Str::upper(Str::random(3))]);
        return response()->json($category, 201);
    }

    public function show(Category $category): JsonResponse { return response()->json($category->loadCount('products')->load('products')); }

    public function update(Request $request, Category $category): JsonResponse
    {
        $data = $request->validate(['name' => ['required', 'string', 'max:100', 'unique:categories,name,' . $category->id]]);
        $category->update(['name' => trim($data['name'])]);
        return response()->json($category);
    }

    public function destroy(Category $category): JsonResponse
    {
        if ($category->products()->exists()) return response()->json(['message' => 'Kategori masih digunakan produk.'], 409);
        $category->delete();
        return response()->json(['message' => 'Kategori dihapus.']);
    }
}
