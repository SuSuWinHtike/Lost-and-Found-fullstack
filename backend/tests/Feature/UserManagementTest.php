<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class UserManagementTest extends TestCase
{
    use RefreshDatabase;

    public function test_admin_can_load_and_update_users_from_the_database(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $user = User::factory()->create();
        $token = $user->createToken('test-session')->plainTextToken;

        $this->actingAs($admin)
            ->getJson('/api/users')
            ->assertOk()
            ->assertJsonCount(2, 'data');

        $this->actingAs($admin)
            ->putJson("/api/users/{$user->id}", [
                'name' => 'Updated Member',
                'phone' => '0912345678',
                'township' => 'Kamayut Township',
                'state_region' => 'Yangon Region',
            ])
            ->assertOk()
            ->assertJsonPath('user.name', 'Updated Member')
            ->assertJsonPath('user.township', 'Kamayut Township')
            ->assertJsonPath('user.state_region', 'Yangon Region');

        $this->actingAs($admin)
            ->postJson("/api/users/{$user->id}/toggle-status")
            ->assertOk()
            ->assertJsonPath('user.status', 'suspended');

        $this->assertDatabaseHas('users', [
            'id' => $user->id,
            'name' => 'Updated Member',
            'phone' => '0912345678',
            'township' => 'Kamayut Township',
            'state_region' => 'Yangon Region',
            'status' => 'suspended',
        ]);
        $this->assertDatabaseHas('notifications', [
            'user_id' => $user->id,
            'type' => 'status',
            'title' => 'Account suspended',
        ]);
        $this->app['auth']->forgetGuards();
        $this->withToken($token)
            ->getJson('/api/auth/me')
            ->assertUnauthorized();
    }

    public function test_non_admin_users_cannot_manage_user_accounts(): void
    {
        $user = User::factory()->create(['role' => 'user']);
        $target = User::factory()->create();

        $this->actingAs($user)
            ->getJson('/api/users')
            ->assertForbidden();

        $this->actingAs($user)
            ->putJson("/api/users/{$target->id}", [
                'name' => 'Unauthorized Change',
            ])
            ->assertForbidden();

        $this->actingAs($user)
            ->postJson("/api/users/{$target->id}/toggle-status")
            ->assertForbidden();
    }

    public function test_admin_cannot_suspend_another_admin_or_their_own_account(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $anotherAdmin = User::factory()->create(['role' => 'admin']);

        $this->actingAs($admin)
            ->postJson("/api/users/{$anotherAdmin->id}/toggle-status")
            ->assertUnprocessable();

        $this->actingAs($admin)
            ->postJson("/api/users/{$admin->id}/toggle-status")
            ->assertUnprocessable();

        $this->assertDatabaseHas('users', [
            'id' => $admin->id,
            'status' => 'active',
        ]);
        $this->assertDatabaseHas('users', [
            'id' => $anotherAdmin->id,
            'status' => 'active',
        ]);
    }

    public function test_admin_can_suspend_ban_and_reactivate_a_user_with_audit_records(): void
    {
        $admin = User::factory()->create(['role' => 'admin']);
        $user = User::factory()->create();

        $this->actingAs($admin)
            ->postJson("/api/admin/users/{$user->id}/moderate", [
                'action' => 'suspend',
                'suspension_days' => 5,
            ])
            ->assertOk()
            ->assertJsonPath('user.status', 'suspended');
        $this->assertNotNull($user->fresh()->suspended_until);
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'target_user_id' => $user->id,
            'action' => 'suspend_user',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/users/{$user->id}/moderate", ['action' => 'ban'])
            ->assertOk()
            ->assertJsonPath('user.status', 'banned');
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'target_user_id' => $user->id,
            'action' => 'ban_user',
        ]);

        $this->actingAs($admin)
            ->postJson("/api/admin/users/{$user->id}/moderate", ['action' => 'reactivate'])
            ->assertOk()
            ->assertJsonPath('user.status', 'active');
        $this->assertDatabaseHas('admin_actions', [
            'admin_id' => $admin->id,
            'target_user_id' => $user->id,
            'action' => 'reactivate_user',
        ]);
    }
}
