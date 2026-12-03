<?php

namespace Tests\Feature;

use App\Models\Favorite;
use App\Models\CityTownship;
use App\Models\PetCategory;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class PetReportFavoriteTest extends TestCase
{
    use RefreshDatabase;

    public function test_authenticated_user_gets_only_their_saved_report_ids(): void
    {
        $user = User::factory()->create();
        $otherUser = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $savedReport = $this->createReport($user, $category);
        $otherSavedReport = $this->createReport($otherUser, $category);

        Favorite::create(['user_id' => $user->id, 'pet_report_id' => $savedReport->id]);
        Favorite::create(['user_id' => $otherUser->id, 'pet_report_id' => $otherSavedReport->id]);

        $this->actingAs($user)
            ->getJson('/api/favorites')
            ->assertOk()
            ->assertExactJson([
                'status' => 'success',
                'data' => [$savedReport->id],
            ]);
    }

    private function createReport(User $user, PetCategory $category): PetReport
    {
        $region = StateRegion::firstOrCreate(['name' => 'Yangon Region']);
        $township = CityTownship::firstOrCreate([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);

        return PetReport::create([
            'user_id' => $user->id,
            'category_id' => $category->id,
            'type' => 'lost',
            'pet_name' => 'Milo',
            'event_date' => now()->toDateString(),
            'state_region_id' => $region->id,
            'township_id' => $township->id,
            'contact_name' => $user->name,
            'contact_phone' => '0912345678',
            'status' => 'approved',
        ]);
    }
}
