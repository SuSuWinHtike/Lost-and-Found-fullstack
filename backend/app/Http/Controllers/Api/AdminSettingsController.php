<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PlatformSetting;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

class AdminSettingsController extends Controller
{
    public function status(): JsonResponse
    {
        return response()->json([
            'status' => 'success',
            'data' => ['maintenance_mode' => PlatformSetting::current()->maintenance_mode],
        ]);
    }

    public function show(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        return response()->json([
            'status' => 'success',
            'data' => PlatformSetting::current(),
            'user' => $request->user(),
        ]);
    }

    public function update(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($request->user()->id)],
            'phone' => ['required', 'string', 'max:50'],
            'matching_threshold' => ['required', 'integer', 'between:50,95'],
            'maintenance_mode' => ['required', 'boolean'],
            'notify_admins_on_new_reports' => ['required', 'boolean'],
        ]);

        [$settings, $user] = DB::transaction(function () use ($validated, $request) {
            $user = $request->user();
            $user->update([
                'name' => $validated['name'],
                'email' => strtolower(trim($validated['email'])),
                'phone' => $validated['phone'],
            ]);

            $settings = PlatformSetting::current();
            $settings->update([
                'matching_threshold' => $validated['matching_threshold'],
                'maintenance_mode' => $validated['maintenance_mode'],
                'notify_admins_on_new_reports' => $validated['notify_admins_on_new_reports'],
            ]);

            return [$settings->fresh(), $user->fresh()];
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Platform settings saved.',
            'data' => $settings,
            'user' => $user,
        ]);
    }

    private function adminAccessDenied(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Administrator access is required.',
        ], 403);
    }
}
