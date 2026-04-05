import { useEffect, useId, useRef } from 'react'
import { TASK_STATUS_OPTIONS, dueDateInputValue } from '../constants/tasks'

export default function TaskModal({
  open,
  mode,
  initial,
  onClose,
  onSubmit,
  loading,
  error,
}) {
  const titleId = useId()
  const panelRef = useRef(null)

  useEffect(() => {
    if (!open) return
    const prev = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    return () => {
      document.body.style.overflow = prev
    }
  }, [open])

  useEffect(() => {
    if (!open) return
    const t = setTimeout(() => panelRef.current?.querySelector('input')?.focus(), 50)
    return () => clearTimeout(t)
  }, [open])

  if (!open) return null

  function handleSubmit(e) {
    e.preventDefault()
    const fd = new FormData(e.currentTarget)
    onSubmit({
      title: String(fd.get('title') || '').trim(),
      description: String(fd.get('description') || '').trim() || null,
      status: String(fd.get('status') || 'pending'),
      due_date: String(fd.get('due_date') || '').trim() || null,
    })
  }

  return (
    <div className="fixed inset-0 z-100 flex items-end justify-center sm:items-center sm:p-4">
      <button
        type="button"
        aria-label="Close"
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
        onClick={onClose}
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        className="relative z-10 flex max-h-[min(90vh,640px)] w-full max-w-lg flex-col rounded-t-2xl border border-slate-700 bg-slate-900 shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-center justify-between border-b border-slate-800 px-5 py-4">
          <h2 id={titleId} className="text-lg font-semibold text-white">
            {mode === 'create' ? 'New task' : 'Edit task'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white"
            aria-label="Close dialog"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <form onSubmit={handleSubmit} className="flex flex-1 flex-col overflow-hidden">
          <div className="space-y-4 overflow-y-auto px-5 py-4">
            {error && (
              <div
                className="rounded-lg border border-rose-500/40 bg-rose-950/50 px-3 py-2 text-sm text-rose-200"
                role="alert"
              >
                {error}
              </div>
            )}
            <div>
              <label htmlFor="task-title" className="mb-1 block text-xs font-medium text-slate-400">
                Title
              </label>
              <input
                id="task-title"
                name="title"
                required
                defaultValue={initial?.title ?? ''}
                className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                placeholder="What needs to be done?"
              />
            </div>
            <div>
              <label htmlFor="task-desc" className="mb-1 block text-xs font-medium text-slate-400">
                Description
              </label>
              <textarea
                id="task-desc"
                name="description"
                rows={3}
                defaultValue={initial?.description ?? ''}
                className="w-full resize-none rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                placeholder="Optional details…"
              />
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="task-status" className="mb-1 block text-xs font-medium text-slate-400">
                  Status
                </label>
                <select
                  id="task-status"
                  name="status"
                  defaultValue={initial?.status ?? 'pending'}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                >
                  {TASK_STATUS_OPTIONS.map((o) => (
                    <option key={o.value} value={o.value}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label htmlFor="task-due" className="mb-1 block text-xs font-medium text-slate-400">
                  Due date
                </label>
                <input
                  id="task-due"
                  name="due_date"
                  type="date"
                  defaultValue={dueDateInputValue(initial?.due_date)}
                  className="w-full rounded-xl border border-slate-700 bg-slate-950 px-3 py-2.5 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                />
              </div>
            </div>
          </div>
          <div className="flex flex-col-reverse gap-2 border-t border-slate-800 p-4 sm:flex-row sm:justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-600 px-4 py-2.5 text-sm font-medium text-slate-200 hover:bg-slate-800"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={loading}
              className="rounded-xl bg-violet-600 px-4 py-2.5 text-sm font-semibold text-white hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
            >
              {loading ? 'Saving…' : mode === 'create' ? 'Create task' : 'Save changes'}
            </button>
          </div>
        </form>
      </div>
    </div>
  )
}
