<?php

namespace Database\Seeders;

use App\Models\Breed;
use App\Models\CityTownship;
use App\Models\Color;
use App\Models\PetCategory;
use App\Models\PetImage;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DemoAccountAndPhotosSeeder extends Seeder
{
    public function run(): void
    {
        $region = StateRegion::where('name', 'Yangon Region')->firstOrFail();
        $township = CityTownship::where('state_region_id', $region->id)
            ->where('name', 'Hlaing Township')
            ->firstOrFail();
        $category = PetCategory::where('name', 'Cat')->firstOrFail();
        $breed = Breed::where('category_id', $category->id)
            ->where('name', 'Persian')
            ->firstOrFail();
        $color = Color::where('name', 'White')->firstOrFail();

        $user = User::firstOrCreate(
            ['email' => 'thiri.demo@example.com'],
            [
                'name' => 'Thiri Moe',
                'phone' => '09-450-111-222',
                'password' => Hash::make('password123'),
                'role' => 'user',
                'status' => 'active',
                'state_region' => 'Yangon Region',
                'township' => 'Hlaing Township',
                'avatar' => 'https://images.unsplash.com/photo-1494790108377-be9c29b29330?auto=format&fit=crop&w=200&q=80',
            ],
        );

        $report = PetReport::firstOrCreate(
            [
                'user_id' => $user->id,
                'pet_name' => 'Luna',
                'type' => 'lost',
            ],
            [
                'category_id' => $category->id,
                'breed_id' => $breed->id,
                'color_id' => $color->id,
                'secondary_color' => 'Light grey markings',
                'age' => '2 years',
                'gender' => 'female',
                'collar_description' => 'Pink collar with a small bell',
                'event_date' => now()->subDays(2)->toDateString(),
                'event_time' => '07:30 PM',
                'state_region_id' => $region->id,
                'township_id' => $township->id,
                'last_seen_or_found_location' => 'Near Inya Lake, Hlaing Township',
                'description' => 'Friendly Persian cat with a fluffy white coat and light grey markings. Last seen near Inya Lake.',
                'reward_amount' => '100,000 MMK',
                'contact_name' => 'Thiri Moe',
                'contact_phone' => '09-450-111-222',
                'status' => 'approved',
                'is_featured' => false,
            ],
        );

        $photos = [
            'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=85',
            'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1000&q=85',
            'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=1000&q=85',
        ];

        foreach ($photos as $index => $photo) {
            PetImage::updateOrCreate(
                [
                    'pet_report_id' => $report->id,
                    'image_path' => $photo,
                ],
                ['is_primary' => $index === 0],
            );
        }
    }
}
