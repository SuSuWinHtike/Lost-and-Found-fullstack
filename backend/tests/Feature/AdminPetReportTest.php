<?php

namespace Tests\Feature;

use App\Models\CityTownship;
use App\Models\Complaint;
use App\Models\PetCategory;
use App\Models\PetImage;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AdminPetReportTest extends TestCase
{
    use RefreshDatabase;

    public function test_new_reports_are_pending_and_visible_only_to_their_owner_until_approved(): void
    {
        $reporter = User::factory()->create();
        $category = PetCategory::firstOrCreate(
            ['name' => 'Dog'],
            ['slug' => 'dog'],
        );
        $region = StateRegion::firstOrCreate(['name' => 'Yangon Region']);
        $township = CityTownship::firstOrCreate([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        $createdResponse = $this->actingAs($reporter)
            ->postJson('/api/pet-reports', [
                'type' => 'lost',
                'category_id' => $category->id,
                'pet_name' => 'New Pet',
                'gender' => 'unknown',
                'event_date' => now()->toDateString(),
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'contact_name' => $reporter->name,
                'contact_phone' => '0912345678',
            ])
            ->assertCreated()
            ->assertJsonPath('data.status', 'pending');

        $pendingReportId = $createdResponse->json('data.id');
        $approvedReport = $this->createReport($reporter, 'found', 'approved');
        $rejectedReport = $this->createReport($reporter, 'lost', 'rejected');

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/pet-reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $approvedReport->id)
            ->assertJsonPath('data.0.status', 'approved');

        $this->actingAs($reporter)
            ->getJson('/api/pet-reports')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $pendingReportId, 'status' => 'pending']);

        $this->actingAs(User::factory()->create())
            ->getJson('/api/pet-reports')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.id', $approvedReport->id);

        $this->getJson("/api/pet-reports/{$pendingReportId}")->assertNotFound();
        $this->getJson("/api/pet-reports/{$rejectedReport->id}")->assertNotFound();

        $this->actingAs($reporter)
            ->getJson("/api/pet-reports/{$pendingReportId}")
            ->assertOk()
            ->assertJsonPath('data.status', 'pending');

        $this->actingAs($reporter)
            ->getJson('/api/my-reports')
            ->assertOk()
            ->assertJsonCount(3, 'data')
            ->assertJsonFragment(['id' => $pendingReportId, 'status' => 'pending'])
            ->assertJsonFragment(['id' => $rejectedReport->id, 'status' => 'rejected']);
    }

    public function test_admin_can_list_all_report_statuses_and_moderate_reports(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $reporter = User::factory()->create();
        $pendingReport = $this->createReport($reporter, 'lost', 'pending');
        $rejectedReport = $this->createReport($reporter, 'lost', 'rejected');
        $this->createReport($reporter, 'found', 'approved');

        $this->actingAs($admin)
            ->getJson('/api/admin/pet-reports?type=lost')
            ->assertOk()
            ->assertJsonCount(2, 'data')
            ->assertJsonFragment(['id' => $pendingReport->id, 'status' => 'pending'])
            ->assertJsonFragment(['id' => $rejectedReport->id, 'status' => 'rejected']);

        $this->actingAs($admin)
            ->patchJson("/api/admin/pet-reports/{$pendingReport->id}/status", ['status' => 'approved'])
            ->assertOk()
            ->assertJsonPath('data.status', 'approved');

        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'status',
            'title' => 'Pet report approved',
            'is_read' => false,
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/pet-reports/{$pendingReport->id}/status", ['status' => 'approved'])
            ->assertOk();
        $this->assertDatabaseCount('notifications', 1);

        $complaint = Complaint::create([
            'user_id' => User::factory()->create()->id,
            'reported_user_id' => $reporter->id,
            'pet_report_id' => $rejectedReport->id,
            'subject' => 'Spam or misleading information',
            'description' => 'This listing has misleading details.',
        ]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/pet-reports/{$rejectedReport->id}")
            ->assertOk();

        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'status',
            'title' => 'Pet listing removed',
        ]);
        $this->assertDatabaseHas('pet_reports', [
            'id' => $pendingReport->id,
            'status' => 'approved',
        ]);
        $this->assertSoftDeleted('pet_reports', ['id' => $rejectedReport->id]);
        $this->assertDatabaseHas('complaints', [
            'id' => $complaint->id,
            'pet_report_id' => $rejectedReport->id,
            'reported_user_id' => $reporter->id,
        ]);
    }

    public function test_admin_can_hide_restore_and_remove_a_listing_with_audit_records(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $owner = User::factory()->create();
        $report = $this->createReport($owner, 'lost', 'approved');

        $this->actingAs($admin)
            ->getJson('/api/admin/pet-reports?type=lost')
            ->assertOk()
            ->assertJsonFragment(['id' => $report->id]);

        $this->actingAs($admin)
            ->postJson("/api/admin/pet-reports/{$report->id}/actions", ['action' => 'hide_post'])
            ->assertOk()
            ->assertJsonPath('data.is_hidden', true);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'pet_report_id' => $report->id,
            'action' => 'hide_post',
        ]);
        $this->app['auth']->forgetGuards();
        $this->getJson('/api/pet-reports')
            ->assertOk()
            ->assertJsonMissing(['id' => $report->id]);

        $this->actingAs($admin)
            ->postJson("/api/admin/pet-reports/{$report->id}/actions", ['action' => 'restore_post'])
            ->assertOk()
            ->assertJsonPath('data.is_hidden', false);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'pet_report_id' => $report->id,
            'action' => 'restore_post',
        ]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/pet-reports/{$report->id}")
            ->assertOk();
        $this->assertSoftDeleted('pet_reports', ['id' => $report->id]);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'pet_report_id' => $report->id,
            'action' => 'remove_post',
        ]);
    }

    public function test_non_admin_users_cannot_access_admin_report_endpoints(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $report = $this->createReport($user, 'lost', 'pending');

        $this->actingAs($user)
            ->getJson('/api/admin/pet-reports?type=lost')
            ->assertForbidden();

        $this->actingAs($user)
            ->patchJson("/api/admin/pet-reports/{$report->id}/status", ['status' => 'approved'])
            ->assertForbidden();

        $this->actingAs($user)
            ->deleteJson("/api/admin/pet-reports/{$report->id}")
            ->assertForbidden();
    }

    public function test_report_owner_can_remove_saved_photos_and_clear_optional_fields_when_editing(): void
    {
        $owner = User::factory()->create();
        $report = $this->createReport($owner, 'found', 'pending');
        $report->update([
            'secondary_color' => 'White chest',
            'collar_description' => 'Red collar',
            'microchip_id' => 'CHIP-123',
            'physical_condition' => 'Limping',
            'safe_holding_location' => 'Local clinic',
        ]);
        $retainedImage = PetImage::create([
            'pet_report_id' => $report->id,
            'image_path' => 'https://example.test/keep.jpg',
        ]);
        $removedImage = PetImage::create([
            'pet_report_id' => $report->id,
            'image_path' => 'https://example.test/remove.jpg',
        ]);

        $this->actingAs($owner)
            ->putJson("/api/my-reports/{$report->id}", [
                'keep_image_ids' => json_encode([$retainedImage->id]),
                'secondary_color' => null,
                'collar_description' => null,
                'microchip_id' => null,
                'physical_condition' => null,
                'safe_holding_location' => null,
            ])
            ->assertOk();

        $this->assertDatabaseHas('pet_images', ['id' => $retainedImage->id]);
        $this->assertDatabaseMissing('pet_images', ['id' => $removedImage->id]);
        $this->assertDatabaseHas('pet_reports', [
            'id' => $report->id,
            'secondary_color' => null,
            'collar_description' => null,
            'microchip_id' => null,
            'physical_condition' => null,
            'safe_holding_location' => null,
        ]);
    }

    private function createReport(User $user, string $type, string $status): PetReport
    {
        $category = PetCategory::firstOrCreate(
            ['name' => 'Dog'],
            ['slug' => 'dog'],
        );
        $region = StateRegion::firstOrCreate(['name' => 'Yangon Region']);
        $township = CityTownship::firstOrCreate([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        return PetReport::create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'type' => $type,
            'pet_name' => ucfirst($type).' Pet',
            'event_date' => now()->toDateString(),
            'state_region_id' => $region->id,
            'township_id' => $township->id,
            'contact_name' => $user->name,
            'contact_phone' => '0912345678',
            'status' => $status,
        ]);
    }
}
