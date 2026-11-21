<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\CityTownship;
use App\Models\PetReport;
use App\Models\Sighting;
use App\Models\StateRegion;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminLocationController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        return response()->json([
            'status' => 'success',
            'data' => StateRegion::with('townships')->orderBy('name')->get(),
        ]);
    }

    public function storeRegion(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', 'unique:states_regions,name'],
            'code' => ['nullable', 'string', 'max:20'],
        ]);

        $region = StateRegion::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Region added.',
            'data' => $region->load('townships'),
        ], 201);
    }

    public function updateRegion(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $region = StateRegion::findOrFail($id);
        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255', Rule::unique('states_regions', 'name')->ignore($region->id)],
            'code' => ['nullable', 'string', 'max:20'],
        ]);

        $region->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Region updated.',
            'data' => $region->load('townships'),
        ]);
    }

    public function destroyRegion(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $region = StateRegion::with('townships')->findOrFail($id);
        if (
            PetReport::withTrashed()->where('state_region_id', $region->id)->exists()
            || Sighting::where('state_region_id', $region->id)->exists()
        ) {
            return response()->json([
                'status' => 'error',
                'message' => 'This region contains reports or sightings and cannot be deleted.',
            ], 422);
        }

        $region->delete();

        return response()->json(['status' => 'success', 'message' => 'Region deleted.']);
    }

    public function storeTownship(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'state_region_id' => ['required', 'integer', 'exists:states_regions,id'],
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('cities_townships', 'name')->where(
                    fn ($query) => $query->where('state_region_id', $request->input('state_region_id'))
                ),
            ],
        ]);

        $township = CityTownship::create($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Township added.',
            'data' => $township,
        ], 201);
    }

    public function updateTownship(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $township = CityTownship::findOrFail($id);
        $validated = $request->validate([
            'name' => [
                'required',
                'string',
                'max:255',
                Rule::unique('cities_townships', 'name')
                    ->where(fn ($query) => $query->where('state_region_id', $township->state_region_id))
                    ->ignore($township->id),
            ],
        ]);

        $township->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Township updated.',
            'data' => $township,
        ]);
    }

    public function destroyTownship(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $township = CityTownship::findOrFail($id);
        if (
            PetReport::withTrashed()->where('township_id', $township->id)->exists()
            || Sighting::where('township_id', $township->id)->exists()
        ) {
            return response()->json([
                'status' => 'error',
                'message' => 'This township contains reports or sightings and cannot be deleted.',
            ], 422);
        }

        $township->delete();

        return response()->json(['status' => 'success', 'message' => 'Township deleted.']);
    }

    private function adminAccessDenied(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Administrator access is required.',
        ], 403);
    }
}
