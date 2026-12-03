<?php

namespace Tests\Feature;

use App\Models\Announcement;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AnnouncementManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_publish_and_delete_an_announcement(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);

        $response = $this->actingAs($admin)
            ->postJson('/api/admin/announcements', [
                'title' => 'Community update',
                'content' => 'A community update for pet owners.',
                'category' => 'Public Welfare',
                'priority' => 'high',
            ])
            ->assertCreated()
            ->assertJsonPath('data.priority', 'high');

        $announcementId = $response->json('data.id');

        $this->actingAs($admin)
            ->getJson('/api/admin/announcements')
            ->assertOk()
            ->assertJsonFragment(['id' => $announcementId]);

        $this->getJson('/api/announcements')
            ->assertOk()
            ->assertJsonFragment(['id' => $announcementId]);

        $this->actingAs($admin)
            ->deleteJson("/api/admin/announcements/{$announcementId}")
            ->assertOk()
            ->assertJsonPath('message', 'Announcement deleted.');

        $this->assertDatabaseMissing('announcements', ['id' => $announcementId]);
        $this->getJson('/api/announcements')
            ->assertOk()
            ->assertJsonMissing(['id' => $announcementId]);
    }

    public function test_non_admin_cannot_delete_an_announcement(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $announcement = Announcement::create([
            'title' => 'Community update',
            'content' => 'A community update for pet owners.',
            'category' => 'Public Welfare',
            'priority' => 'normal',
            'target_audience' => 'all',
            'is_published' => true,
            'published_at' => now(),
        ]);

        $this->actingAs($user)
            ->deleteJson("/api/admin/announcements/{$announcement->id}")
            ->assertForbidden();

        $this->assertDatabaseHas('announcements', ['id' => $announcement->id]);
    }
}
