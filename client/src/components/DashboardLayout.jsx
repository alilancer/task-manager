import { useEffect } from 'react'
import { TASK_STATUS } from '../constants/tasks'

const FILTERS = [
  { key: 'all', label: 'All' },
  { key: TASK_STATUS.PENDING, label: 'Pending' },
  { key: TASK_STATUS.IN_PROGRESS, label: 'In progress' },
  { key: TASK_STATUS.COMPLETED, label: 'Done' },
]

export default function DashboardLayout({
  user,
  onLogout,
  sidebarOpen,
  onSidebarToggle,
  statusCounts,
  activeFilter,
  onFilterChange,
  children,
  headerAction,
}) {
  useEffect(() => {
    if (!sidebarOpen) return
    const onKey = (e) => e.key === 'Escape' && onSidebarToggle(false)
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [sidebarOpen, onSidebarToggle])

  return (
    <div className="flex min-h-screen bg-slate-950">
      {sidebarOpen && (
        <button
          type="button"
          aria-label="Close menu"
          className="fixed inset-0 z-40 bg-black/60 backdrop-blur-sm lg:hidden"
          onClick={() => onSidebarToggle(false)}
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-50 flex w-72 flex-col border-r border-slate-800/80 bg-slate-900/95 shadow-xl backdrop-blur-md transition-transform duration-200 lg:static lg:translate-x-0 ${
          sidebarOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-800 px-5">
          <div className="flex items-center gap-2">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-violet-600 text-sm font-bold text-white">
              TM
            </span>
            <div className="text-left">
              <p className="text-sm font-semibold text-white">Tasks</p>
              <p className="text-xs text-slate-500">Dashboard</p>
            </div>
          </div>
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={() => onSidebarToggle(false)}
            aria-label="Close sidebar"
          >
            <svg className="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto p-4">
          <p className="mb-2 px-2 text-xs font-semibold uppercase tracking-wider text-slate-500">
            Filter by status
          </p>
          {FILTERS.map(({ key, label }) => {
            const count =
              key === 'all'
                ? Object.values(statusCounts || {}).reduce((a, b) => a + b, 0)
                : statusCounts?.[key] ?? 0
            const active = activeFilter === key
            return (
              <button
                key={key}
                type="button"
                onClick={() => {
                  onFilterChange(key)
                  onSidebarToggle(false)
                }}
                className={`flex w-full items-center justify-between rounded-xl px-3 py-2.5 text-left text-sm transition ${
                  active
                    ? 'bg-violet-600/20 font-medium text-violet-200 ring-1 ring-violet-500/40'
                    : 'text-slate-300 hover:bg-slate-800/80'
                }`}
              >
                <span>{label}</span>
                <span
                  className={`rounded-full px-2 py-0.5 text-xs tabular-nums ${
                    active ? 'bg-violet-600/40 text-violet-100' : 'bg-slate-800 text-slate-400'
                  }`}
                >
                  {count}
                </span>
              </button>
            )
          })}
        </nav>

        <div className="border-t border-slate-800 p-4">
          <div className="rounded-xl bg-slate-800/50 p-3">
            <p className="truncate text-sm font-medium text-white">{user?.name}</p>
            <p className="truncate text-xs text-slate-500">{user?.email}</p>
            <button
              type="button"
              onClick={onLogout}
              className="mt-3 w-full rounded-lg border border-slate-600 py-2 text-sm text-slate-200 transition hover:border-slate-500 hover:bg-slate-800"
            >
              Log out
            </button>
          </div>
        </div>
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-slate-800/80 bg-slate-950/90 px-4 backdrop-blur-md sm:px-6">
          <button
            type="button"
            className="rounded-lg p-2 text-slate-400 hover:bg-slate-800 hover:text-white lg:hidden"
            onClick={() => onSidebarToggle(true)}
            aria-label="Open menu"
          >
            <svg className="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M4 6h16M4 12h16M4 18h16" />
            </svg>
          </button>
          <div className="min-w-0 flex-1">
            <h1 className="truncate text-lg font-semibold text-white sm:text-xl">Task overview</h1>
            <p className="hidden text-xs text-slate-500 sm:block">Manage deadlines and workflow</p>
          </div>
          {headerAction}
        </header>

        <main className="flex-1 p-4 sm:p-6 lg:p-8">{children}</main>
      </div>
    </div>
  )
}
