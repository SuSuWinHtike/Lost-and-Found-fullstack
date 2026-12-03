<?php

use App\Http\Controllers\Api\AdminController;
use App\Http\Controllers\Api\AdminDashboardController;
use App\Http\Controllers\Api\AdminLocationController;
use App\Http\Controllers\Api\AdminPetReportController;
use App\Http\Controllers\Api\AdminSettingsController;
use App\Http\Controllers\Api\AdminTaxonomyController;
use App\Http\Controllers\Api\AnnouncementController;
use App\Http\Controllers\Api\AuthController;
use App\Http\Controllers\Api\ComplaintController;
use App\Http\Controllers\Api\MatchController;
use App\Http\Controllers\Api\MessageController;
use App\Http\Controllers\Api\MetadataController;
use App\Http\Controllers\Api\MyReportController;
use App\Http\Controllers\Api\NotificationController;
use App\Http\Controllers\Api\PetReportController;
use App\Http\Controllers\Api\SightingController;
use App\Http\Controllers\Api\UserProfileController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| Public Routes
|--------------------------------------------------------------------------
*/
Route::get('/locations', [MetadataController::class, 'locations']);
Route::get('/categories', [MetadataController::class, 'categories']);
Route::get('/colors', [MetadataController::class, 'colors']);

Route::get('/pet-reports', [PetReportController::class, 'index']);
Route::get('/pet-reports/{id}', [PetReportController::class, 'show']);
Route::get('/sightings', [SightingController::class, 'index']);
Route::get('/system/status', [AdminSettingsController::class, 'status']);
Route::get('/announcements', [AnnouncementController::class, 'publicIndex']);

/*
|--------------------------------------------------------------------------
| Authentication Routes
|--------------------------------------------------------------------------
*/
Route::prefix('auth')->group(function () {
    Route::post('/register', [AuthController::class, 'register']);
    Route::post('/login', [AuthController::class, 'login']);
    Route::post('/forgot-password', [AuthController::class, 'forgotPassword']);
});

/*
|--------------------------------------------------------------------------
| Authenticated User Routes (Sanctum Protected)
|--------------------------------------------------------------------------
*/
Route::middleware('auth:sanctum')->group(function () {
    // Auth session
    Route::get('/auth/me', [AuthController::class, 'me']);
    Route::post('/auth/logout', [AuthController::class, 'logout']);

    // Pet Reports operations
    Route::post('/pet-reports', [PetReportController::class, 'store']);
    Route::post('/pet-reports/{id}/favorite', [PetReportController::class, 'toggleFavorite']);
    Route::get('/favorites', [PetReportController::class, 'favorites']);

    // My Submitted Reports
    Route::prefix('my-reports')->group(function () {
        Route::get('/', [MyReportController::class, 'index']);
        Route::put('/{id}', [MyReportController::class, 'update']);
        Route::delete('/{id}', [MyReportController::class, 'destroy']);
        Route::post('/{id}/reunited', [MyReportController::class, 'markReunited']);
    });

    // Possible Matches Engine
    Route::get('/matches', [MatchController::class, 'index']);

    // Community Sightings
    Route::post('/sightings', [SightingController::class, 'store']);

    // Complaints
    Route::post('/complaints', [ComplaintController::class, 'store']);
    Route::get('/user/warnings/{id}', [ComplaintController::class, 'warningDetails']);

    // Direct Messaging
    Route::get('/conversations', [MessageController::class, 'conversations']);
    Route::post('/conversations/start', [MessageController::class, 'startConversation']);
    Route::get('/conversations/{id}/messages', [MessageController::class, 'messages']);
    Route::post('/conversations/{id}/messages', [MessageController::class, 'sendMessage']);
    Route::delete('/conversations/{id}', [MessageController::class, 'destroy']);

    // Notifications
    Route::get('/notifications', [NotificationController::class, 'index']);
    Route::post('/notifications/{id}/read', [NotificationController::class, 'markAsRead']);
    Route::post('/notifications/mark-all-read', [NotificationController::class, 'markAllAsRead']);

    // Dashboard & Profile
    Route::get('/dashboard/stats', [UserProfileController::class, 'dashboardStats']);
    Route::put('/user/profile', [UserProfileController::class, 'updateProfile']);
    Route::post('/user/change-password', [UserProfileController::class, 'changePassword']);
    Route::post('/user/avatar', [UserProfileController::class, 'updateAvatar']);

    // User Management
    Route::get('/users', [UserProfileController::class, 'users']);
    Route::put('/users/{id}', [UserProfileController::class, 'updateUser']);
    Route::get('/community/users', [UserProfileController::class, 'communityUsers']);
    Route::post('/users/{id}/toggle-status', [UserProfileController::class, 'toggleUserStatus']);

    // Admin Moderation & Actions
    Route::prefix('admin')->group(function () {
        Route::get('/dashboard-stats', [AdminDashboardController::class, 'index']);
        Route::get('/taxonomies', [AdminTaxonomyController::class, 'index']);
        Route::post('/pet-categories', [AdminTaxonomyController::class, 'storeCategory']);
        Route::post('/breeds', [AdminTaxonomyController::class, 'storeBreed']);
        Route::delete('/breeds/{id}', [AdminTaxonomyController::class, 'destroyBreed']);
        Route::post('/colors', [AdminTaxonomyController::class, 'storeColor']);
        Route::delete('/colors/{id}', [AdminTaxonomyController::class, 'destroyColor']);
        Route::get('/locations', [AdminLocationController::class, 'index']);
        Route::post('/locations/regions', [AdminLocationController::class, 'storeRegion']);
        Route::put('/locations/regions/{id}', [AdminLocationController::class, 'updateRegion']);
        Route::delete('/locations/regions/{id}', [AdminLocationController::class, 'destroyRegion']);
        Route::post('/locations/townships', [AdminLocationController::class, 'storeTownship']);
        Route::put('/locations/townships/{id}', [AdminLocationController::class, 'updateTownship']);
        Route::delete('/locations/townships/{id}', [AdminLocationController::class, 'destroyTownship']);
        Route::get('/announcements', [AnnouncementController::class, 'adminIndex']);
        Route::post('/announcements', [AnnouncementController::class, 'store']);
        Route::delete('/announcements/{id}', [AnnouncementController::class, 'destroy']);
        Route::get('/pet-reports', [AdminPetReportController::class, 'index']);
        Route::patch('/pet-reports/{id}/status', [AdminPetReportController::class, 'updateStatus']);
        Route::post('/pet-reports/{id}/actions', [AdminPetReportController::class, 'moderate']);
        Route::delete('/pet-reports/{id}', [AdminPetReportController::class, 'destroy']);
        Route::put('/pet-reports/{id}/status', [AdminController::class, 'updateReportStatus']);
        Route::put('/users/{id}/role', [AdminController::class, 'updateUserRole']);
        Route::post('/users/{id}/moderate', [UserProfileController::class, 'moderateUser']);
        Route::get('/settings', [AdminSettingsController::class, 'show']);
        Route::put('/settings', [AdminSettingsController::class, 'update']);
        Route::get('/complaints', [ComplaintController::class, 'index']);
        Route::patch('/complaints/{id}', [ComplaintController::class, 'update']);
        Route::post('/complaints/{id}/actions', [ComplaintController::class, 'moderate']);
        Route::get('/complaint-evidence/{evidenceId}', [ComplaintController::class, 'downloadEvidence']);
    });
});
