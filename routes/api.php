<?php

use Illuminate\Support\Facades\Route;
use App\Http\Controllers\API\GlueTankController;

Route::get('/glue-data', [GlueTankController::class, 'index']);
Route::post('/glue-level', [GlueTankController::class, 'store']);
Route::post('/tank', [GlueTankController::class, 'store']);
Route::get('/tanks', [GlueTankController::class, 'latest']);
