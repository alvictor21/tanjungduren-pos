<?php

namespace Database\Seeders;

use App\Models\Category;
use App\Models\Product;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        User::firstOrCreate(
            ['email' => env('POS_ADMIN_EMAIL', 'admin@tanjungduren.local')],
            ['name' => 'Administrator', 'password' => env('POS_ADMIN_PASSWORD', 'ChangeMe123!'), 'role' => 'admin', 'is_active' => true]
        );

        $categoryMap = [];
        foreach (['Minuman', 'Snack', 'Dessert', 'Makanan'] as $name) {
            $category = Category::firstOrCreate(['name' => $name], ['category_code' => 'CAT-' . now()->format('ymd') . '-' . Str::upper(Str::random(3))]);
            $categoryMap[$name] = $category->id;
        }

        $catalog = [
            ['PRD-001', 'Nasi Goreng', 'Makanan', 25000, 15000], ['PRD-002', 'Mie Goreng', 'Makanan', 23000, 13000],
            ['PRD-003', 'Ayam Geprek', 'Makanan', 28000, 17000], ['PRD-004', 'Rice Bowl', 'Makanan', 27000, 16000],
            ['PRD-005', 'Roti Bakar', 'Snack', 18000, 9000], ['PRD-006', 'Kentang Goreng', 'Snack', 16000, 8000],
            ['PRD-007', 'Pisang Goreng', 'Snack', 15000, 7000], ['PRD-008', 'Singkong Keju', 'Snack', 17000, 8000],
            ['PRD-009', 'Kopi Susu', 'Minuman', 18000, 8000], ['PRD-010', 'Americano', 'Minuman', 16000, 6000],
            ['PRD-011', 'Matcha Latte', 'Minuman', 22000, 11000], ['PRD-012', 'Es Teh Manis', 'Minuman', 8000, 2500],
            ['PRD-013', 'Durian Lokal', 'Dessert', 15000, 9000], ['PRD-014', 'Es Degan Gula Aren', 'Minuman', 10000, 5000],
            ['PRD-015', 'Brownies', 'Dessert', 19000, 9000],
        ];
        foreach ($catalog as [$code, $name, $category, $price, $cost]) {
            Product::firstOrCreate(['product_code' => $code], [
                'category_id' => $categoryMap[$category], 'name' => $name,
                'sale_price' => $price, 'cost_price' => $cost, 'stock_quantity' => 0,
            ]);
        }
    }
}
