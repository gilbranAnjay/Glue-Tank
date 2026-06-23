<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

class GlueTankLog extends Model
{
    protected $table = 'glue_tank_logs';

    public $timestamps = false;

    protected $fillable = [
        'device_id',
        'level_ok',
        'level',
        'created_at'
    ];
}
