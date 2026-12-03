<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Complaint;
use App\Models\ComplaintEvidence;
use App\Models\Notification;
use App\Models\PetReport;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class ComplaintController extends Controller
{
    private const CATEGORIES = [
        'Misleading Information',
        'Fake Pet Post',
        'Duplicate Post',
        'Scam / Fraud',
        'Inappropriate Content',
        'Wrong Contact Information',
        'Other',
    ];

    private const LEGACY_CATEGORIES = [
        'Fraud or scam',
        'Harassment or inappropriate contact',
        'Spam or misleading information',
        'Inaccurate pet information',
    ];

    private const STATUSES = [
        'pending',
        'under_review',
        'need_more_information',
        'resolved',
        'rejected',
        'in_review',
        'dismissed',
    ];

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'pet_report_id' => ['required', 'integer', 'exists:pet_reports,id'],
            'subject' => ['required', Rule::in([...self::CATEGORIES, ...self::LEGACY_CATEGORIES])],
            'description' => ['required', 'string', 'min:10', 'max:5000'],
            'evidence' => ['sometimes', 'array', 'max:5'],
            'evidence.*' => ['file', 'image', 'mimes:jpeg,png,jpg,webp', 'max:10240'],
        ]);

        $petReport = PetReport::findOrFail($validated['pet_report_id']);
        if ((int) $petReport->user_id === (int) $request->user()->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'You cannot report your own pet listing.',
            ], 422);
        }

        $complaint = DB::transaction(function () use ($request, $validated, $petReport) {
            $complaint = Complaint::create([
                'user_id' => $request->user()->id,
                'pet_report_id' => $petReport->id,
                'reported_user_id' => $petReport->user_id,
                'subject' => $validated['subject'],
                'description' => $validated['description'],
                'status' => 'pending',
            ]);

            foreach ($request->file('evidence', []) as $file) {
                $path = $file->store('complaint-evidence');
                $complaint->evidence()->create([
                    'uploaded_by' => $request->user()->id,
                    'original_name' => $file->getClientOriginalName(),
                    'storage_path' => $path,
                    'mime_type' => $file->getMimeType(),
                    'size' => $file->getSize(),
                ]);
            }

            Notification::create([
                'user_id' => $complaint->user_id,
                'type' => 'complaint',
                'title' => 'Complaint received',
                'message' => "Your complaint case #{$complaint->id} was received and is pending review.",
                'action_url' => '/user/notifications',
                'data' => ['complaint_id' => $complaint->id, 'status' => $complaint->status],
                'is_read' => false,
            ]);

            User::query()->where('role', 'admin')->where('status', 'active')->pluck('id')
                ->each(fn (int $adminId) => Notification::create([
                    'user_id' => $adminId,
                    'type' => 'complaint',
                    'title' => 'New complaint needs review',
                    'message' => "A complaint about pet post #{$complaint->pet_report_id} is waiting for review.",
                    'action_url' => '/admin/complaints',
                    'data' => ['complaint_id' => $complaint->id, 'status' => $complaint->status],
                    'is_read' => false,
                ]));

            return $complaint;
        });

        return response()->json([
            'status' => 'success',
            'message' => 'Your complaint has been sent to the moderation team.',
            'data' => $complaint->load('evidence'),
        ], 201);
    }

    public function warningDetails(Request $request, int $id): JsonResponse
    {
        $warning = AdminAction::query()
            ->where('complaint_id', $id)
            ->where('target_user_id', $request->user()->id)
            ->where('action', 'warn_user')
            ->latest()
            ->first();

        if (! $warning) {
            return response()->json([
                'status' => 'error',
                'message' => 'Warning details not found.',
            ], 404);
        }

        $complaint = Complaint::with('petReport')->findOrFail($warning->complaint_id);
        $post = $complaint->petReport;
        $relatedPost = $post && (int) $post->user_id === (int) $request->user()->id
            ? [
                'id' => $post->id,
                'pet_name' => $post->pet_name,
                'type' => $post->type,
                'status' => $post->status,
                'description' => $post->description,
                'is_hidden' => $post->is_hidden,
                'deleted_at' => $post->deleted_at,
            ]
            : null;

        return response()->json([
            'status' => 'success',
            'data' => [
                'issued_at' => $warning->created_at,
                'complaint' => [
                    'id' => $complaint->id,
                    'subject' => $complaint->subject,
                    'description' => $complaint->description,
                    'status' => $complaint->status,
                    'created_at' => $complaint->created_at,
                ],
                'pet_report' => $relatedPost,
            ],
        ]);
    }

    public function index(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'search' => ['nullable', 'string', 'max:120'],
            'status' => ['nullable', Rule::in([...self::STATUSES, 'all'])],
            'category' => ['nullable', 'string', 'max:120'],
            'sort' => ['nullable', Rule::in(['newest', 'oldest'])],
            'per_page' => ['nullable', 'integer', 'min:1', 'max:100'],
        ]);

        $query = Complaint::query()->with([
            'user',
            'reportedUser' => fn ($user) => $user->withCount([
                'receivedComplaints as reported_user_report_count',
                'moderationActions as reported_user_violation_count' => fn ($actions) => $actions->whereIn('action', ['warn_user', 'suspend_user', 'ban_user']),
            ])->with([
                'receivedComplaints' => fn ($reports) => $reports
                    ->select('id', 'reported_user_id', 'pet_report_id', 'subject', 'status', 'created_at')
                    ->latest()
                    ->limit(5),
                'moderationActions' => fn ($actions) => $actions
                    ->whereIn('action', ['warn_user', 'suspend_user', 'ban_user'])
                    ->with('admin:id,name')
                    ->latest()
                    ->limit(5),
            ]),
            'petReport' => fn ($post) => $post->withCount(['complaints as post_report_count'])->with(['user', 'images']),
            'evidence',
            'actions.admin',
        ]);

        if (! empty($validated['search'])) {
            $term = trim($validated['search']);
            $query->where(function ($search) use ($term) {
                $search->where('complaints.id', ctype_digit($term) ? (int) $term : -1)
                    ->orWhere('complaints.pet_report_id', ctype_digit($term) ? (int) $term : -1)
                    ->orWhereHas('user', fn ($user) => $user->where('name', 'like', "%{$term}%"))
                    ->orWhereHas('reportedUser', fn ($user) => $user->where('name', 'like', "%{$term}%"));
            });
        }

        if (! empty($validated['status']) && $validated['status'] !== 'all') {
            $matchingStatuses = match ($validated['status']) {
                'under_review' => ['under_review', 'in_review'],
                'rejected' => ['rejected', 'dismissed'],
                default => [$validated['status']],
            };
            $query->whereIn('status', $matchingStatuses);
        }
        if (! empty($validated['category'])) {
            $query->where('subject', $validated['category']);
        }

        $statusCounts = Complaint::query()->select('status', DB::raw('count(*) as total'))
            ->groupBy('status')->pluck('total', 'status');
        $categoryCounts = Complaint::query()->select('subject', DB::raw('count(*) as total'))
            ->groupBy('subject')->orderByDesc('total')->get()
            ->map(fn ($row) => ['category' => $row->subject, 'total' => $row->total]);
        $total = Complaint::query()->count();

        $page = $query->orderBy('created_at', ($validated['sort'] ?? 'newest') === 'oldest' ? 'asc' : 'desc')
            ->orderBy('id', 'desc')
            ->paginate($validated['per_page'] ?? 15);

        return response()->json([
            'status' => 'success',
            'data' => $page->items(),
            'pagination' => [
                'current_page' => $page->currentPage(),
                'last_page' => $page->lastPage(),
                'per_page' => $page->perPage(),
                'total' => $page->total(),
            ],
            'summary' => [
                'total' => $total,
                'pending' => (int) ($statusCounts['pending'] ?? 0),
                'under_review' => (int) ($statusCounts['under_review'] ?? 0) + (int) ($statusCounts['in_review'] ?? 0),
                'need_more_information' => (int) ($statusCounts['need_more_information'] ?? 0),
                'resolved' => (int) ($statusCounts['resolved'] ?? 0),
                'rejected' => (int) ($statusCounts['rejected'] ?? 0) + (int) ($statusCounts['dismissed'] ?? 0),
                'categories' => $categoryCounts,
            ],
        ]);
    }

    public function update(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'status' => ['required', Rule::in(self::STATUSES)],
            'admin_notes' => ['nullable', 'string', 'max:5000'],
            'request_message' => [
                Rule::requiredIf($request->input('status') === 'need_more_information'),
                'nullable',
                'string',
                'min:5',
                'max:2000',
            ],
        ]);

        $complaint = DB::transaction(function () use ($id, $validated, $request) {
            $complaint = Complaint::query()->lockForUpdate()->findOrFail($id);
            $previousStatus = $complaint->status;
            $previousNotes = $complaint->admin_notes;
            $previousRequestMessage = $complaint->request_message;
            $complaint->update($validated);

            if ($previousStatus !== $complaint->status) {
                AdminAction::create([
                    'admin_id' => $request->user()->id,
                    'complaint_id' => $complaint->id,
                    'pet_report_id' => $complaint->pet_report_id,
                    'target_user_id' => $complaint->reported_user_id,
                    'action' => 'status_'.$complaint->status,
                    'notes' => $validated['admin_notes'] ?? $validated['request_message'] ?? null,
                    'metadata' => ['previous_status' => $previousStatus],
                ]);

                $labels = [
                    'under_review' => ['Complaint under review', 'is now being investigated'],
                    'in_review' => ['Complaint under review', 'is now being investigated'],
                    'need_more_information' => ['Additional information requested', 'needs additional information'],
                    'resolved' => ['Complaint review completed', 'has been resolved'],
                    'rejected' => ['Complaint rejected', 'has been rejected'],
                    'dismissed' => ['Complaint dismissed', 'has been dismissed'],
                    'pending' => ['Complaint status updated', 'is pending review'],
                ];
                [$title, $statusMessage] = $labels[$complaint->status];
                $this->notifyComplaintParties($complaint, $title, $statusMessage);
            } elseif (($validated['admin_notes'] ?? null) !== $previousNotes && ! empty($validated['admin_notes'])) {
                AdminAction::create([
                    'admin_id' => $request->user()->id,
                    'complaint_id' => $complaint->id,
                    'pet_report_id' => $complaint->pet_report_id,
                    'target_user_id' => $complaint->reported_user_id,
                    'action' => 'investigation_note',
                    'notes' => $validated['admin_notes'],
                ]);
            }

            if ($complaint->status === 'need_more_information'
                && ($validated['request_message'] ?? null) !== $previousRequestMessage
                && ! empty($validated['request_message'])) {
                AdminAction::create([
                    'admin_id' => $request->user()->id,
                    'complaint_id' => $complaint->id,
                    'pet_report_id' => $complaint->pet_report_id,
                    'target_user_id' => $complaint->user_id,
                    'action' => 'request_more_information',
                    'notes' => $validated['request_message'],
                ]);
                $this->notify($complaint->user_id, 'More information requested', $validated['request_message'], $complaint);
            }

            return $complaint;
        });

        return response()->json([
            'status' => 'success',
            'message' => match ($complaint->status) {
                'resolved' => 'Complaint resolved. The pet listing remains unchanged unless you chose a post action.',
                'rejected', 'dismissed' => 'Complaint rejected. The pet listing remains unchanged unless you chose a post action.',
                'under_review', 'in_review' => 'Complaint marked under review.',
                'need_more_information' => 'Request for more information sent.',
                default => 'Complaint case updated.',
            },
            'data' => $complaint->load(['user', 'reportedUser', 'petReport.user', 'petReport.images', 'evidence', 'actions.admin']),
        ]);
    }

    public function moderate(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'action' => ['required', Rule::in([
                'dismiss_report', 'warn_user', 'hide_post', 'restore_post',
                'remove_post', 'suspend_user', 'ban_user',
            ])],
            'notes' => ['nullable', 'string', 'max:5000'],
            'suspension_days' => ['required_if:action,suspend_user', 'integer', 'min:1', 'max:365'],
        ]);

        $complaint = Complaint::with('petReport')->findOrFail($id);
        $post = $complaint->petReport;
        $targetUser = $complaint->reportedUser ?? $post?->user;
        $action = $validated['action'];

        if (in_array($action, ['hide_post', 'restore_post', 'remove_post'], true) && ! $post) {
            return response()->json(['status' => 'error', 'message' => 'The reported post is no longer available.'], 422);
        }
        if (in_array($action, ['warn_user', 'suspend_user', 'ban_user'], true) && ! $targetUser) {
            return response()->json(['status' => 'error', 'message' => 'The reported user is no longer available.'], 422);
        }
        if ($targetUser && ($targetUser->isAdmin() || (int) $targetUser->id === (int) $request->user()->id)
            && in_array($action, ['warn_user', 'suspend_user', 'ban_user'], true)) {
            return response()->json(['status' => 'error', 'message' => 'Administrators cannot moderate their own or another administrator account here.'], 422);
        }

        DB::transaction(function () use ($action, $validated, $complaint, $post, $targetUser, $request) {
            if ($action === 'dismiss_report') {
                $complaint->update(['status' => 'rejected']);
                $this->notifyComplaintParties($complaint, 'Complaint dismissed', 'has been dismissed');
            } elseif ($action === 'warn_user') {
                $this->notify(
                    $targetUser->id,
                    'Account warning',
                    "A warning was issued after reviewing complaint #{$complaint->id}: {$complaint->subject}.",
                    $complaint,
                    "/user/warnings/{$complaint->id}",
                );
            } elseif ($action === 'hide_post') {
                $post->update(['is_hidden' => true]);
                $this->notify($targetUser->id, 'Pet post hidden', "Pet post #{$post->id} was hidden by an administrator after review.", $complaint);
            } elseif ($action === 'restore_post') {
                if ($post->trashed()) {
                    $post->restore();
                }
                $post->update(['is_hidden' => false]);
                $this->notify($targetUser->id, 'Pet post restored', "Pet post #{$post->id} has been restored.", $complaint);
            } elseif ($action === 'remove_post') {
                $post->delete();
                $this->notify($targetUser->id, 'Pet post removed', "Pet post #{$post->id} was removed by an administrator after review.", $complaint);
            } elseif ($action === 'suspend_user') {
                $targetUser->update([
                    'status' => 'suspended',
                    'suspended_until' => now()->addDays((int) $validated['suspension_days']),
                ]);
                $targetUser->tokens()->delete();
                $this->notify($targetUser->id, 'Account temporarily suspended', "Your account is suspended until {$targetUser->suspended_until->toDateString()}.", $complaint);
            } elseif ($action === 'ban_user') {
                $targetUser->update(['status' => 'banned', 'suspended_until' => null]);
                $targetUser->tokens()->delete();
                $this->notify($targetUser->id, 'Account permanently banned', 'Your account has been permanently banned after a moderation review.', $complaint);
            }

            AdminAction::create([
                'admin_id' => $request->user()->id,
                'complaint_id' => $complaint->id,
                'pet_report_id' => $post?->id,
                'target_user_id' => $targetUser?->id,
                'action' => $action,
                'notes' => $validated['notes'] ?? null,
                'metadata' => $action === 'suspend_user' ? ['suspension_days' => (int) $validated['suspension_days']] : null,
            ]);
        });

        $message = match ($action) {
            'dismiss_report' => 'Complaint dismissed.',
            'warn_user' => 'Warning sent to the reported user.',
            'hide_post' => 'Pet post hidden from public listings.',
            'restore_post' => 'Pet post restored to public listings.',
            'remove_post' => 'Pet post removed from public listings.',
            'suspend_user' => "User suspended until {$targetUser->suspended_until->toDateString()}.",
            'ban_user' => 'User permanently banned.',
        };

        return response()->json([
            'status' => 'success',
            'message' => $message,
            'data' => $complaint->fresh()->load(['user', 'reportedUser', 'petReport.user', 'petReport.images', 'evidence', 'actions.admin']),
        ]);
    }

    public function downloadEvidence(Request $request, int $evidenceId)
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $evidence = ComplaintEvidence::findOrFail($evidenceId);
        abort_unless(Storage::disk('local')->exists($evidence->storage_path), 404, 'Evidence file not found.');

        return Storage::disk('local')->download($evidence->storage_path, $evidence->original_name);
    }

    private function notifyComplaintParties(Complaint $complaint, string $title, string $message): void
    {
        foreach (array_unique(array_filter([$complaint->user_id, $complaint->reported_user_id])) as $recipientId) {
            $isReporter = (int) $recipientId === (int) $complaint->user_id;
            $postLabel = $complaint->pet_report_id ? "about pet post #{$complaint->pet_report_id}" : '';
            $ownerPostLabel = $complaint->pet_report_id ? "about your pet post #{$complaint->pet_report_id}" : '';
            $userMessage = $isReporter
                ? 'Your complaint '.trim($postLabel).' '.$message.'.'
                : 'A complaint '.trim($ownerPostLabel).' '.$message.'.';
            $this->notify(
                (int) $recipientId,
                $title,
                preg_replace('/\s+/', ' ', $userMessage),
                $complaint,
            );
        }
    }

    private function notify(
        int $userId,
        string $title,
        string $message,
        Complaint $complaint,
        string $actionUrl = '/user/notifications',
    ): void
    {
        Notification::create([
            'user_id' => $userId,
            'type' => 'complaint',
            'title' => $title,
            'message' => $message,
            'action_url' => $actionUrl,
            'data' => [
                'complaint_id' => $complaint->id,
                'pet_report_id' => $complaint->pet_report_id,
                'status' => $complaint->status,
            ],
            'is_read' => false,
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
