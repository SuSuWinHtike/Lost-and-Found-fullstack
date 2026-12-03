<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\CityTownship;
use App\Models\PetCategory;
use App\Models\PetReport;
use App\Models\Sighting;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPlatformManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_found_owner_receives_reverse_matches_against_lost_reports(): void
    {
        $finder = User::factory()->create();
        $lostOwner = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        foreach ([[$finder, 'found'], [$lostOwner, 'lost']] as [$user, $type]) {
            PetReport::create([
                'user_id' => $user->id,
                'category_id' => $category->id,
                'type' => $type,
                'pet_name' => ucfirst($type).' Dog',
                'gender' => 'unknown',
                'event_date' => now()->toDateString(),
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'contact_name' => $user->name,
                'contact_phone' => '0912345678',
                'status' => 'approved',
            ]);
        }

        $this->actingAs($finder)
            ->getJson('/api/matches')
            ->assertOk()
            ->assertJsonPath('has_user_found_reports', true)
            ->assertJsonCount(1, 'data');
    }

    public function test_admin_can_publish_and_delete_public_announcements(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)
            ->postJson('/api/admin/announcements', [
                'title' => 'Community Clinic',
                'content' => 'Free vaccination this weekend.',
                'category' => 'Community Event',
                'priority' => 'high',
            ])
            ->assertCreated()
            ->assertJsonPath('data.is_published', true)
            ->assertJsonPath('data.category', 'Community Event');

        $announcementId = $response->json('data.id');

        $this->getJson('/api/announcements')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.title', 'Community Clinic');

        $this->actingAs($admin)->deleteJson("/api/admin/announcements/{$announcementId}")->assertOk();
        $this->getJson('/api/announcements')->assertOk()->assertJsonCount(0, 'data');
    }

    public function test_admin_can_manage_locations_without_cascading_report_deletion(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $regionResponse = $this->actingAs($admin)
            ->postJson('/api/admin/locations/regions', ['name' => 'Test Region'])
            ->assertCreated();
        $regionId = $regionResponse->json('data.id');

        $townshipResponse = $this->postJson('/api/admin/locations/townships', [
            'state_region_id' => $regionId,
            'name' => 'Test Township',
        ])->assertCreated();
        $townshipId = $townshipResponse->json('data.id');

        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $reporter = User::factory()->create();
        $report = PetReport::create([
            'user_id' => $reporter->id,
            'category_id' => $category->id,
            'type' => 'lost',
            'event_date' => now()->toDateString(),
            'state_region_id' => $regionId,
            'township_id' => $townshipId,
            'contact_name' => $reporter->name,
            'contact_phone' => '0912345678',
            'status' => 'pending',
        ]);

        $duplicateRegion = StateRegion::create(['name' => 'Existing Region']);
        CityTownship::create([
            'state_region_id' => $regionId,
            'name' => 'Existing Township',
        ]);
        $this->putJson("/api/admin/locations/regions/{$regionId}", ['name' => $duplicateRegion->name])
            ->assertUnprocessable();
        $this->putJson("/api/admin/locations/townships/{$townshipId}", ['name' => 'Existing Township'])
            ->assertUnprocessable();

        $this->putJson("/api/admin/locations/regions/{$regionId}", ['name' => 'Updated Test Region'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Test Region');
        $this->putJson("/api/admin/locations/townships/{$townshipId}", ['name' => 'Updated Test Township'])
            ->assertOk()
            ->assertJsonPath('data.name', 'Updated Test Township');
        $this->assertDatabaseHas('pet_reports', [
            'id' => $report->id,
            'state_region_id' => $regionId,
            'township_id' => $townshipId,
        ]);

        $this->deleteJson("/api/admin/locations/townships/{$townshipId}")
            ->assertUnprocessable();
        $this->deleteJson("/api/admin/locations/regions/{$regionId}")
            ->assertUnprocessable();

        $this->assertDatabaseHas('pet_reports', ['id' => $report->id]);
        $this->assertDatabaseHas('cities_townships', ['id' => $townshipId]);

        $unusedTownship = CityTownship::create([
            'state_region_id' => $regionId,
            'name' => 'Unused Township',
        ]);
        $this->deleteJson("/api/admin/locations/townships/{$unusedTownship->id}")
            ->assertOk();

        $this->assertDatabaseHas('states_regions', ['id' => $regionId]);
        $this->assertDatabaseMissing('cities_townships', ['id' => $unusedTownship->id]);
    }

    public function test_admin_cannot_delete_locations_used_by_sightings(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $reporter = User::factory()->create();
        $witness = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $reportRegion = StateRegion::create(['name' => 'Report Region']);
        $reportTownship = CityTownship::create([
            'state_region_id' => $reportRegion->id,
            'name' => 'Report Township',
        ]);
        $sightingRegion = StateRegion::create(['name' => 'Sighting Region']);
        $sightingTownship = CityTownship::create([
            'state_region_id' => $sightingRegion->id,
            'name' => 'Sighting Township',
        ]);
        $report = PetReport::create([
            'user_id' => $reporter->id,
            'category_id' => $category->id,
            'type' => 'lost',
            'event_date' => now()->toDateString(),
            'state_region_id' => $reportRegion->id,
            'township_id' => $reportTownship->id,
            'contact_name' => $reporter->name,
            'contact_phone' => '0912345678',
            'status' => 'approved',
        ]);
        Sighting::create([
            'pet_report_id' => $report->id,
            'user_id' => $witness->id,
            'state_region_id' => $sightingRegion->id,
            'township_id' => $sightingTownship->id,
            'sighting_date' => now()->toDateString(),
            'location_details' => 'Near the market',
            'status' => 'approved',
        ]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/locations/townships/{$sightingTownship->id}")
            ->assertUnprocessable();
        $this->deleteJson("/api/admin/locations/regions/{$sightingRegion->id}")
            ->assertUnprocessable();

        $this->assertDatabaseHas('sightings', ['pet_report_id' => $report->id]);
        $this->assertDatabaseHas('states_regions', ['id' => $sightingRegion->id]);
        $this->assertDatabaseHas('cities_townships', ['id' => $sightingTownship->id]);
    }

    public function test_admin_taxonomy_changes_are_available_to_report_forms(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $categoryResponse = $this->actingAs($admin)
            ->postJson('/api/admin/pet-categories', ['name' => 'Bird'])
            ->assertCreated();
        $categoryId = $categoryResponse->json('data.id');

        $breedResponse = $this->postJson('/api/admin/breeds', [
            'category_id' => $categoryId,
            'name' => 'Sparrow',
        ])->assertCreated();
        $breedId = $breedResponse->json('data.id');

        $colorResponse = $this->postJson('/api/admin/colors', [
            'name' => 'Sky Blue',
            'hex_code' => '#87CEEB',
        ])->assertCreated();
        $colorId = $colorResponse->json('data.id');

        $this->getJson('/api/admin/taxonomies')
            ->assertOk()
            ->assertJsonPath('data.categories.0.name', 'Bird')
            ->assertJsonPath('data.categories.0.breeds.0.name', 'Sparrow')
            ->assertJsonPath('data.colors.0.name', 'Sky Blue');
        $this->getJson('/api/categories')
            ->assertOk()
            ->assertJsonPath('data.0.name', 'Bird')
            ->assertJsonPath('data.0.breeds.0.name', 'Sparrow');
        $this->getJson('/api/colors')
            ->assertOk()
            ->assertJsonPath('data.0.hex_code', '#87CEEB');

        $this->deleteJson("/api/admin/breeds/{$breedId}")->assertOk();
        $this->deleteJson("/api/admin/colors/{$colorId}")->assertOk();
        $this->getJson('/api/admin/taxonomies')
            ->assertOk()
            ->assertJsonCount(0, 'data.categories.0.breeds')
            ->assertJsonCount(0, 'data.colors');
    }

    public function test_admin_settings_persist_matching_threshold_and_profile(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->getJson('/api/admin/settings')
            ->assertOk()
            ->assertJsonPath('data.matching_threshold', 50);

        $this->putJson('/api/admin/settings', [
            'name' => 'Updated Administrator',
            'email' => 'updated-admin@example.com',
            'phone' => '0912345678',
            'matching_threshold' => 80,
            'maintenance_mode' => false,
            'notify_admins_on_new_reports' => true,
        ])->assertOk()
            ->assertJsonPath('data.matching_threshold', 80)
            ->assertJsonPath('user.name', 'Updated Administrator');

        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
            'name' => 'Updated Administrator',
            'email' => 'updated-admin@example.com',
        ]);
        $this->assertDatabaseHas('platform_settings', [
            'id' => 1,
            'matching_threshold' => 80,
        ]);
    }

    public function test_saved_match_threshold_filters_possible_matches(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $owner = User::factory()->create();
        $finder = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        foreach ([[$owner, 'lost', 'pending'], [$finder, 'found', 'approved']] as [$user, $type, $status]) {
            PetReport::create([
                'user_id' => $user->id,
                'category_id' => $category->id,
                'type' => $type,
                'pet_name' => ucfirst($type).' Dog',
                'gender' => 'unknown',
                'event_date' => now()->toDateString(),
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'contact_name' => $user->name,
                'contact_phone' => '0912345678',
                'status' => $status,
            ]);
        }

        $this->actingAs($owner)
            ->getJson('/api/matches')
            ->assertOk()
            ->assertJsonPath('minimum_match_score', 50)
            ->assertJsonCount(1, 'data');

        $this->actingAs($admin)
            ->putJson('/api/admin/settings', [
                'name' => $admin->name,
                'email' => $admin->email,
                'phone' => '0912345678',
                'matching_threshold' => 80,
                'maintenance_mode' => false,
                'notify_admins_on_new_reports' => true,
            ])
            ->assertOk();

        $this->actingAs($owner)
            ->getJson('/api/matches')
            ->assertOk()
            ->assertJsonPath('minimum_match_score', 80)
            ->assertJsonCount(0, 'data');
    }

    public function test_maintenance_mode_blocks_public_api_but_allows_admins_and_status_checks(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $this->actingAs($admin)
            ->putJson('/api/admin/settings', [
                'name' => $admin->name,
                'email' => $admin->email,
                'phone' => '0912345678',
                'matching_threshold' => 50,
                'maintenance_mode' => true,
                'notify_admins_on_new_reports' => true,
            ])
            ->assertOk();

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/system/status')
            ->assertOk()
            ->assertJsonPath('data.maintenance_mode', true);
        $this->getJson('/api/pet-reports')->assertStatus(503);

        $this->actingAs($admin)
            ->getJson('/api/admin/settings')
            ->assertOk()
            ->assertJsonPath('data.maintenance_mode', true);
    }

    public function test_new_report_sends_admin_in_app_notifications_when_enabled(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $reporter = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        $this->actingAs($reporter)
            ->postJson('/api/pet-reports', [
                'type' => 'lost',
                'category_id' => $category->id,
                'pet_name' => 'Milo',
                'gender' => 'unknown',
                'event_date' => now()->toDateString(),
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'contact_name' => $reporter->name,
                'contact_phone' => '0912345678',
            ])
            ->assertCreated();

        $this->assertDatabaseHas('notifications', [
            'user_id' => $admin->id,
            'type' => 'report',
            'title' => 'New pet report needs review',
            'is_read' => false,
        ]);
    }

    public function test_admin_report_notification_setting_takes_effect_immediately(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $reporter = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);
        $settings = [
            'name' => $admin->name,
            'email' => $admin->email,
            'phone' => '0912345678',
            'matching_threshold' => 50,
            'maintenance_mode' => false,
        ];

        $this->actingAs($admin)
            ->putJson('/api/admin/settings', $settings + ['notify_admins_on_new_reports' => false])
            ->assertOk();

        $submitReport = function (string $petName) use ($reporter, $category, $region, $township) {
            return $this->actingAs($reporter)->postJson('/api/pet-reports', [
                'type' => 'lost',
                'category_id' => $category->id,
                'pet_name' => $petName,
                'gender' => 'unknown',
                'event_date' => now()->toDateString(),
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'contact_name' => $reporter->name,
                'contact_phone' => '0912345678',
            ])->assertCreated();
        };

        $submitReport('Milo');
        $this->assertDatabaseMissing('notifications', [
            'user_id' => $admin->id,
            'type' => 'report',
            'title' => 'New pet report needs review',
        ]);

        $this->actingAs($admin)
            ->putJson('/api/admin/settings', $settings + ['notify_admins_on_new_reports' => true])
            ->assertOk();

        $submitReport('Luna');
        $this->assertDatabaseHas('notifications', [
            'user_id' => $admin->id,
            'type' => 'report',
            'title' => 'New pet report needs review',
            'is_read' => false,
        ]);
    }
}
