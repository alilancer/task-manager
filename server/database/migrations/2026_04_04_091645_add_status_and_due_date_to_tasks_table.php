<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    /**
     * Run the migrations.
     */
    public function up(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->string('status', 32)->default('pending')->after('description');
            $table->date('due_date')->nullable()->after('status');
        });

        DB::table('tasks')->where('completed', true)->update(['status' => 'completed']);
        DB::table('tasks')->where('completed', false)->update(['status' => 'pending']);

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn('completed');
        });
    }

    /**
     * Reverse the migrations.
     */
    public function down(): void
    {
        Schema::table('tasks', function (Blueprint $table) {
            $table->boolean('completed')->default(false)->after('description');
        });

        DB::table('tasks')->where('status', 'completed')->update(['completed' => true]);
        DB::table('tasks')->where('status', '!=', 'completed')->update(['completed' => false]);

        Schema::table('tasks', function (Blueprint $table) {
            $table->dropColumn(['status', 'due_date']);
        });
    }
};
