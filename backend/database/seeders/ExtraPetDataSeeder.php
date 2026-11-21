<?php

namespace Database\Seeders;

use App\Models\CityTownship;
use App\Models\PetImage;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class ExtraPetDataSeeder extends Seeder
{
    public function run(): void
    {
        // 1. Create 10 Real Users
        $usersData = [
            [
                'name' => 'Nilar Win',
                'email' => 'nilarwin@gmail.com',
                'phone' => '09-771-234-567',
                'state_region' => 'Yangon Region',
                'township' => 'Bahan Township',
                'avatar' => 'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Aung Thu Phyo',
                'email' => 'aungthu@gmail.com',
                'phone' => '09-450-888-234',
                'state_region' => 'Yangon Region',
                'township' => 'Sanchaung Township',
                'avatar' => 'https://images.unsplash.com/photo-1507003211169-0a1dd7228f2d?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Hnin Ei Phyu',
                'email' => 'hninei@gmail.com',
                'phone' => '09-250-112-998',
                'state_region' => 'Yangon Region',
                'township' => 'Yankin Township',
                'avatar' => 'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Min Thant Naing',
                'email' => 'minthant@gmail.com',
                'phone' => '09-965-443-210',
                'state_region' => 'Mandalay Region',
                'township' => 'Chanayethazan',
                'avatar' => 'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'May Zin Oo',
                'email' => 'mayzin@gmail.com',
                'phone' => '09-780-556-789',
                'state_region' => 'Yangon Region',
                'township' => 'Mayangone Township',
                'avatar' => 'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Zaw Myo Tun',
                'email' => 'zawmyo@gmail.com',
                'phone' => '09-443-128-901',
                'state_region' => 'Yangon Region',
                'township' => 'Insein Township',
                'avatar' => 'https://images.unsplash.com/photo-1522075469751-3a6694fb2f61?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Khin Su Su',
                'email' => 'khinsusu@gmail.com',
                'phone' => '09-974-332-156',
                'state_region' => 'Shan State',
                'township' => 'Taunggyi',
                'avatar' => 'https://images.unsplash.com/photo-1524504388940-b1c1722653e1?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Zeyar Linn',
                'email' => 'zeyarlinn@gmail.com',
                'phone' => '09-254-890-332',
                'state_region' => 'Mandalay Region',
                'township' => 'Maha Aungmye',
                'avatar' => 'https://images.unsplash.com/photo-1492562080023-ab3db95bfbce?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Phyu Phyu Thin',
                'email' => 'phyuphyu@gmail.com',
                'phone' => '09-799-654-123',
                'state_region' => 'Yangon Region',
                'township' => 'Kamayut Township',
                'avatar' => 'https://images.unsplash.com/photo-1508214751196-bcfd4ca60f91?auto=format&fit=crop&w=250&q=80',
            ],
            [
                'name' => 'Sai Han Lin',
                'email' => 'saihanlin@gmail.com',
                'phone' => '09-420-776-543',
                'state_region' => 'Shan State',
                'township' => 'Kalaw',
                'avatar' => 'https://images.unsplash.com/photo-1519085360753-af0119f7cbe7?auto=format&fit=crop&w=250&q=80',
            ],
        ];

        $createdUsers = [];
        foreach ($usersData as $u) {
            $user = User::updateOrCreate(
                ['email' => $u['email']],
                [
                    'name' => $u['name'],
                    'phone' => $u['phone'],
                    'password' => Hash::make('Password123!'),
                    'role' => 'user',
                    'status' => 'active',
                    'state_region' => $u['state_region'],
                    'township' => $u['township'],
                    'avatar' => $u['avatar'],
                ]
            );
            $createdUsers[$u['email']] = $user;
        }

        // Region & Township Lookup
        $yangonId = StateRegion::where('name', 'Yangon Region')->value('id') ?? 1;
        $mandalayId = StateRegion::where('name', 'Mandalay Region')->value('id') ?? 2;
        $shanId = StateRegion::where('name', 'Shan State')->value('id') ?? 3;

        $getTownship = fn($name, $regId) => CityTownship::where('name', $name)->where('state_region_id', $regId)->value('id')
            ?? CityTownship::where('name', 'like', "%{$name}%")->value('id')
            ?? 1;

        // 2. Create 12 Extra Listings with Multi Real Photos
        $reportsData = [
            // 1. Lost Siberian Husky - Bella
            [
                'user_id' => $createdUsers['nilarwin@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 3,
                'color_id' => 3,
                'secondary_color' => 'White chest and blue eyes',
                'type' => 'lost',
                'pet_name' => 'Bella',
                'age' => '2 years',
                'gender' => 'female',
                'collar_description' => 'Blue reflective nylon collar with QR code tag',
                'microchip_id' => 'MC-908124',
                'event_date' => '2026-11-18',
                'event_time' => '17:45',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Bahan Township', $yangonId),
                'last_seen_or_found_location' => 'Near Kandawgyi Park East Gate, walking track',
                'description' => 'Bella slipped out of her leash when startled by fireworks near Kandawgyi Lake. She has distinctive striking blue eyes, a thick silver-grey coat, and answers eagerly to her name.',
                'reward_amount' => '300,000 MMK',
                'contact_name' => 'Nilar Win',
                'contact_phone' => '09-771-234-567',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1605568427561-40dd23c2acea?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1560807707-8cc77767d783?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1547407139-3c921a66005c?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 2. Found Corgi - Padonmar Park
            [
                'user_id' => $createdUsers['aungthu@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 9,
                'color_id' => 4,
                'secondary_color' => 'White paws and blaze',
                'type' => 'found',
                'pet_name' => 'Found Fluffy Corgi',
                'age' => 'Approx 1.5 years',
                'gender' => 'male',
                'collar_description' => 'Red padded chest harness without contact tags',
                'event_date' => '2026-11-19',
                'event_time' => '08:30',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Sanchaung Township', $yangonId),
                'last_seen_or_found_location' => 'Padonmar Park playground corner',
                'description' => 'Found this very happy and energetic Pembroke Corgi wandering around Padonmar Park playground. Well-fed, clean, and knows basic commands like sit and paw.',
                'physical_condition' => 'Healthy, very energetic and friendly',
                'safe_holding_location' => 'Safely hosted at residence in Sanchaung',
                'contact_name' => 'Aung Thu Phyo',
                'contact_phone' => '09-450-888-234',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1612536057832-2ff7ead58194?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1548199973-03cce0bbc87b?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1583511655857-d19b40a7a54e?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 3. Lost British Shorthair - Mochi
            [
                'user_id' => $createdUsers['hninei@gmail.com']->id,
                'category_id' => 2,
                'breed_id' => 11,
                'color_id' => 9,
                'secondary_color' => 'Solid silver-grey coat',
                'type' => 'lost',
                'pet_name' => 'Mochi',
                'age' => '1 year',
                'gender' => 'male',
                'collar_description' => 'Pink bell collar with silver fish pendant',
                'microchip_id' => 'MC-662319',
                'event_date' => '2026-11-17',
                'event_time' => '20:15',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Yankin Township', $yangonId),
                'last_seen_or_found_location' => 'Near Myanmar Plaza & Yankin Centre',
                'description' => 'Indoor British Shorthair cat went missing from balcony apartment on 3rd floor. Very chubby cheeks, amber round eyes. Timid around loud traffic.',
                'reward_amount' => '200,000 MMK',
                'contact_name' => 'Hnin Ei Phyu',
                'contact_phone' => '09-250-112-998',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1574158622682-e40e69881006?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1513245543132-31f507417b26?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1533743983669-94fa5c4338ec?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 4. Lost German Shepherd - Rocky
            [
                'user_id' => $createdUsers['minthant@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 2,
                'color_id' => 2,
                'secondary_color' => 'Black saddle and tan legs',
                'type' => 'lost',
                'pet_name' => 'Rocky',
                'age' => '3 years',
                'gender' => 'male',
                'collar_description' => 'Heavy brown leather collar with brass buckle',
                'microchip_id' => 'MC-445890',
                'event_date' => '2026-11-16',
                'event_time' => '19:00',
                'state_region_id' => $mandalayId,
                'township_id' => $getTownship('Chanayethazan', $mandalayId),
                'last_seen_or_found_location' => 'Near Mandalay Railway Station, 78th Street',
                'description' => 'Large adult German Shepherd lost during evening walk near 78th Street. Has distinct erect ears and slight notch on his left ear. Very loyal family guard dog.',
                'reward_amount' => '250,000 MMK',
                'contact_name' => 'Min Thant Naing',
                'contact_phone' => '09-965-443-210',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1589941013453-ec89f33b5455?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1568640347023-a616a30bc3bd?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 5. Found Ginger Cat - Mayangone
            [
                'user_id' => $createdUsers['mayzin@gmail.com']->id,
                'category_id' => 2,
                'breed_id' => 16,
                'color_id' => 11,
                'secondary_color' => 'White bib and socks',
                'type' => 'found',
                'pet_name' => 'Found Orange Tabby',
                'age' => 'Around 8 months',
                'gender' => 'female',
                'collar_description' => 'Green fabric collar without tags',
                'event_date' => '2026-11-20',
                'event_time' => '10:00',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Mayangone Township', $yangonId),
                'last_seen_or_found_location' => 'Junction 8 shopping center back entrance',
                'description' => 'Found sweet orange tabby sheltering from rain near delivery dock of Junction 8. Super friendly, loves being cuddled, clearly belongs to someone nearby.',
                'physical_condition' => 'Excellent, clean, treated for minor scratch',
                'safe_holding_location' => 'Mayangone Vet Clinic guest quarters',
                'contact_name' => 'May Zin Oo',
                'contact_phone' => '09-780-556-789',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1535930891776-0c2dfb7fda1a?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 6. Lost Poodle - Coco
            [
                'user_id' => $createdUsers['zawmyo@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 4,
                'color_id' => 5,
                'secondary_color' => 'Soft apricot ears',
                'type' => 'lost',
                'pet_name' => 'Coco',
                'age' => '1.5 years',
                'gender' => 'female',
                'collar_description' => 'Purple velvet collar with engraved tag "Coco"',
                'microchip_id' => 'MC-119284',
                'event_date' => '2026-11-19',
                'event_time' => '16:00',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Insein Township', $yangonId),
                'last_seen_or_found_location' => 'Insein Park near railway flyover',
                'description' => 'Toy Poodle with freshly trimmed teddy bear coat. Slipped through back garden gate. Very affectionate, answers happily when offered biscuits.',
                'reward_amount' => '180,000 MMK',
                'contact_name' => 'Zaw Myo Tun',
                'contact_phone' => '09-443-128-901',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1537151608828-ea2b11777ee8?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1516371535707-512a1e83bb9a?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1583337130417-3346a1be7dee?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 7. Lost Golden Retriever - Shwe War
            [
                'user_id' => $createdUsers['khinsusu@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 1,
                'color_id' => 1,
                'secondary_color' => 'Deep honey gold fur',
                'type' => 'lost',
                'pet_name' => 'Shwe War',
                'age' => '4 years',
                'gender' => 'male',
                'collar_description' => 'Dark green thick collar with gold bell',
                'microchip_id' => 'MC-334190',
                'event_date' => '2026-11-15',
                'event_time' => '18:30',
                'state_region_id' => $shanId,
                'township_id' => $getTownship('Taunggyi', $shanId),
                'last_seen_or_found_location' => 'Near Taunggyi City Hall & Night Market',
                'description' => 'Big friendly Golden Retriever. Got separated during Tazaungdaing festival crowd. Answers to "Shwe War". Has microchip registered in Taunggyi Vet Care.',
                'reward_amount' => '350,000 MMK',
                'contact_name' => 'Khin Su Su',
                'contact_phone' => '09-974-332-156',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1552053831-71594a27632d?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1633722715463-d30f4f325e24?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1534361960057-19889db9621e?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 8. Found Beagle - Maha Aungmye
            [
                'user_id' => $createdUsers['zeyarlinn@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 6,
                'color_id' => 10,
                'secondary_color' => 'Classic white muzzle and white-tipped tail',
                'type' => 'found',
                'pet_name' => 'Found Beagle',
                'age' => 'Approx 2 years',
                'gender' => 'male',
                'collar_description' => 'Blue striped collar with broken leash loop',
                'event_date' => '2026-11-20',
                'event_time' => '11:15',
                'state_region_id' => $mandalayId,
                'township_id' => $getTownship('Maha Aungmye', $mandalayId),
                'last_seen_or_found_location' => '35th Street near Sein Gay Har Supermarket',
                'description' => 'Found curious, howl-barking tricolor Beagle sniffing around grocery stalls. Very healthy and well cared for. Waiting eagerly for owner.',
                'physical_condition' => 'Excellent, vigorous appetite',
                'safe_holding_location' => 'Residential compound in Maha Aungmye',
                'contact_name' => 'Zeyar Linn',
                'contact_phone' => '09-254-890-332',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1505628346881-b72b27e84530?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1537151625747-768eb6cf92b2?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1587300003388-59208cc962cb?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 9. Lost Siamese Cat - Luna
            [
                'user_id' => $createdUsers['phyuphyu@gmail.com']->id,
                'category_id' => 2,
                'breed_id' => 12,
                'color_id' => 5,
                'secondary_color' => 'Dark chocolate points on ears, mask, and tail',
                'type' => 'lost',
                'pet_name' => 'Luna',
                'age' => '2 years',
                'gender' => 'female',
                'collar_description' => 'Turquoise collar with silver heart charm',
                'microchip_id' => 'MC-558912',
                'event_date' => '2026-11-18',
                'event_time' => '15:20',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Kamayut Township', $yangonId),
                'last_seen_or_found_location' => 'Hledan Center rear alleyway, near cafe',
                'description' => 'Purebred Siamese cat with piercing sapphire eyes. Extremely vocal and friendly. Escaped when front door was opened for delivery parcel.',
                'reward_amount' => '220,000 MMK',
                'contact_name' => 'Phyu Phyu Thin',
                'contact_phone' => '09-799-654-123',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1513360309081-38f0762b40ab?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1526336024174-e58f5cdd8e13?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 10. Found Black Pug - Kalaw
            [
                'user_id' => $createdUsers['saihanlin@gmail.com']->id,
                'category_id' => 1,
                'breed_id' => 5,
                'color_id' => 7,
                'secondary_color' => 'Slight white chest patch',
                'type' => 'found',
                'pet_name' => 'Found Black Pug',
                'age' => 'Approx 3 years',
                'gender' => 'male',
                'collar_description' => 'Red leather collar without name tag',
                'event_date' => '2026-11-20',
                'event_time' => '14:00',
                'state_region_id' => $shanId,
                'township_id' => $getTownship('Kalaw', $shanId),
                'last_seen_or_found_location' => 'Near Kalaw Clock Tower and morning bazaar',
                'description' => 'Sturdy, adorable black pug found curled up near cafe terrace by the clock tower. Loves snuggling on sofa, breathing heavily as pugs do.',
                'physical_condition' => 'Healthy, warm, well cared for',
                'safe_holding_location' => 'Cozy homestay in Kalaw pine forest area',
                'contact_name' => 'Sai Han Lin',
                'contact_phone' => '09-420-776-543',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1517849845537-4d257902454a?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1575425186775-b8de9a427eab?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1518020382113-a7e8fc38eac9?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 11. Lost Bengal Cat - Oreo
            [
                'user_id' => $createdUsers['aungthu@gmail.com']->id,
                'category_id' => 2,
                'breed_id' => 14,
                'color_id' => 8,
                'secondary_color' => 'Leopard rosette pattern',
                'type' => 'lost',
                'pet_name' => 'Oreo',
                'age' => '2.5 years',
                'gender' => 'male',
                'collar_description' => 'Reflective orange safety collar',
                'microchip_id' => 'MC-881203',
                'event_date' => '2026-11-19',
                'event_time' => '19:40',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Dagon Township', $yangonId),
                'last_seen_or_found_location' => 'Near People\'s Park Main Gate, Pyay Road',
                'description' => 'Athletic Bengal cat with exotic leopard rosette markings and glitter coat. Agile jumper. He is microchipped and very precious to our family.',
                'reward_amount' => '400,000 MMK',
                'contact_name' => 'Aung Thu Phyo',
                'contact_phone' => '09-450-888-234',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1513245543132-31f507417b26?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1533738363-b7f9aef128ce?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1518791841217-8f162f1e1131?auto=format&fit=crop&w=1000&q=85',
                ],
            ],

            // 12. Found White Persian Kitten - Downtown
            [
                'user_id' => $createdUsers['nilarwin@gmail.com']->id,
                'category_id' => 2,
                'breed_id' => 10,
                'color_id' => 6,
                'secondary_color' => 'Fluffy pure snow white fur',
                'type' => 'found',
                'pet_name' => 'Found White Persian Kitten',
                'age' => 'Approx 5 months',
                'gender' => 'female',
                'collar_description' => 'No collar',
                'event_date' => '2026-11-20',
                'event_time' => '17:15',
                'state_region_id' => $yangonId,
                'township_id' => $getTownship('Kyauktada Township', $yangonId),
                'last_seen_or_found_location' => 'Near Sule Pagoda & City Hall square',
                'description' => 'Found tiny white Persian kitten sitting on a storefront step near Sule Pagoda. Super docile, well-groomed, and purrs non-stop.',
                'physical_condition' => 'Clean, healthy kitten, fed wet food',
                'safe_holding_location' => 'Fostered in apartment in downtown Kyauktada',
                'contact_name' => 'Nilar Win',
                'contact_phone' => '09-771-234-567',
                'status' => 'approved',
                'is_featured' => true,
                'photos' => [
                    'https://images.unsplash.com/photo-1514888286974-6c03e2ca1dba?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1573865526739-10659fec78a5?auto=format&fit=crop&w=1000&q=85',
                    'https://images.unsplash.com/photo-1533743983669-94fa5c4338ec?auto=format&fit=crop&w=1000&q=85',
                ],
            ],
        ];

        foreach ($reportsData as $item) {
            $photos = $item['photos'];
            unset($item['photos']);

            $report = PetReport::create($item);

            foreach ($photos as $index => $photoUrl) {
                PetImage::create([
                    'pet_report_id' => $report->id,
                    'image_path' => $photoUrl,
                    'is_primary' => ($index === 0),
                ]);
            }
        }
    }
}
