<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('payments', function (Blueprint $table) {
            $table->id();
            $table->foreignId('order_id')->unique()->constrained()->restrictOnDelete();
            $table->foreignId('received_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('method', 30)->default('cash');
            $table->unsignedBigInteger('amount');
            $table->string('reference')->nullable();
            $table->timestamp('paid_at')->index();
            $table->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('payments'); }
};
