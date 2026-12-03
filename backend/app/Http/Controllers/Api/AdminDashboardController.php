<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Complaint;
use App\Models\PetCategory;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Collection;

class AdminDashboardController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return response()->json([
                'status' => 'error',
                'message' => 'Administrator access is required.',
            ], 403);
        }

        $now = now();
        $monthStart = $now->copy()->startOfMonth()->subMonths(5);
        $monthKeys = collect(range(0, 5))
            ->map(fn (int $offset) => $monthStart->copy()->addMonths($offset)->format('Y-m'));

        $monthlyActivity = $monthKeys->mapWithKeys(fn (string $key) => [
            $key => ['Lost' => 0, 'Found' => 0, 'Reunited' => 0],
        ])->all();

        $reports = PetReport::query()
            ->where(function ($query) use ($monthStart) {
                $query->where('created_at', '>=', $monthStart)
                    ->orWhere(function ($query) use ($monthStart) {
                        $query->where('status', 'reunited')
                            ->where('updated_at', '>=', $monthStart);
                    });
            })
            ->get(['type', 'status', 'created_at', 'updated_at']);

        foreach ($reports as $report) {
            $createdMonth = Carbon::parse($report->created_at)->format('Y-m');
            if (isset($monthlyActivity[$createdMonth])) {
                $monthlyActivity[$createdMonth][ucfirst($report->type)]++;
            }

            if ($report->status === 'reunited') {
                $reunitedMonth = Carbon::parse($report->updated_at)->format('Y-m');
                if (isset($monthlyActivity[$reunitedMonth])) {
                    $monthlyActivity[$reunitedMonth]['Reunited']++;
                }
            }
        }

        $recentActivities = $this->recentActivities();
        $complaintStatusCounts = Complaint::query()
            ->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')
            ->pluck('total', 'status');
        $complaintCategoryCounts = Complaint::query()
            ->select('subject', DB::raw('count(*) as total'))
            ->groupBy('subject')
            ->orderByDesc('total')
            ->get()
            ->map(fn (Complaint $complaint) => [
                'category' => $complaint->subject,
                'total' => $complaint->total,
            ]);

        return response()->json([
            'status' => 'success',
            'data' => [
                'totals' => [
                    'total_users' => User::query()->count(),
                    'users_this_month' => User::query()
                        ->where('created_at', '>=', $now->copy()->startOfMonth())
                        ->count(),
                    'lost_reports' => PetReport::query()->where('type', 'lost')->count(),
                    'found_reports' => PetReport::query()->where('type', 'found')->count(),
                    'reunited_pets' => PetReport::query()->where('status', 'reunited')->count(),
                    'pending_reports' => PetReport::query()->where('status', 'pending')->count(),
                    'active_complaints' => Complaint::query()
                        ->whereIn('status', ['pending', 'in_review', 'under_review', 'need_more_information'])
                        ->count(),
                    'total_complaints' => Complaint::query()->count(),
                    'pending_complaints' => (int) ($complaintStatusCounts['pending'] ?? 0),
                    'under_review_complaints' => (int) ($complaintStatusCounts['under_review'] ?? 0) + (int) ($complaintStatusCounts['in_review'] ?? 0),
                    'resolved_complaints' => (int) ($complaintStatusCounts['resolved'] ?? 0),
                    'rejected_complaints' => (int) ($complaintStatusCounts['rejected'] ?? 0) + (int) ($complaintStatusCounts['dismissed'] ?? 0),
                ],
                'complaint_status_statistics' => [
                    'pending' => (int) ($complaintStatusCounts['pending'] ?? 0),
                    'under_review' => (int) ($complaintStatusCounts['under_review'] ?? 0) + (int) ($complaintStatusCounts['in_review'] ?? 0),
                    'need_more_information' => (int) ($complaintStatusCounts['need_more_information'] ?? 0),
                    'resolved' => (int) ($complaintStatusCounts['resolved'] ?? 0),
                    'rejected' => (int) ($complaintStatusCounts['rejected'] ?? 0) + (int) ($complaintStatusCounts['dismissed'] ?? 0),
                ],
                'complaint_category_statistics' => $complaintCategoryCounts,
                'recent_complaints' => Complaint::query()
                    ->with(['user:id,name', 'reportedUser:id,name', 'petReport:id,pet_name'])
                    ->latest()
                    ->limit(8)
                    ->get(['id', 'user_id', 'reported_user_id', 'pet_report_id', 'subject', 'status', 'created_at']),
                'monthly_activity' => $monthKeys->map(fn (string $key) => [
                    'month' => Carbon::createFromFormat('Y-m', $key)->format('M'),
                    ...$monthlyActivity[$key],
                ])->values(),
                'pet_categories' => PetCategory::query()
                    ->select(['id', 'name'])
                    ->withCount('petReports')
                    ->orderByDesc('pet_reports_count')
                    ->get()
                    ->map(fn (PetCategory $category) => [
                        'name' => $category->name,
                        'value' => $category->pet_reports_count,
                    ])
                    ->values(),
                'regional_distribution' => StateRegion::query()
                    ->withCount([
                        'petReports as total_reports',
                        'petReports as active_reports' => fn ($query) => $query->whereIn('status', ['pending', 'approved']),
                        'petReports as reunited_reports' => fn ($query) => $query->where('status', 'reunited'),
                    ])
                    ->orderBy('name')
                    ->get(['id', 'name'])
                    ->map(fn (StateRegion $region) => [
                        'region' => $region->name,
                        'total' => $region->total_reports,
                        'active' => $region->active_reports,
                        'reunited' => $region->reunited_reports,
                    ])
                    ->values(),
                'recent_activities' => $recentActivities,
            ],
        ]);
    }

    private function recentActivities(): Collection
    {
        $activities = collect();

        PetReport::query()->latest()->limit(8)->get(['id', 'pet_name', 'type', 'created_at'])
            ->each(fn (PetReport $report) => $activities->push([
                'id' => "report-{$report->id}",
                'action' => 'Pet report submitted',
                'target' => $report->pet_name ?: ucfirst($report->type).' pet report',
                'created_at' => $report->created_at,
                'type' => 'report',
            ]));

        User::query()->latest()->limit(8)->get(['id', 'name', 'created_at'])
            ->each(fn (User $user) => $activities->push([
                'id' => "user-{$user->id}",
                'action' => 'User registered',
                'target' => $user->name,
                'created_at' => $user->created_at,
                'type' => 'user',
            ]));

        Complaint::query()->latest()->limit(8)->get(['id', 'subject', 'created_at'])
            ->each(fn (Complaint $complaint) => $activities->push([
                'id' => "complaint-{$complaint->id}",
                'action' => 'Complaint filed',
                'target' => $complaint->subject,
                'created_at' => $complaint->created_at,
                'type' => 'complaint',
            ]));

        AdminAction::query()
            ->with(['petReport:id,pet_name', 'targetUser:id,name', 'complaint:id,subject'])
            ->latest()
            ->limit(20)
            ->get()
            ->each(function (AdminAction $adminAction) use ($activities) {
                [$action, $type] = match ($adminAction->action) {
                    'approve_report', 'status_approved' => ['Report approved by admin', 'approval'],
                    'reject_report', 'status_rejected' => ['Report rejected by admin', 'approval'],
                    'hide_post' => ['Pet listing hidden', 'moderation'],
                    'restore_post' => ['Pet listing restored', 'moderation'],
                    'remove_post' => ['Pet listing removed', 'moderation'],
                    'dismiss_report' => ['Complaint dismissed', 'complaint'],
                    'warn_user' => ['User warned', 'moderation'],
                    'suspend_user' => ['User temporarily suspended', 'moderation'],
                    'ban_user' => ['User permanently banned', 'moderation'],
                    'update_user_role' => ['User role updated', 'user'],
                    default => [ucfirst(str_replace('_', ' ', $adminAction->action)), 'moderation'],
                };

                $target = $adminAction->petReport?->pet_name
                    ?: $adminAction->complaint?->subject
                    ?: $adminAction->targetUser?->name
                    ?: 'System record';

                $activities->push([
                    'id' => "admin-action-{$adminAction->id}",
                    'action' => $action,
                    'target' => $target,
                    'created_at' => $adminAction->created_at,
                    'type' => $type,
                ]);
            });

        PetReport::query()
            ->where('status', 'reunited')
            ->latest('updated_at')
            ->limit(8)
            ->get(['id', 'pet_name', 'updated_at'])
            ->each(fn (PetReport $report) => $activities->push([
                'id' => "reunited-{$report->id}",
                'action' => 'Pet reunited',
                'target' => $report->pet_name ?: 'Unnamed pet',
                'created_at' => $report->updated_at,
                'type' => 'reunion',
            ]));

        return $activities
            ->sortByDesc('created_at')
            ->take(8)
            ->values()
            ->map(fn (array $activity) => [
                'id' => $activity['id'],
                'action' => $activity['action'],
                'target' => $activity['target'],
                'time' => Carbon::parse($activity['created_at'])->diffForHumans(),
                'type' => $activity['type'],
            ]);
    }
}
