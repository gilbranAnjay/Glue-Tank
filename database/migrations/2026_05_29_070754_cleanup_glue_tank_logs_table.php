<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {

            // hapus kolom lama
            $table->dropColumn([
                'distance_cm',
                'level_pct',
            ]);

            // pastikan kolom yang dipakai ada
            if (!Schema::hasColumn('glue_tank_logs', 'device_id')) {
                $table->string('device_id')->nullable();
            }

            if (!Schema::hasColumn('glue_tank_logs', 'level')) {
                $table->integer('level')->nullable();
            }

            if (!Schema::hasColumn('glue_tank_logs', 'level_ok')) {
                $table->string('level_ok')->nullable();
            }
        });
    }

    public function down(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {

            $table->float('distance_cm')->nullable();
            $table->integer('level_pct')->nullable();
        });
    }
};
