<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\Relations\HasOne;

class Order extends Model
{
    use SoftDeletes;

    protected $fillable = ['order_number', 'customer_name', 'status', 'discount_percent', 'tax_percent', 'subtotal', 'total', 'created_by', 'paid_at'];
    protected $casts = ['discount_percent' => 'decimal:2', 'tax_percent' => 'decimal:2', 'subtotal' => 'integer', 'total' => 'integer', 'paid_at' => 'datetime'];

    public function items(): HasMany { return $this->hasMany(OrderItem::class); }
    public function payment(): HasOne { return $this->hasOne(Payment::class); }
    public function creator(): BelongsTo { return $this->belongsTo(User::class, 'created_by'); }
}
