<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('report_category_summaries', function (Blueprint $table) {
            $table->id();
            $table->foreignId('daily_report_id')->constrained('daily_reports')->cascadeOnDelete();
            $table->foreignId('category_id')->nullable()->constrained('categories')->nullOnDelete();
            $table->string('category_name_snapshot', 100);
            $table->unsignedInteger('quantity')->default(0);
            $table->unsignedBigInteger('revenue')->default(0);
            $table->unsignedBigInteger('cost')->default(0);
            $table->bigInteger('profit')->default(0);
            $table->timestamps();
            $table->unique(['daily_report_id', 'category_name_snapshot']);
        });
    }

    public function down(): void { Schema::dropIfExists('report_category_summaries'); }
};
