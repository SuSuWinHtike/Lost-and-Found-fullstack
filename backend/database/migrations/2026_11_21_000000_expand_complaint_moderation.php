<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('complaints', function (Blueprint $table) {
            $table->string('status')->default('pending')->change();
            $table->text('request_message')->nullable();
            $table->index(['status', 'created_at']);
            $table->index(['subject', 'created_at']);
        });

        Schema::table('users', function (Blueprint $table) {
            $table->string('status')->default('active')->change();
            $table->timestamp('suspended_until')->nullable();
        });

        Schema::table('pet_reports', function (Blueprint $table) {
            $table->boolean('is_hidden')->default(false);
        });

        Schema::create('complaint_evidence', function (Blueprint $table) {
            $table->id();
            $table->foreignId('complaint_id')->constrained('complaints')->cascadeOnDelete();
            $table->foreignId('uploaded_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('original_name');
            $table->string('storage_path');
            $table->string('mime_type', 120);
            $table->unsignedBigInteger('size');
            $table->timestamps();
        });

        Schema::create('admin_actions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('admin_id')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('complaint_id')->nullable()->constrained('complaints')->nullOnDelete();
            $table->foreignId('pet_report_id')->nullable()->constrained('pet_reports')->nullOnDelete();
            $table->foreignId('target_user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('action', 60);
            $table->text('notes')->nullable();
            $table->json('metadata')->nullable();
            $table->timestamps();
            $table->index(['complaint_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('admin_actions');
        Schema::dropIfExists('complaint_evidence');

        Schema::table('pet_reports', function (Blueprint $table) {
            $table->dropColumn('is_hidden');
        });

        Schema::table('users', function (Blueprint $table) {
            $table->dropColumn('suspended_until');
            $table->enum('status', ['active', 'suspended', 'deactivated'])->default('active')->change();
        });

        Schema::table('complaints', function (Blueprint $table) {
            $table->dropIndex(['status', 'created_at']);
            $table->dropIndex(['subject', 'created_at']);
            $table->dropColumn('request_message');
            $table->enum('status', ['pending', 'in_review', 'resolved', 'dismissed'])->default('pending')->change();
        });
    }
};
