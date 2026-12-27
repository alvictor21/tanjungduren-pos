<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Product extends Model
{
    use SoftDeletes;

    protected $fillable = ['product_code', 'category_id', 'name', 'cost_price', 'sale_price', 'image_path', 'stock_quantity', 'is_active'];
    protected $casts = ['cost_price' => 'integer', 'sale_price' => 'integer', 'stock_quantity' => 'integer', 'is_active' => 'boolean'];

    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
    public function orderItems(): HasMany { return $this->hasMany(OrderItem::class); }
    public function stockMovements(): HasMany { return $this->hasMany(StockMovement::class); }
}
