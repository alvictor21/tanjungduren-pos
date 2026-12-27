<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class OrderItem extends Model
{
    protected $fillable = ['order_id', 'product_id', 'category_id', 'product_name_snapshot', 'category_name_snapshot', 'unit_price', 'cost_price_snapshot', 'quantity', 'discount_type', 'discount_value'];
    protected $casts = ['unit_price' => 'integer', 'cost_price_snapshot' => 'integer', 'quantity' => 'integer', 'discount_value' => 'integer'];

    public function order(): BelongsTo { return $this->belongsTo(Order::class); }
    public function product(): BelongsTo { return $this->belongsTo(Product::class); }
    public function category(): BelongsTo { return $this->belongsTo(Category::class); }
}
