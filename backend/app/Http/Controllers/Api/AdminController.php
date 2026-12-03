<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\CityTownship;
use App\Models\Notification;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class AdminController extends Controller
{
    /**
     * Moderate a pet report: approve or reject.
     */
    public function updateReportStatus(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return response()->json(['status' => 'error', 'message' => 'Administrator access is required.'], 403);
        }

        $request->validate([
            'status' => 'required|in:approved,rejected,pending,reunited',
            'rejection_reason' => 'nullable|string|max:500',
        ]);

        $report = PetReport::findOrFail($id);
        $oldStatus = $report->status;
        $report->status = $request->status;

        if ($request->filled('rejection_reason')) {
            $report->rejection_reason = $request->rejection_reason;
        }

        $report->save();

        if ($oldStatus !== $report->status) {
            AdminAction::create([
                'admin_id' => $request->user()->id,
                'pet_report_id' => $report->id,
                'target_user_id' => $report->user_id,
                'action' => 'status_'.$report->status,
                'metadata' => ['previous_status' => $oldStatus, 'status' => $report->status],
            ]);
        }

        // Create notification for pet owner
        if ($report->user_id) {
            $title = $request->status === 'approved' 
                ? 'Your Pet Report Has Been Approved! 🎉' 
                : ($request->status === 'rejected' ? 'Update on Your Pet Report' : 'Report Status Updated');
            
            $msg = $request->status === 'approved'
                ? "Good news! Your report for '{$report->pet_name}' has been reviewed and published to the community."
                : ($request->status === 'rejected' 
                    ? "Your report for '{$report->pet_name}' was declined: " . ($request->rejection_reason ?: 'Did not meet listing guidelines.')
                    : "Status for '{$report->pet_name}' updated to {$request->status}.");

            Notification::create([
                'user_id' => $report->user_id,
                'type' => 'status_update',
                'title' => $title,
                'message' => $msg,
                'action_url' => '/user/my-reports',
                'data' => ['pet_id' => $report->id, 'status' => $report->status],
                'is_read' => false,
            ]);
        }

        return response()->json([
            'status' => 'success',
            'message' => "Report #{$id} status successfully changed to {$request->status}.",
            'data' => $report->load(['user', 'category', 'breed', 'color', 'stateRegion', 'township', 'images']),
        ]);
    }

    /**
     * Admin delete any pet report.
     */
    public function deleteReport(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return response()->json(['status' => 'error', 'message' => 'Administrator access is required.'], 403);
        }

        $report = PetReport::findOrFail($id);
        $petName = $report->pet_name ?: 'Unnamed Pet';
        $report->delete();
        AdminAction::create([
            'admin_id' => $request->user()->id,
            'pet_report_id' => $report->id,
            'target_user_id' => $report->user_id,
            'action' => 'remove_post',
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "Pet report #{$id} ({$petName}) has been deleted by administrator.",
        ]);
    }

    /**
     * Admin toggle / update user role.
     */
    public function updateUserRole(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return response()->json(['status' => 'error', 'message' => 'Administrator access is required.'], 403);
        }

        $request->validate([
            'role' => 'required|in:user,admin',
        ]);

        $user = User::findOrFail($id);
        $user->role = $request->role;
        $user->save();
        AdminAction::create([
            'admin_id' => $request->user()->id,
            'target_user_id' => $user->id,
            'action' => 'update_user_role',
            'metadata' => ['role' => $user->role],
        ]);

        return response()->json([
            'status' => 'success',
            'message' => "User {$user->name} role updated to {$user->role}.",
            'data' => $user,
        ]);
    }
}
