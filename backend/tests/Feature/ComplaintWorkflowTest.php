<?php

namespace Tests\Feature;

use App\Models\CityTownship;
use App\Models\Complaint;
use App\Models\PetCategory;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Tests\TestCase;

class ComplaintWorkflowTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_submit_a_complaint_about_another_users_pet_report(): void
    {
        $reporter = User::factory()->create();
        $owner = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $report = $this->createReport($owner);

        $complaintResponse = $this->actingAs($reporter)
            ->postJson('/api/complaints', [
                'pet_report_id' => $report->id,
                'subject' => 'Fraud or scam',
                'description' => 'This listing contains suspicious payment instructions.',
            ])
            ->assertCreated()
            ->assertJsonPath('data.user_id', $reporter->id)
            ->assertJsonPath('data.reported_user_id', $owner->id)
            ->assertJsonPath('data.pet_report_id', $report->id)
            ->assertJsonPath('data.status', 'pending');

        $this->assertDatabaseHas('complaints', [
            'user_id' => $reporter->id,
            'reported_user_id' => $owner->id,
            'pet_report_id' => $report->id,
            'status' => 'pending',
        ]);
        $complaintId = $complaintResponse->json('data.id');

        $this->assertDatabaseCount('notifications', 2);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'complaint',
            'title' => 'Complaint received',
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $admin->id,
            'type' => 'complaint',
            'title' => 'New complaint needs review',
            'action_url' => '/admin/complaints',
        ]);
        $this->assertDatabaseMissing('notifications', [
            'user_id' => $owner->id,
            'type' => 'complaint',
        ]);

        $this->assertDatabaseHas('complaints', [
            'id' => $complaintId,
            'status' => 'pending',
        ]);
    }

    public function test_users_cannot_complain_about_their_own_post(): void
    {
        $owner = User::factory()->create();
        $report = $this->createReport($owner);

        $this->actingAs($owner)
            ->postJson('/api/complaints', [
                'pet_report_id' => $report->id,
                'subject' => 'Other',
                'description' => 'I want to report my own listing.',
            ])
            ->assertUnprocessable()
            ->assertJsonPath('message', 'You cannot report your own pet listing.');
    }

    public function test_admin_can_review_and_resolve_complaints_but_non_admin_cannot(): void
    {
        $reporter = User::factory()->create();
        $owner = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $report = $this->createReport($owner);
        $complaint = Complaint::create([
            'user_id' => $reporter->id,
            'reported_user_id' => $owner->id,
            'pet_report_id' => $report->id,
            'subject' => 'Spam or misleading information',
            'description' => 'This report has misleading details.',
        ]);

        $this->actingAs($admin)
            ->getJson('/api/admin/complaints')
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.reported_user.id', $owner->id)
            ->assertJsonPath('data.0.pet_report.user.id', $owner->id);

        $this->actingAs($admin)
            ->patchJson("/api/admin/complaints/{$complaint->id}", [
                'status' => 'in_review',
                'admin_notes' => 'Review started.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'in_review');

        $this->assertDatabaseCount('notifications', 2);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'complaint',
            'title' => 'Complaint under review',
            'message' => "Your complaint about pet post #{$report->id} is now being investigated.",
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $owner->id,
            'type' => 'complaint',
            'title' => 'Complaint under review',
            'message' => "A complaint about your pet post #{$report->id} is now being investigated.",
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/complaints/{$complaint->id}", [
                'status' => 'resolved',
                'admin_notes' => 'The listing was reviewed and corrected.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'resolved');

        $this->assertDatabaseHas('pet_reports', [
            'id' => $report->id,
            'deleted_at' => null,
        ]);
        $this->assertDatabaseHas('users', [
            'id' => $owner->id,
            'status' => 'active',
        ]);

        $this->assertDatabaseCount('notifications', 4);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'complaint',
            'title' => 'Complaint review completed',
            'message' => "Your complaint about pet post #{$report->id} has been resolved.",
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $owner->id,
            'type' => 'complaint',
            'title' => 'Complaint review completed',
            'message' => "A complaint about your pet post #{$report->id} has been resolved.",
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/complaints/{$complaint->id}", [
                'status' => 'resolved',
                'admin_notes' => 'Resolution note updated.',
            ])
            ->assertOk();
        $this->assertDatabaseCount('notifications', 4);

        $dismissedComplaint = Complaint::create([
            'user_id' => $reporter->id,
            'reported_user_id' => $owner->id,
            'pet_report_id' => $report->id,
            'subject' => 'Spam or misleading information',
            'description' => 'This listing contains misleading details.',
        ]);

        $this->actingAs($admin)
            ->patchJson("/api/admin/complaints/{$dismissedComplaint->id}", [
                'status' => 'dismissed',
                'admin_notes' => 'The evidence did not support the complaint.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'dismissed');

        $this->assertDatabaseCount('notifications', 6);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'type' => 'complaint',
            'title' => 'Complaint dismissed',
            'message' => "Your complaint about pet post #{$report->id} has been dismissed.",
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $owner->id,
            'type' => 'complaint',
            'title' => 'Complaint dismissed',
            'message' => "A complaint about your pet post #{$report->id} has been dismissed.",
        ]);

        $this->actingAs($reporter)
            ->getJson('/api/admin/complaints')
            ->assertForbidden();

        $this->actingAs($reporter)
            ->patchJson("/api/admin/complaints/{$complaint->id}", [
                'status' => 'resolved',
                'admin_notes' => 'Unauthorized update.',
            ])
            ->assertForbidden();
    }

    public function test_admin_can_filter_reports_request_information_and_apply_audited_actions(): void
    {
        Storage::fake('local');
        $reporter = User::factory()->create();
        $owner = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $post = $this->createReport($owner);

        $response = $this->actingAs($reporter)
            ->postJson('/api/complaints', [
                'pet_report_id' => $post->id,
                'subject' => 'Fake Pet Post',
                'description' => 'This listing has evidence of being fake.',
                'evidence' => [UploadedFile::fake()->create('screenshot.png', 20, 'image/png')],
            ])
            ->assertCreated()
            ->assertJsonMissingPath('data.evidence.0.storage_path');
        $complaintId = $response->json('data.id');

        $this->actingAs($admin)
            ->getJson('/api/admin/complaints?status=pending&category=Fake%20Pet%20Post&search='.$owner->name)
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.pet_report.post_report_count', 1)
            ->assertJsonPath('data.0.reported_user.reported_user_report_count', 1)
            ->assertJsonPath('summary.total', 1);

        $evidence = $response->json('data.evidence.0');
        $this->assertNotEmpty($evidence);
        $this->actingAs($admin)
            ->get('/api/admin/complaint-evidence/'.$evidence['id'])
            ->assertOk();
        $this->actingAs($reporter)
            ->getJson('/api/admin/complaint-evidence/'.$evidence['id'])
            ->assertForbidden();

        $this->actingAs($admin)
            ->patchJson("/api/admin/complaints/{$complaintId}", [
                'status' => 'need_more_information',
                'request_message' => 'Please provide a screenshot showing the original source.',
                'admin_notes' => 'Image source needs verification.',
            ])
            ->assertOk()
            ->assertJsonPath('data.status', 'need_more_information');

        $this->assertDatabaseHas('notifications', [
            'user_id' => $reporter->id,
            'title' => 'More information requested',
            'message' => 'Please provide a screenshot showing the original source.',
        ]);
        $this->assertDatabaseHas('admin_actions', [
            'complaint_id' => $complaintId,
            'admin_id' => $admin->id,
            'action' => 'status_need_more_information',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaintId}/actions", ['action' => 'warn_user'])
            ->assertOk()
            ->assertJsonPath('message', 'Warning sent to the reported user.');
        $this->assertDatabaseHas('notifications', [
            'user_id' => $owner->id,
            'title' => 'Account warning',
            'action_url' => "/user/warnings/{$complaintId}",
        ]);
        $this->actingAs($owner)
            ->getJson("/api/user/warnings/{$complaintId}")
            ->assertOk()
            ->assertJsonPath('data.complaint.subject', 'Fake Pet Post')
            ->assertJsonPath('data.pet_report.id', $post->id)
            ->assertJsonMissingPath('data.complaint.admin_notes');
        $this->actingAs($reporter)
            ->getJson("/api/user/warnings/{$complaintId}")
            ->assertNotFound();
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'status' => 'active']);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $owner->id,
            'title' => 'Account warning',
        ]);
        $this->assertDatabaseHas('admin_actions', [
            'complaint_id' => $complaintId,
            'admin_id' => $admin->id,
            'action' => 'warn_user',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaintId}/actions", [
                'action' => 'hide_post',
                'notes' => 'Post contains mismatched pet photos.',
            ])
            ->assertOk()
            ->assertJsonPath('message', 'Pet post hidden from public listings.');

        $this->assertDatabaseHas('pet_reports', ['id' => $post->id, 'is_hidden' => true]);
        $this->assertDatabaseHas('admin_actions', [
            'complaint_id' => $complaintId,
            'admin_id' => $admin->id,
            'action' => 'hide_post',
        ]);

        $this->app['auth']->forgetGuards();
        $this->getJson('/api/pet-reports')->assertJsonMissing(['id' => $post->id]);
        $this->actingAs($admin)->getJson("/api/pet-reports/{$post->id}")->assertOk();

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaintId}/actions", ['action' => 'restore_post'])
            ->assertOk()
            ->assertJsonPath('message', 'Pet post restored to public listings.');
        $this->assertDatabaseHas('pet_reports', ['id' => $post->id, 'is_hidden' => false, 'deleted_at' => null]);

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaintId}/actions", ['action' => 'remove_post'])
            ->assertOk()
            ->assertJsonPath('message', 'Pet post removed from public listings.');
        $this->assertSoftDeleted('pet_reports', ['id' => $post->id]);
        $this->assertDatabaseHas('admin_actions', [
            'complaint_id' => $complaintId,
            'admin_id' => $admin->id,
            'action' => 'remove_post',
        ]);
    }

    public function test_temporary_suspension_has_a_finite_expiry_and_bans_are_supported(): void
    {
        $reporter = User::factory()->create();
        $owner = User::factory()->create();
        $admin = User::factory()->create(['role' => 'admin']);
        $post = $this->createReport($owner);
        $complaint = Complaint::create([
            'user_id' => $reporter->id,
            'reported_user_id' => $owner->id,
            'pet_report_id' => $post->id,
            'subject' => 'Scam / Fraud',
            'description' => 'The listing asks for suspicious payment.',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaint->id}/actions", [
                'action' => 'suspend_user',
                'suspension_days' => 3,
            ])
            ->assertOk();
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'status' => 'suspended']);
        $this->assertNotNull($owner->fresh()->suspended_until);

        $this->actingAs($admin)
            ->postJson("/api/admin/complaints/{$complaint->id}/actions", ['action' => 'ban_user'])
            ->assertOk();
        $this->assertDatabaseHas('users', ['id' => $owner->id, 'status' => 'banned', 'suspended_until' => null]);
    }

    private function createReport(User $owner): PetReport
    {
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        return PetReport::create([
            'user_id' => $owner->id,
            'category_id' => $category->id,
            'type' => 'lost',
            'pet_name' => 'Milo',
            'event_date' => now()->toDateString(),
            'state_region_id' => $region->id,
            'township_id' => $township->id,
            'contact_name' => $owner->name,
            'contact_phone' => '0912345678',
            'status' => 'approved',
        ]);
    }
}