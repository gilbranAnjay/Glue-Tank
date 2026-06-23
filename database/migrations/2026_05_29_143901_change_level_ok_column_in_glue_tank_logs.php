<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {
            $table->string('level_ok', 20)->change(); // ubah bit → varchar
        });
    }

    public function down(): void
    {
        Schema::table('glue_tank_logs', function (Blueprint $table) {
            $table->boolean('level_ok')->change(); // rollback ke bit
        });
    }
};
