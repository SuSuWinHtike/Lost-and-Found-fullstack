<?php

namespace App\Http\Middleware;

use App\Models\PlatformSetting;
use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsurePlatformAvailable
{
    public function handle(Request $request, Closure $next): Response
    {
        $allowedDuringMaintenance = [
            'api/system/status',
            'api/auth/login',
            'api/auth/forgot-password',
        ];

        if (
            ! PlatformSetting::current()->maintenance_mode
            || in_array($request->path(), $allowedDuringMaintenance, true)
            || $request->user('sanctum')?->isAdmin()
        ) {
            return $next($request);
        }

        return response()->json([
            'status' => 'error',
            'message' => 'The platform is temporarily unavailable for maintenance.',
        ], 503);
    }
}
