<?php

namespace Tests\Feature;

use App\Models\Conversation;
use App\Models\CityTownship;
use App\Models\Message;
use App\Models\PetCategory;
use App\Models\PetReport;
use App\Models\StateRegion;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class MessageStatusTest extends TestCase
{
    use RefreshDatabase;

    public function test_user_can_start_a_conversation_and_send_a_message(): void
    {
        $sender = User::factory()->create();
        $recipient = User::factory()->create();

        $conversationResponse = $this->actingAs($sender)
            ->postJson('/api/conversations/start', [
                'recipient_id' => $recipient->id,
            ])
            ->assertOk()
            ->assertJsonPath('status', 'success');

        $conversationId = $conversationResponse->json('conversation_id');

        $this->postJson("/api/conversations/{$conversationId}/messages", [
            'message' => 'Hello there',
        ])
            ->assertCreated()
            ->assertJsonPath('data.message_text', 'Hello there')
            ->assertJsonPath('data.sender_id', $sender->id)
            ->assertJsonPath('data.recipient_id', $recipient->id);
    }

    public function test_starting_chats_from_different_pet_reports_reuses_one_conversation(): void
    {
        $sender = User::factory()->create();
        $recipient = User::factory()->create();
        $category = PetCategory::create(['name' => 'Dog', 'slug' => 'dog']);
        $region = StateRegion::create(['name' => 'Yangon Region']);
        $township = CityTownship::create([
            'state_region_id' => $region->id,
            'name' => 'Kamayut Township',
        ]);
        $petReport = PetReport::create([
            'user_id' => $recipient->id,
            'category_id' => $category->id,
            'type' => 'lost',
            'pet_name' => 'Luna',
            'event_date' => now()->toDateString(),
            'state_region_id' => $region->id,
            'township_id' => $township->id,
            'contact_name' => $recipient->name,
            'contact_phone' => '0912345678',
        ]);

        $genericConversationId = $this->actingAs($sender)
            ->postJson('/api/conversations/start', ['recipient_id' => $recipient->id])
            ->assertOk()
            ->json('conversation_id');

        $petConversationId = $this->postJson('/api/conversations/start', [
            'recipient_id' => $recipient->id,
            'pet_report_id' => $petReport->id,
        ])
            ->assertOk()
            ->json('conversation_id');

        $this->assertSame($genericConversationId, $petConversationId);
        $this->assertDatabaseCount('conversations', 1);
        $this->assertDatabaseHas('conversations', [
            'id' => $genericConversationId,
            'pet_report_id' => $petReport->id,
        ]);
    }

    public function test_message_status_progresses_from_sent_to_delivered_to_seen(): void
    {
        $sender = User::factory()->create();
        $recipient = User::factory()->create();
        $conversation = Conversation::create([
            'user_one_id' => $sender->id,
            'user_two_id' => $recipient->id,
        ]);

        $sentResponse = $this->actingAs($sender)
            ->postJson("/api/conversations/{$conversation->id}/messages", [
                'message' => 'Hello there',
            ])
            ->assertCreated()
            ->assertJsonPath('data.is_read', false)
            ->assertJsonPath('data.delivered_at', null)
            ->assertJsonPath('data.read_at', null);

        $messageId = $sentResponse->json('data.id');

        $this->actingAs($recipient)
            ->getJson('/api/conversations')
            ->assertOk();

        $this->assertNotNull(Message::findOrFail($messageId)->delivered_at);
        $this->assertNull(Message::findOrFail($messageId)->read_at);

        $this->actingAs($sender)
            ->getJson("/api/conversations/{$conversation->id}/messages")
            ->assertOk()
            ->assertJsonPath('data.0.is_read', false)
            ->assertJsonPath('data.0.read_at', null);
        $this->assertNotNull(Message::findOrFail($messageId)->delivered_at);

        $this->actingAs($recipient)
            ->getJson("/api/conversations/{$conversation->id}/messages")
            ->assertOk()
            ->assertJsonPath('data.0.is_read', true)
            ->assertJsonPath('data.0.delivered_at', fn ($value) => $value !== null)
            ->assertJsonPath('data.0.read_at', fn ($value) => $value !== null);
    }
}
