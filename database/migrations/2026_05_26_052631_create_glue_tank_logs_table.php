<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (!Schema::hasTable('glue_tank_logs')) {

            Schema::create('glue_tank_logs', function (Blueprint $table) {
                $table->id();
                $table->timestamps();
            });

        }
    }

    public function down(): void
    {
        Schema::dropIfExists('glue_tank_logs');
    }
};
