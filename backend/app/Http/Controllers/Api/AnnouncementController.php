<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Announcement;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class AnnouncementController extends Controller
{
    public function publicIndex(): JsonResponse
    {
        $announcements = Announcement::query()
            ->where('is_published', true)
            ->where(function ($query) {
                $query->whereNull('published_at')->orWhere('published_at', '<=', now());
            })
            ->latest('published_at')
            ->get();

        return response()->json(['status' => 'success', 'data' => $announcements]);
    }

    public function adminIndex(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        return response()->json([
            'status' => 'success',
            'data' => Announcement::query()->latest()->get(),
        ]);
    }

    public function store(Request $request): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'content' => ['required', 'string', 'max:10000'],
            'category' => ['required', 'string', 'max:80'],
            'priority' => ['required', Rule::in(['low', 'normal', 'high', 'urgent'])],
            'target_audience' => ['nullable', 'string', 'max:80'],
        ]);

        $announcement = Announcement::create([
            ...$validated,
            'target_audience' => $validated['target_audience'] ?? 'all',
            'is_published' => true,
            'published_at' => now(),
        ]);

        return response()->json([
            'status' => 'success',
            'message' => 'Announcement published.',
            'data' => $announcement,
        ], 201);
    }

    public function destroy(Request $request, int $id): JsonResponse
    {
        if (! $request->user()->isAdmin()) {
            return $this->adminAccessDenied();
        }

        Announcement::findOrFail($id)->delete();

        return response()->json(['status' => 'success', 'message' => 'Announcement deleted.']);
    }

    private function adminAccessDenied(): JsonResponse
    {
        return response()->json([
            'status' => 'error',
            'message' => 'Administrator access is required.',
        ], 403);
    }
}
