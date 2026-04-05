import { useCallback, useEffect, useState } from 'react'
import { api, getToken, setToken } from './api/client'
import DashboardLayout from './components/DashboardLayout'
import TaskModal from './components/TaskModal'
import { TASK_STATUS, TASK_STATUS_OPTIONS, statusLabel } from './constants/tasks'

function TaskCardSkeleton() {
  return (
    <li className="animate-pulse rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5">
      <div className="h-4 w-2/3 rounded bg-slate-800" />
      <div className="mt-3 h-3 w-full rounded bg-slate-800/80" />
      <div className="mt-2 h-3 w-4/5 rounded bg-slate-800/60" />
      <div className="mt-4 flex gap-2">
        <div className="h-8 w-24 rounded-lg bg-slate-800" />
        <div className="h-8 w-20 rounded-lg bg-slate-800/80" />
      </div>
    </li>
  )
}

function statusPillClass(status) {
  switch (status) {
    case TASK_STATUS.COMPLETED:
      return 'bg-emerald-500/15 text-emerald-300 ring-emerald-500/30'
    case TASK_STATUS.IN_PROGRESS:
      return 'bg-sky-500/15 text-sky-300 ring-sky-500/30'
    default:
      return 'bg-amber-500/15 text-amber-200 ring-amber-500/30'
  }
}

function formatDue(due) {
  if (!due) return null
  const d = new Date(String(due).slice(0, 10) + 'T12:00:00')
  if (Number.isNaN(d.getTime())) return null
  return d.toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  })
}

export default function App() {
  const [authTab, setAuthTab] = useState('login')
  const [user, setUser] = useState(null)
  const [bootLoading, setBootLoading] = useState(true)
  const [authLoading, setAuthLoading] = useState(false)
  const [authError, setAuthError] = useState('')

  const [sidebarOpen, setSidebarOpen] = useState(false)
  const [statusFilter, setStatusFilter] = useState('all')
  const [page, setPage] = useState(1)
  const perPage = 10

  const [tasksPayload, setTasksPayload] = useState(null)
  const [tasksLoading, setTasksLoading] = useState(false)
  const [listError, setListError] = useState('')

  const [modalOpen, setModalOpen] = useState(false)
  const [modalMode, setModalMode] = useState('create')
  const [modalTask, setModalTask] = useState(null)
  const [modalLoading, setModalLoading] = useState(false)
  const [modalError, setModalError] = useState('')

  const [rowUpdating, setRowUpdating] = useState(null)

  const [authForm, setAuthForm] = useState({
    name: '',
    email: '',
    password: '',
    password_confirmation: '',
  })

  const fetchTasks = useCallback(async () => {
    if (!getToken()) return
    setTasksLoading(true)
    setListError('')
    try {
      const q = new URLSearchParams()
      q.set('page', String(page))
      q.set('per_page', String(perPage))
      if (statusFilter !== 'all') q.set('status', statusFilter)
      const data = await api(`/api/tasks?${q.toString()}`)
      setTasksPayload(data)
    } catch (e) {
      setListError(e.message)
      setTasksPayload(null)
    } finally {
      setTasksLoading(false)
    }
  }, [page, perPage, statusFilter])

  const loadUser = useCallback(async () => {
    const me = await api('/api/auth/me')
    setUser(me)
  }, [])

  useEffect(() => {
    let cancelled = false
    ;(async () => {
      if (!getToken()) {
        setBootLoading(false)
        return
      }
      try {
        await loadUser()
      } catch {
        setToken(null)
        setUser(null)
      } finally {
        if (!cancelled) setBootLoading(false)
      }
    })()
    return () => {
      cancelled = true
    }
  }, [loadUser])

  useEffect(() => {
    setPage(1)
  }, [statusFilter])

  useEffect(() => {
    if (!user) return
    fetchTasks()
  }, [user, page, statusFilter, fetchTasks])

  async function handleRegister(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    try {
      const data = await api('/api/auth/register', {
        method: 'POST',
        json: authForm,
      })
      setToken(data.access_token)
      await loadUser()
      setAuthForm({ name: '', email: '', password: '', password_confirmation: '' })
    } catch (err) {
      setAuthError(err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleLogin(e) {
    e.preventDefault()
    setAuthError('')
    setAuthLoading(true)
    try {
      const data = await api('/api/auth/login', {
        method: 'POST',
        json: {
          email: authForm.email,
          password: authForm.password,
        },
      })
      setToken(data.access_token)
      await loadUser()
    } catch (err) {
      setAuthError(err.message)
    } finally {
      setAuthLoading(false)
    }
  }

  async function handleLogout() {
    setListError('')
    try {
      await api('/api/auth/logout', { method: 'POST' })
    } catch {
      /* ignore */
    }
    setToken(null)
    setUser(null)
    setTasksPayload(null)
    setModalOpen(false)
  }

  function openCreateModal() {
    setModalMode('create')
    setModalTask(null)
    setModalError('')
    setModalOpen(true)
  }

  function openEditModal(task) {
    setModalMode('edit')
    setModalTask(task)
    setModalError('')
    setModalOpen(true)
  }

  async function handleModalSubmit(payload) {
    if (!payload.title) {
      setModalError('Title is required.')
      return
    }
    setModalLoading(true)
    setModalError('')
    try {
      if (modalMode === 'create') {
        await api('/api/tasks', {
          method: 'POST',
          json: payload,
        })
      } else if (modalTask) {
        await api(`/api/tasks/${modalTask.id}`, {
          method: 'PUT',
          json: payload,
        })
      }
      setModalOpen(false)
      await fetchTasks()
    } catch (err) {
      setModalError(err.message)
    } finally {
      setModalLoading(false)
    }
  }

  async function patchTaskStatus(taskId, status) {
    setListError('')
    setRowUpdating(taskId)
    try {
      await api(`/api/tasks/${taskId}`, {
        method: 'PATCH',
        json: { status },
      })
      await fetchTasks()
    } catch (e) {
      setListError(e.message)
    } finally {
      setRowUpdating(null)
    }
  }

  async function removeTask(id) {
    setListError('')
    try {
      await api(`/api/tasks/${id}`, { method: 'DELETE' })
      await fetchTasks()
    } catch (e) {
      setListError(e.message)
    }
  }

  const tasks = tasksPayload?.data ?? []
  const totalPages = tasksPayload?.last_page ?? 1
  const currentPage = tasksPayload?.current_page ?? 1
  const total = tasksPayload?.total ?? 0
  const statusCounts = tasksPayload?.status_counts ?? {
    pending: 0,
    in_progress: 0,
    completed: 0,
  }

  if (bootLoading) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center gap-3 bg-slate-950">
        <div
          className="h-10 w-10 animate-spin rounded-full border-2 border-slate-700 border-t-violet-500"
          aria-hidden
        />
        <p className="text-sm text-slate-400">Loading your workspace…</p>
      </div>
    )
  }

  if (!user) {
    return (
      <div className="min-h-screen bg-linear-to-b from-slate-950 via-slate-900 to-slate-950 px-4 py-12">
        <div className="mx-auto w-full max-w-md">
          <div className="mb-8 text-center">
            <div className="mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-2xl bg-violet-600 text-xl font-bold text-white shadow-lg shadow-violet-900/40">
              TM
            </div>
            <h1 className="text-2xl font-semibold tracking-tight text-white">Task manager</h1>
            <p className="mt-1 text-sm text-slate-400">Sign in to sync your tasks</p>
          </div>

          <div className="rounded-2xl border border-slate-800 bg-slate-900/70 p-6 shadow-xl backdrop-blur">
            <div className="mb-6 flex gap-1 rounded-xl bg-slate-800/90 p-1">
              <button
                type="button"
                onClick={() => {
                  setAuthTab('login')
                  setAuthError('')
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                  authTab === 'login'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Log in
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuthTab('register')
                  setAuthError('')
                }}
                className={`flex-1 rounded-lg py-2.5 text-sm font-medium transition ${
                  authTab === 'register'
                    ? 'bg-violet-600 text-white shadow'
                    : 'text-slate-400 hover:text-white'
                }`}
              >
                Sign up
              </button>
            </div>

            {authError && (
              <div
                className="mb-4 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
                role="alert"
              >
                {authError}
              </div>
            )}

            {authTab === 'login' && (
              <form onSubmit={handleLogin} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Email</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Password</label>
                  <input
                    type="password"
                    required
                    autoComplete="current-password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {authLoading ? 'Signing in…' : 'Log in'}
                </button>
              </form>
            )}

            {authTab === 'register' && (
              <form onSubmit={handleRegister} className="space-y-4">
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Name</label>
                  <input
                    type="text"
                    required
                    autoComplete="name"
                    value={authForm.name}
                    onChange={(e) => setAuthForm((f) => ({ ...f, name: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Email</label>
                  <input
                    type="email"
                    required
                    autoComplete="email"
                    value={authForm.email}
                    onChange={(e) => setAuthForm((f) => ({ ...f, email: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Passwor</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={authForm.password}
                    onChange={(e) => setAuthForm((f) => ({ ...f, password: e.target.value }))}
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <div>
                  <label className="mb-1.5 block text-left text-xs font-medium text-slate-400">Confirm password</label>
                  <input
                    type="password"
                    required
                    minLength={8}
                    autoComplete="new-password"
                    value={authForm.password_confirmation}
                    onChange={(e) =>
                      setAuthForm((f) => ({ ...f, password_confirmation: e.target.value }))
                    }
                    className="w-full rounded-xl border border-slate-700 bg-slate-950 px-4 py-3 text-slate-100 outline-none focus:border-violet-500 focus:ring-2 focus:ring-violet-500/25"
                  />
                </div>
                <button
                  type="submit"
                  disabled={authLoading}
                  className="w-full rounded-xl bg-violet-600 py-3 text-sm font-semibold text-white transition hover:bg-violet-500 disabled:cursor-not-allowed disabled:opacity-60"
                >
                  {authLoading ? 'Creating account…' : 'Create account'}
                </button>
              </form>
            )}
          </div>
        </div>
      </div>
    )
  }

  return (
    <>
      <DashboardLayout
        user={user}
        onLogout={handleLogout}
        sidebarOpen={sidebarOpen}
        onSidebarToggle={setSidebarOpen}
        statusCounts={statusCounts}
        activeFilter={statusFilter}
        onFilterChange={setStatusFilter}
        headerAction={
          <button
            type="button"
            onClick={openCreateModal}
            className="shrink-0 rounded-xl bg-violet-600 px-4 py-2 text-sm font-semibold text-white shadow-lg shadow-violet-900/30 transition hover:bg-violet-500"
          >
            <span className="hidden sm:inline">New task</span>
            <span className="sm:hidden">+</span>
          </button>
        }
      >
        {listError && (
          <div
            className="mb-6 rounded-xl border border-rose-500/40 bg-rose-950/40 px-4 py-3 text-sm text-rose-200"
            role="alert"
          >
            {listError}
          </div>
        )}

        <div className="mb-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
          {[
            { label: 'Total', value: Object.values(statusCounts).reduce((a, b) => a + b, 0) },
            { label: 'Pending', value: statusCounts.pending },
            { label: 'In progress', value: statusCounts.in_progress },
            { label: 'Completed', value: statusCounts.completed },
          ].map((s) => (
            <div
              key={s.label}
              className="rounded-2xl border border-slate-800/80 bg-slate-900/50 px-4 py-3 sm:px-5 sm:py-4"
            >
              <p className="text-xs font-medium uppercase tracking-wide text-slate-500">{s.label}</p>
              <p className="mt-1 text-2xl font-semibold tabular-nums text-white">{s.value}</p>
            </div>
          ))}
        </div>

        <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-slate-400">
            {tasksLoading ? (
              <span className="inline-flex items-center gap-2">
                <span className="inline-block h-3.5 w-3.5 animate-spin rounded-full border border-slate-600 border-t-violet-500" />
                Loading tasks…
              </span>
            ) : total === 0 ? (
              'No tasks match this filter.'
            ) : (
              <>
                Showing{' '}
                <span className="font-medium text-slate-200">
                  {tasks.length ? (currentPage - 1) * perPage + 1 : 0}–
                  {(currentPage - 1) * perPage + tasks.length}
                </span>{' '}
                of <span className="font-medium text-slate-200">{total}</span>
              </>
            )}
          </p>
          <div className="flex flex-wrap gap-2 lg:hidden">
            {['all', TASK_STATUS.PENDING, TASK_STATUS.IN_PROGRESS, TASK_STATUS.COMPLETED].map((key) => (
              <button
                key={key}
                type="button"
                onClick={() => setStatusFilter(key)}
                className={`rounded-full px-3 py-1 text-xs font-medium transition ${
                  statusFilter === key
                    ? 'bg-violet-600 text-white'
                    : 'bg-slate-800 text-slate-400 hover:text-white'
                }`}
              >
                {key === 'all' ? 'All' : statusLabel(key)}
              </button>
            ))}
          </div>
        </div>

        <ul className="grid gap-4 lg:grid-cols-2">
          {tasksLoading && tasks.length === 0
            ? Array.from({ length: 4 }, (_, i) => <TaskCardSkeleton key={i} />)
            : tasks.map((task) => (
                <li
                  key={task.id}
                  className="flex flex-col rounded-2xl border border-slate-800/80 bg-slate-900/40 p-5 shadow-sm transition hover:border-slate-700/80"
                >
                  <div className="flex flex-wrap items-start justify-between gap-3">
                    <div className="min-w-0 flex-1">
                      <h3
                        className={`font-semibold text-white ${
                          task.status === TASK_STATUS.COMPLETED ? 'text-slate-500 line-through' : ''
                        }`}
                      >
                        {task.title}
                      </h3>
                      {task.description ? (
                        <p className="mt-2 line-clamp-3 text-sm leading-relaxed text-slate-400">
                          {task.description}
                        </p>
                      ) : null}
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-1 text-xs font-medium ring-1 ${statusPillClass(task.status)}`}
                    >
                      {statusLabel(task.status)}
                    </span>
                  </div>

                  <div className="mt-4 flex flex-wrap items-center gap-3 text-xs text-slate-500">
                    {task.due_date ? (
                      <span className="inline-flex items-center gap-1.5 rounded-lg bg-slate-800/80 px-2.5 py-1 text-slate-300">
                        <svg className="h-3.5 w-3.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M8 7V3m8 4V3m-9 8h10M5 21h14a2 2 0 002-2V7a2 2 0 00-2-2H5a2 2 0 00-2 2v12a2 2 0 002 2z"
                          />
                        </svg>
                        Due {formatDue(task.due_date)}
                      </span>
                    ) : (
                      <span className="text-slate-600">No due date</span>
                    )}
                  </div>

                  <div className="mt-4 flex flex-col gap-3 border-t border-slate-800/80 pt-4 sm:flex-row sm:items-center sm:justify-between">
                    <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs text-slate-500 sm:max-w-50">
                      <span className="sr-only sm:not-sr-only sm:inline">Quick status</span>
                      <select
                        value={task.status}
                        disabled={rowUpdating === task.id}
                        onChange={(e) => patchTaskStatus(task.id, e.target.value)}
                        className="rounded-xl border border-slate-700 bg-slate-950 px-3 py-2 text-sm text-slate-200 outline-none focus:border-violet-500 disabled:cursor-wait disabled:opacity-60"
                      >
                        {TASK_STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value}>
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </label>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => openEditModal(task)}
                        className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => removeTask(task.id)}
                        className="rounded-xl border border-rose-500/35 px-4 py-2 text-sm font-medium text-rose-300 hover:bg-rose-950/40"
                      >
                        Delete
                      </button>
                    </div>
                  </div>
                </li>
              ))}
        </ul>

        {totalPages > 1 && (
          <nav
            className="mt-8 flex flex-col items-center justify-between gap-4 border-t border-slate-800/80 pt-6 sm:flex-row"
            aria-label="Pagination"
          >
            <p className="text-sm text-slate-500">
              Page <span className="font-medium text-slate-300">{currentPage}</span> of{' '}
              <span className="font-medium text-slate-300">{totalPages}</span>
            </p>
            <div className="flex gap-2">
              <button
                type="button"
                disabled={currentPage <= 1 || tasksLoading}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <button
                type="button"
                disabled={currentPage >= totalPages || tasksLoading}
                onClick={() => setPage((p) => p + 1)}
                className="rounded-xl border border-slate-600 px-4 py-2 text-sm font-medium text-slate-200 hover:bg-slate-800 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </div>
          </nav>
        )}
      </DashboardLayout>

      <TaskModal
        key={modalTask?.id ?? 'new'}
        open={modalOpen}
        mode={modalMode}
        initial={modalTask}
        onClose={() => !modalLoading && setModalOpen(false)}
        onSubmit={handleModalSubmit}
        loading={modalLoading}
        error={modalError}
      />
    </>
  )
}
