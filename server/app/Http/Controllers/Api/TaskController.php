<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class TaskController extends Controller
{
    public function index(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'status' => ['sometimes', 'nullable', 'string', Rule::in(array_merge(Task::STATUSES, ['all']))],
            'per_page' => ['sometimes', 'integer', 'min:1', 'max:100'],
        ]);

        $query = $request->user()
            ->tasks()
            ->orderByRaw('CASE WHEN due_date IS NULL THEN 1 ELSE 0 END')
            ->orderBy('due_date')
            ->orderByDesc('updated_at');

        $status = $validated['status'] ?? null;
        if ($status && $status !== 'all') {
            $query->where('status', $status);
        }

        $perPage = $validated['per_page'] ?? 10;

        $paginator = $query->paginate($perPage)->withQueryString();

        $rawCounts = $request->user()
            ->tasks()
            ->selectRaw('status, COUNT(*) as aggregate')
            ->groupBy('status')
            ->pluck('aggregate', 'status');

        $statusCounts = [
            Task::STATUS_PENDING => (int) ($rawCounts[Task::STATUS_PENDING] ?? 0),
            Task::STATUS_IN_PROGRESS => (int) ($rawCounts[Task::STATUS_IN_PROGRESS] ?? 0),
            Task::STATUS_COMPLETED => (int) ($rawCounts[Task::STATUS_COMPLETED] ?? 0),
        ];

        return response()->json(array_merge($paginator->toArray(), [
            'status_counts' => $statusCounts,
        ]));
    }

    public function store(Request $request): JsonResponse
    {
        $validated = $request->validate([
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['sometimes', 'string', Rule::in(Task::STATUSES)],
            'due_date' => ['nullable', 'date'],
        ]);

        $task = $request->user()->tasks()->create($validated);

        return response()->json($task, 201);
    }

    public function show(Request $request, string $task): JsonResponse
    {
        $model = $this->taskForUser($request, $task);

        return response()->json($model);
    }

    public function update(Request $request, string $task): JsonResponse
    {
        $model = $this->taskForUser($request, $task);

        $validated = $request->validate([
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['sometimes', 'string', Rule::in(Task::STATUSES)],
            'due_date' => ['nullable', 'date'],
        ]);

        $model->update($validated);

        return response()->json($model->fresh());
    }

    public function destroy(Request $request, string $task): JsonResponse
    {
        $model = $this->taskForUser($request, $task);
        $model->delete();

        return response()->json(['message' => 'Task deleted.']);
    }

    protected function taskForUser(Request $request, string $taskId): Task
    {
        return $request->user()->tasks()->whereKey($taskId)->firstOrFail();
    }
}
