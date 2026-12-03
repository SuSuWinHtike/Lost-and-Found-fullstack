<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\AdminAction;
use App\Models\Conversation;
use App\Models\Message;
use App\Models\Notification;
use App\Models\PetReport;
use App\Models\User;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

class UserProfileController extends Controller
{
    public function dashboardStats(Request $request): JsonResponse
    {
        $userId = $request->user()->id;

        $activeLost = PetReport::where('user_id', $userId)
            ->where('type', 'lost')
            ->whereIn('status', ['approved', 'pending'])
            ->count();

        $activeFound = PetReport::where('user_id', $userId)
            ->where('type', 'found')
            ->whereIn('status', ['approved', 'pending'])
            ->count();

        $reunited = PetReport::where('user_id', $userId)
            ->where('status', 'reunited')
            ->count();

        // Count potential matches using our match engine logic
        $userLostCount = PetReport::where('user_id', $userId)->where('type', 'lost')->count();
        $potentialMatches = $userLostCount > 0
            ? PetReport::where('type', 'found')->where('status', 'approved')->count()
            : 0;

        $recentReports = PetReport::with(['category', 'breed', 'color', 'township', 'images'])
            ->where('user_id', $userId)
            ->latest()
            ->limit(5)
            ->get();

        $recentNotifications = Notification::where('user_id', $userId)
            ->latest()
            ->limit(5)
            ->get();

        $recentConversations = Conversation::where('user_one_id', $userId)
            ->orWhere('user_two_id', $userId)
            ->with([
                'userOne',
                'userTwo',
                'petReport.images',
                'messages' => function ($q) {
                    $q->latest()->limit(1);
                },
            ])
            ->orderByDesc('last_message_at')
            ->limit(4)
            ->get()
            ->map(function ($c) use ($userId) {
                $other = $c->user_one_id === $userId ? $c->userTwo : $c->userOne;
                $unread = Message::where('conversation_id', $c->id)
                    ->where('recipient_id', $userId)
                    ->where('is_read', false)
                    ->count();

                return [
                    'id' => $c->id,
                    'other_user' => $other,
                    'pet_report' => $c->petReport,
                    'last_message' => $c->messages->first(),
                    'last_message_at' => $c->last_message_at,
                    'unread_count' => $unread,
                ];
            });

        return response()->json([
            'status' => 'success',
            'data' => [
                'active_lost_reports' => $activeLost,
                'active_found_reports' => $activeFound,
                'potential_matches' => $potentialMatches,
                'reunited_pets' => $reunited,
                'recent_reports' => $recentReports,
                'recent_notifications' => $recentNotifications,
                'recent_conversations' => $recentConversations,
            ],
        ]);
    }

    public function updateProfile(Request $request): JsonResponse
    {
        $user = $request->user();

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($user->id)],
            'phone' => ['required', 'string', 'max:50'],
            'state_region' => ['nullable', 'string', 'max:255'],
            'township' => ['nullable', 'string', 'max:255'],
        ]);

        $user->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'Profile details updated successfully.',
            'user' => $user->fresh(),
        ]);
    }

    public function changePassword(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'current_password' => ['required', 'string'],
            'new_password' => ['required', 'string', 'min:8', 'confirmed'],
        ]);

        if (! Hash::check($request->current_password, $user->password)) {
            return response()->json([
                'status' => 'error',
                'message' => 'Your current password does not match our records.',
            ], 422);
        }

        $user->password = Hash::make($request->new_password);
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Password changed successfully.',
        ]);
    }

    public function updateAvatar(Request $request): JsonResponse
    {
        $user = $request->user();

        $request->validate([
            'avatar' => ['required', 'file', 'image', 'mimes:jpeg,png,jpg,webp', 'max:3072'],
        ]);

        $path = $request->file('avatar')->store('avatars', 'public');
        $user->avatar = Storage::url($path);
        $user->save();

        return response()->json([
            'status' => 'success',
            'message' => 'Profile picture updated successfully.',
            'avatar' => $user->avatar,
            'user' => $user->fresh(),
        ]);
    }

    public function users(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $users = User::latest()->get();

        return response()->json([
            'status' => 'success',
            'data' => $users,
        ]);
    }

    public function communityUsers(Request $request): JsonResponse
    {
        $users = User::whereKeyNot($request->user()->id)
            ->where('status', 'active')
            ->latest()
            ->get(['id', 'name', 'email', 'phone', 'role', 'avatar']);

        return response()->json([
            'status' => 'success',
            'data' => $users,
        ]);
    }

    public function updateUser(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'phone' => ['nullable', 'string', 'max:50'],
            'state_region' => ['nullable', 'string', 'max:255'],
            'township' => ['nullable', 'string', 'max:255'],
        ]);

        $targetUser = User::findOrFail($id);
        $targetUser->update($validated);

        return response()->json([
            'status' => 'success',
            'message' => 'User details updated successfully.',
            'user' => $targetUser->fresh(),
        ]);
    }

    public function toggleUserStatus(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $targetUser = User::findOrFail($id);
        $action = $targetUser->status === 'active' ? 'suspend' : 'reactivate';
        $request->merge([
            'action' => $action,
            'suspension_days' => $action === 'suspend' ? 7 : null,
        ]);

        return $this->moderateUser($request, $id);
    }

    public function moderateUser(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'action' => ['required', Rule::in(['suspend', 'reactivate', 'ban'])],
            'suspension_days' => ['required_if:action,suspend', 'integer', 'min:1', 'max:365'],
            'notes' => ['nullable', 'string', 'max:5000'],
        ]);

        $targetUser = User::findOrFail($id);
        if ($targetUser->isAdmin() || (int) $targetUser->id === (int) $request->user()->id) {
            return response()->json([
                'status' => 'error',
                'message' => 'Administrator and current accounts cannot be moderated here.',
            ], 422);
        }

        $action = $validated['action'];
        $targetUser = DB::transaction(function () use ($request, $targetUser, $action, $validated) {
            if ($action === 'suspend') {
                $targetUser->update([
                    'status' => 'suspended',
                    'suspended_until' => now()->addDays((int) $validated['suspension_days']),
                ]);
                $targetUser->tokens()->delete();
            } elseif ($action === 'ban') {
                $targetUser->update(['status' => 'banned', 'suspended_until' => null]);
                $targetUser->tokens()->delete();
            } else {
                $targetUser->update(['status' => 'active', 'suspended_until' => null]);
            }

            AdminAction::create([
                'admin_id' => $request->user()->id,
                'target_user_id' => $targetUser->id,
                'action' => match ($action) {
                    'suspend' => 'suspend_user',
                    'reactivate' => 'reactivate_user',
                    default => 'ban_user',
                },
                'notes' => $validated['notes'] ?? null,
                'metadata' => $action === 'suspend'
                    ? ['suspension_days' => (int) $validated['suspension_days']]
                    : null,
            ]);

            [$title, $message] = match ($action) {
                'suspend' => [
                    'Account suspended',
                    "Your account is suspended until {$targetUser->suspended_until->toDateString()}.",
                ],
                'reactivate' => ['Account reactivated', 'Your account has been reactivated. You can sign in again.'],
                default => ['Account permanently banned', 'Your account has been permanently banned after a moderation review.'],
            };
            Notification::create([
                'user_id' => $targetUser->id,
                'type' => 'status',
                'title' => $title,
                'message' => $message,
                'action_url' => '/user/notifications',
                'data' => ['status' => $targetUser->status],
                'is_read' => false,
            ]);

            return $targetUser->fresh();
        });

        return response()->json([
            'status' => 'success',
            'message' => match ($action) {
                'suspend' => "User {$targetUser->name} was temporarily suspended.",
                'reactivate' => "User {$targetUser->name} was reactivated.",
                default => "User {$targetUser->name} was permanently banned.",
            },
            'user' => $targetUser,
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
