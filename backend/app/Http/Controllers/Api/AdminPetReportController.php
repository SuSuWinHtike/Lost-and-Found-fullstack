<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Notification;
use App\Models\PetReport;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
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

        $report = DB::transaction(function () use ($id, $validated, $request) {
            $report = PetReport::findOrFail($id);
            $statusChanged = $report->status !== $validated['status'];
            $report->update(['status' => $validated['status']]);

            if ($statusChanged) {
                AdminAction::create([
                    'admin_id' => $request->user()->id,
                    'pet_report_id' => $report->id,
                    'target_user_id' => $report->user_id,
                    'action' => $validated['status'] === 'approved' ? 'approve_report' : 'reject_report',
                ]);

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

            return $report;
        });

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

    public function moderate(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'action' => ['required', Rule::in(['hide_post', 'restore_post', 'remove_post'])],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $report = PetReport::withTrashed()->findOrFail($id);
        $action = $validated['action'];

        DB::transaction(function () use ($request, $report, $action, $validated) {
            if ($action === 'hide_post') {
                $report->update(['is_hidden' => true]);
            } elseif ($action === 'restore_post') {
                if ($report->trashed()) {
                    $report->restore();
                }
                $report->update(['is_hidden' => false]);
            } else {
                $report->delete();
            }

            AdminAction::create([
                'admin_id' => $request->user()->id,
                'pet_report_id' => $report->id,
                'target_user_id' => $report->user_id,
                'action' => $action,
                'notes' => $validated['notes'] ?? null,
            ]);

            $messages = [
                'hide_post' => ['Pet listing hidden', "Your listing for {$report->pet_name} was hidden by an administrator."],
                'restore_post' => ['Pet listing restored', "Your listing for {$report->pet_name} was restored by an administrator."],
                'remove_post' => ['Pet listing removed', "Your listing for {$report->pet_name} was removed by an administrator after review."],
            ];
            [$title, $message] = $messages[$action];
            Notification::create([
                'user_id' => $report->user_id,
                'type' => 'status',
                'title' => $title,
                'message' => $message,
                'action_url' => '/user/my-reports',
                'data' => ['report_id' => $report->id, 'action' => $action],
                'is_read' => false,
            ]);
        });

        return response()->json([
            'status' => 'success',
            'message' => match ($action) {
                'hide_post' => 'Pet listing hidden from public listings.',
                'restore_post' => 'Pet listing restored to public listings.',
                default => 'Pet listing removed from public listings.',
            },
            'data' => $report->fresh(),
        ]);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $report = PetReport::findOrFail($id);
        $report->delete();

        DB::transaction(function () use ($request, $report) {
            AdminAction::create([
                'admin_id' => $request->user()->id,
                'pet_report_id' => $report->id,
                'target_user_id' => $report->user_id,
                'action' => 'remove_post',
            ]);

            Notification::create([
                'user_id' => $report->user_id,
                'type' => 'status',
                'title' => 'Pet listing removed',
                'message' => "Your listing for {$report->pet_name} was removed by an administrator after review. Please contact support if you need help.",
                'action_url' => '/user/my-reports',
                'data' => ['report_id' => $report->id, 'status' => 'removed'],
                'is_read' => false,
            ]);
        });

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
