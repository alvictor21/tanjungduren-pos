<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('order_items', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->constrained()->cascadeOnDelete();
            $table->foreignId('product_id')->constrained('products')->restrictOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('product_name_snapshot', 150);
            $table->string('category_name_snapshot', 100)->nullable();
            $table->unsignedBigInteger('unit_price');
            $table->unsignedBigInteger('cost_price_snapshot')->default(0);
            $table->unsignedInteger('quantity');
            $table->string('discount_type', 10)->default('percent');
            $table->unsignedBigInteger('discount_value')->default(0);
            $table->timestamps();
            $table->unique(['order_id', 'product_id']);
            $table->index('category_id');
        });
    }

    public function down(): void { Schema::dropIfExists('order_items'); }
};
