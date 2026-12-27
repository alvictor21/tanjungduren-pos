<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('daily_reports', function (Blueprint $table) {
            $table->id();
            $table->string('report_code', 100)->unique();
            $table->foreignId('work_session_id')->nullable()->unique()->constrained('work_sessions')->nullOnDelete();
            $table->date('report_date')->index();
            $table->timestamp('period_start');
            $table->timestamp('period_end');
            $table->unsignedBigInteger('total_revenue')->default(0);
            $table->unsignedBigInteger('total_cost')->default(0);
            $table->bigInteger('total_profit')->default(0);
            $table->unsignedInteger('transaction_count')->default(0);
            $table->text('notes')->nullable();
            $table->foreignId('generated_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('generated_at')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void { Schema::dropIfExists('daily_reports'); }
};
