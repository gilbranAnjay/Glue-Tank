<?php

namespace App\Http\Controllers\API;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use App\Models\GlueTankLog;
use Illuminate\Support\Facades\DB;

class GlueTankController extends Controller
{
    // =========================
    // DASHBOARD VIEW
    // =========================
    public function dashboard()
    {
        return view('dashboard.tanks');
    }

    // =========================
    // API RECEIVE FROM ESP32
    // =========================
    public function store(Request $request)
    {
        if ($request->hasAny(['tankA_pct', 'tankB_pct'])) {
            $request->validate([
                'device_id' => 'required|string',
                'tankA_pct' => 'nullable|integer|min:0|max:100',
                'tankB_pct' => 'nullable|integer|min:0|max:100',
                'building'  => 'nullable|string',
            ]);

            $baseDeviceId = $this->dualTankBaseDeviceId($request->input('device_id'));

            $saved = collect([
                'A' => $request->input('tankA_pct'),
                'B' => $request->input('tankB_pct'),
            ])
                ->filter(fn($level) => $level !== null)
                ->map(function ($level, $tank) use ($baseDeviceId) {
                    return $this->createTankLog(
                        $this->tankChannelDeviceId($baseDeviceId, $tank),
                        (int) $level
                    );
                })
                ->values();

            return response()->json([
                'success' => true,
                'message' => 'Dual tank data saved',
                'data'    => $saved,
            ]);
        }

        $request->validate([
            'device_id' => 'required|string',
            'level'     => 'required|integer|min:0|max:100',
            'building'  => 'nullable|string',
        ]);

        $deviceId = $this->normalizeDeviceId(
            $request->input('device_id'),
            $request->input('building')
        );

        $data = $this->createTankLog($deviceId, (int) $request->level);

        return response()->json([
            'success' => true,
            'message' => 'Data saved',
            'data'    => $data
        ]);
    }

    private function createTankLog(string $deviceId, int $level): GlueTankLog
    {
        return GlueTankLog::create([
            'device_id' => $deviceId,
            'level'     => $level,
            'level_ok'  => $this->levelStatus($level),
            'created_at'=> now(),
        ]);
    }

    private function levelStatus(int $level): string
    {
        if ($level >= 30) {
            return 'NORMAL';
        }

        if ($level >= 10) {
            return 'WARNING';
        }

        return 'HABIS';
    }

    private function tankChannelDeviceId(string $deviceId, string $tank): string
    {
        $tank = strtoupper($tank);

        return preg_match('/-[AB]$/', $deviceId)
            ? preg_replace('/-[AB]$/', '-' . $tank, $deviceId)
            : $deviceId . '-' . $tank;
    }

    private function dualTankBaseDeviceId(string $deviceId): string
    {
        $deviceId = strtoupper(trim($deviceId));

        return $this->normalizeDeviceId($deviceId);
    }

    private function normalizeDeviceId(string $deviceId, ?string $building = null): string
    {
        $deviceId = strtoupper(trim($deviceId));
        $buildingCode = $this->normalizeBuildingCode($building);

        if (preg_match('/^CELL-([A-Z][12])-(\d+)$/', $deviceId, $matches)) {
            return 'CELL-' . $matches[1] . '-' . str_pad($matches[2], 2, '0', STR_PAD_LEFT);
        }

        if (preg_match('/^CELL-([A-Z])(\d+)$/', $deviceId, $matches)) {
            return 'CELL-' . $matches[1] . str_pad($matches[2], 2, '0', STR_PAD_LEFT);
        }

        if (preg_match('/^ESP32-TANK-(\d+)$/', $deviceId, $matches)) {
            $code = $buildingCode ?? $this->legacyTankBuildingCode($deviceId);

            return strlen($code) > 1
                ? 'CELL-' . $code . '-' . str_pad($matches[1], 2, '0', STR_PAD_LEFT)
                : 'CELL-' . $code . str_pad($matches[1], 2, '0', STR_PAD_LEFT);
        }

        if (preg_match('/^PF-([A-Z])(\d+)$/', $deviceId, $matches)) {
            return 'CELL-' . $matches[1] . str_pad($matches[2], 2, '0', STR_PAD_LEFT);
        }

        return $deviceId;
    }

    private function normalizeBuildingCode(?string $building): ?string
    {
        if ($building === null || trim($building) === '') {
            return null;
        }

        $building = strtoupper(trim($building));

        if (preg_match('/^GDG-([A-Z][12]?)$/', $building, $matches)) {
            return $matches[1];
        }

        if (preg_match('/^GEDUNG\s*([A-Z][12]?)$/', $building, $matches)) {
            return $matches[1];
        }

        if (preg_match('/^[A-Z][12]?$/', $building)) {
            return $building;
        }

        return null;
    }

    private function legacyTankBuildingCode(string $deviceId): string
    {
        return match ($deviceId) {
            'ESP32-TANK-01', 'ESP32-TANK-02' => 'E',
            default => 'E',
        };
    }

    // =========================
    // API ALL LOGS
    // =========================
    public function index()
    {
        $rows = GlueTankLog::latest('id')
            ->limit(2000)
            ->get()
            ->reverse();

        $lastLevelByDevice = [];
        $changedRows = collect();

        foreach ($rows as $row) {
            $level = (int) $row->level;

            if (($lastLevelByDevice[$row->device_id] ?? null) === $level) {
                continue;
            }

            $lastLevelByDevice[$row->device_id] = $level;
            $changedRows->push($row);
        }

        return response()->json(
            $changedRows
                ->reverse()
                ->take(500)
                ->values()
                ->map(fn($t) => [
                    'id'        => $t->id,
                    'device_id' => $t->device_id,
                    'level'     => $t->level,
                    'level_ok'  => $t->level_ok,
                    'created_at'=> $t->created_at,
                ])
        );
    }

    // =========================
    // API UNTUK DASHBOARD (data terbaru per device)
    // =========================
    public function latest()
    {
        $latestIds = GlueTankLog::select('device_id', DB::raw('MAX(id) as max_id'))
            ->groupBy('device_id')
            ->pluck('max_id');

        $rows = GlueTankLog::whereIn('id', $latestIds)
            ->get()
            ->map(fn($t) => [
                'id'        => $t->id,
                'device_id' => $t->device_id,
                'level'     => $t->level,
                'level_ok'  => $t->level_ok,
            ]);

        $grouped = collect();
        $standalone = collect();

        foreach ($rows as $row) {
            if (preg_match('/^(ESP32-TANK-\d+|CELL-[A-Z][12]?-?\d+)-([AB])$/', $row['device_id'], $matches)) {
                $grouped->push([
                    'base_id'  => $this->dualTankBaseDeviceId($matches[1]),
                    'id'       => $row['id'],
                    'tank'     => $matches[2],
                    'level'    => $row['level'],
                    'level_ok' => $row['level_ok'],
                ]);
            } else {
                $standalone->push([
                    'device_id' => $row['device_id'],
                    'level'     => $row['level'],
                    'level_ok'  => $row['level_ok'],
                ]);
            }
        }

        $combined = $grouped
            ->groupBy('base_id')
            ->map(function ($items, $baseId) {
                $tanks = $items
                    ->sortByDesc('id')
                    ->unique('tank')
                    ->sortBy('tank')
                    ->map(fn($item) => [
                        'tank'     => $item['tank'],
                        'level'    => $item['level'],
                        'level_ok' => $item['level_ok'],
                    ])
                    ->values();

                $lowestLevel = (int) $tanks->min('level');

                return [
                    'device_id' => $baseId,
                    'level'     => $lowestLevel,
                    'level_ok'  => $this->levelStatus($lowestLevel),
                    'tanks'     => $tanks,
                ];
            })
            ->values();

        $combinedIds = $combined->pluck('device_id')->all();
        $standalone = $standalone
            ->reject(fn($row) => in_array($row['device_id'], $combinedIds, true))
            ->values();

        $tanks = $standalone->concat($combined)->values();

        return response()->json($tanks);
    }
}
