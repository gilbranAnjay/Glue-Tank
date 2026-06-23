<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {

            if (!Schema::hasColumn('glue_tank_logs', 'updated_at')) {
                $table->timestamp('updated_at')->nullable();
            }

        });
    }

    public function down(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {

            if (Schema::hasColumn('glue_tank_logs', 'updated_at')) {
                $table->dropColumn('updated_at');
            }

        });
    }
};
