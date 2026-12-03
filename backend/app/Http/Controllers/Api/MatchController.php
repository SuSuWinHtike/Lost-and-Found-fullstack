<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\PetReport;
use App\Models\PlatformSetting;
use Carbon\Carbon;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class MatchController extends Controller
{
    /**
     * Compute and return dynamic weighted matches for the authenticated user's reports
     * or for all active lost vs found reports.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $minimumScore = PlatformSetting::current()->matching_threshold;

        $userLostPets = PetReport::with(['category', 'breed', 'color', 'stateRegion', 'township', 'images', 'user'])
            ->where('user_id', $user->id)
            ->where('type', 'lost')
            ->whereIn('status', ['approved', 'pending'])
            ->where('is_hidden', false)
            ->get();

        $userFoundPets = PetReport::with(['category', 'breed', 'color', 'stateRegion', 'township', 'images', 'user'])
            ->where('user_id', $user->id)
            ->where('type', 'found')
            ->whereIn('status', ['approved', 'pending'])
            ->where('is_hidden', false)
            ->get();

        $userFoundPetsCount = $userFoundPets->count();

        if ($userLostPets->isEmpty() && $userFoundPets->isEmpty()) {
            return response()->json([
                'status' => 'success',
                'has_user_lost_reports' => false,
                'has_user_found_reports' => false,
                'total_lost_reports' => 0,
                'total_found_reports' => 0,
                'total_matches' => 0,
                'data' => [],
            ]);
        }

        $matches = [];

        if ($userLostPets->isNotEmpty()) {
            $foundPets = PetReport::with(['category', 'breed', 'color', 'stateRegion', 'township', 'images', 'user'])
                ->where('type', 'found')
                ->where('status', 'approved')
                ->where('is_hidden', false)
                ->get();

            foreach ($userLostPets as $lost) {
                foreach ($foundPets as $found) {
                    if ($found->user_id === $user->id) {
                        continue;
                    }
                    $match = $this->buildMatch($lost, $found, $minimumScore);
                    if ($match) {
                        $matches[] = $match;
                    }
                }
            }
        }

        if ($userFoundPets->isNotEmpty()) {
            $lostPets = PetReport::with(['category', 'breed', 'color', 'stateRegion', 'township', 'images', 'user'])
                ->where('type', 'lost')
                ->where('status', 'approved')
                ->where('is_hidden', false)
                ->get();

            foreach ($userFoundPets as $found) {
                foreach ($lostPets as $lost) {
                    if ($lost->user_id === $user->id) {
                        continue;
                    }
                    $match = $this->buildMatch($lost, $found, $minimumScore);
                    if ($match) {
                        $matches[] = $match;
                    }
                }
            }
        }

        $matches = collect($matches)
            ->unique('id')
            ->sortByDesc('confidence_score')
            ->values()
            ->all();

        return response()->json([
            'status' => 'success',
            'has_user_lost_reports' => $userLostPets->isNotEmpty(),
            'has_user_found_reports' => $userFoundPets->isNotEmpty(),
            'minimum_match_score' => $minimumScore,
            'total_lost_reports' => $userLostPets->count(),
            'total_found_reports' => $userFoundPets->count(),
            'total_matches' => count($matches),
            'data' => $matches,
        ]);
    }

    private function buildMatch(PetReport $lost, PetReport $found, int $minimumScore): ?array
    {
        if ($lost->id === $found->id || $lost->type === $found->type) {
            return null;
        }

        if ($lost->category_id !== $found->category_id) {
            return null;
        }

        $score = 25.0;
        $matchingAttributes = ['Species / Animal Type'];
        $differences = [];

        if ($lost->breed_id && $found->breed_id && $lost->breed_id === $found->breed_id) {
            $score += 25.0;
            $matchingAttributes[] = 'Breed (' . ($lost->breed->name ?? 'Matched') . ')';
        } elseif (! $lost->breed_id || ! $found->breed_id) {
            $score += 10.0;
            $matchingAttributes[] = 'Breed (Likely Match)';
        } else {
            $differences[] = 'Different Breed';
        }

        if ($lost->color_id && $found->color_id && $lost->color_id === $found->color_id) {
            $score += 20.0;
            $matchingAttributes[] = 'Color (' . ($lost->color->name ?? 'Matched') . ')';
        } elseif ($lost->color && $found->color && stripos($lost->color->name, $found->color->name) !== false) {
            $score += 15.0;
            $matchingAttributes[] = 'Color shade match';
        } else {
            $differences[] = 'Color variation';
        }

        if ($lost->state_region_id === $found->state_region_id) {
            if ($lost->township_id === $found->township_id) {
                $score += 20.0;
                $matchingAttributes[] = 'Same Township (' . ($lost->township->name ?? '') . ')';
            } else {
                $score += 10.0;
                $matchingAttributes[] = 'Same Region (' . ($lost->stateRegion->name ?? '') . ')';
                $differences[] = 'Different Township';
            }
        } else {
            $differences[] = 'Different Region';
        }

        if ($lost->gender === $found->gender && $lost->gender !== 'unknown') {
            $score += 5.0;
            $matchingAttributes[] = 'Gender (' . ucfirst($lost->gender) . ')';
        } elseif ($lost->gender === 'unknown' || $found->gender === 'unknown') {
            $score += 2.5;
        } else {
            $differences[] = 'Different Gender';
        }

        $lostDate = Carbon::parse($lost->event_date);
        $foundDate = Carbon::parse($found->event_date);
        if ($foundDate->greaterThanOrEqualTo($lostDate)) {
            $diffDays = $lostDate->diffInDays($foundDate);
            if ($diffDays <= 7) {
                $score += 5.0;
                $matchingAttributes[] = 'Found within 7 days of disappearance';
            } elseif ($diffDays <= 30) {
                $score += 3.0;
                $matchingAttributes[] = 'Found within 1 month';
            }
        }

        if ($score < $minimumScore) {
            return null;
        }

        return [
            'id' => "m_{$lost->id}_{$found->id}",
            'confidence_score' => round($score, 1),
            'matching_attributes' => $matchingAttributes,
            'differences' => $differences,
            'lost_pet' => $lost,
            'found_pet' => $found,
        ];
    }
}
