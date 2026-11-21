<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Notification;
use App\Models\PetReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AdminPetReportController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'type' => ['required', Rule::in(['lost', 'found'])],
        ]);

        $reports = PetReport::with([
            'user',
            'category',
            'breed',
            'color',
            'stateRegion',
            'township',
            'images',
        ])
            ->where('type', $validated['type'])
            ->latest()
            ->get();

        return response()->json([
            'status' => 'success',
            'data' => $reports,
        ]);
    }

    public function updateStatus(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(['approved', 'rejected'])],
        ]);

        $report = PetReport::findOrFail($id);
        $statusChanged = $report->status !== $validated['status'];
        $report->update(['status' => $validated['status']]);

        if ($statusChanged) {
            $approved = $report->status === 'approved';
            Notification::create([
                'user_id' => $report->user_id,
                'type' => 'status',
                'title' => $approved ? 'Pet report approved' : 'Pet report rejected',
                'message' => $approved
                    ? "Your report for {$report->pet_name} has been approved."
                    : "Your report for {$report->pet_name} was rejected.",
                'action_url' => '/user/my-reports',
                'data' => ['report_id' => $report->id, 'status' => $report->status],
                'is_read' => false,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => 'Pet report status updated.',
            'data' => $report->load([
                'user',
                'category',
                'breed',
                'color',
                'stateRegion',
                'township',
                'images',
            ]),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $report = PetReport::findOrFail($id);
        $report->delete();

        Notification::create([
            'user_id' => $report->user_id,
            'type' => 'status',
            'title' => 'Pet listing removed',
            'message' => "Your listing for {$report->pet_name} was removed by an administrator after review. Please contact support if you need help.",
            'action_url' => '/user/my-reports',
            'data' => ['report_id' => $report->id, 'status' => 'removed'],
            'is_read' => false,
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Pet report removed.',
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
