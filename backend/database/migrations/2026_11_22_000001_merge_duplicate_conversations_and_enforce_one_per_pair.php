<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        DB::transaction(function () {
            $conversationGroups = DB::table('conversations')
                ->orderBy('id')
                ->get()
                ->groupBy(fn ($conversation) => min($conversation->user_one_id, $conversation->user_two_id)
                    .':'.max($conversation->user_one_id, $conversation->user_two_id));

            foreach ($conversationGroups as $group) {
                if ($group->count() < 2) {
                    continue;
                }

                $petConversation = $group
                    ->filter(fn ($conversation) => $conversation->pet_report_id !== null)
                    ->sortByDesc(fn ($conversation) => $conversation->last_message_at ?? $conversation->created_at)
                    ->first();
                $primary = $petConversation ?? $group->first();
                $otherIds = $group
                    ->pluck('id')
                    ->reject(fn ($id) => (int) $id === (int) $primary->id)
                    ->values();

                DB::table('messages')
                    ->whereIn('conversation_id', $otherIds)
                    ->update(['conversation_id' => $primary->id]);

                $lastMessageAt = $group->pluck('last_message_at')->filter()->max();
                DB::table('conversations')
                    ->where('id', $primary->id)
                    ->update([
                        'user_one_id' => min($primary->user_one_id, $primary->user_two_id),
                        'user_two_id' => max($primary->user_one_id, $primary->user_two_id),
                        'last_message_at' => $lastMessageAt,
                    ]);

                DB::table('conversations')->whereIn('id', $otherIds)->delete();
            }

            DB::table('conversations')->get(['id', 'user_one_id', 'user_two_id'])
                ->each(function ($conversation) {
                    if ($conversation->user_one_id > $conversation->user_two_id) {
                        DB::table('conversations')
                            ->where('id', $conversation->id)
                            ->update([
                                'user_one_id' => $conversation->user_two_id,
                                'user_two_id' => $conversation->user_one_id,
                            ]);
                    }
                });
        });

        Schema::table('conversations', function (Blueprint $table) {
            $table->unique(['user_one_id', 'user_two_id'], 'conversations_user_pair_unique');
        });
    }

    public function down(): void
    {
        Schema::table('conversations', function (Blueprint $table) {
            $table->dropUnique('conversations_user_pair_unique');
        });
    }
};
