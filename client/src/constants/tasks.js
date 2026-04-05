export const TASK_STATUS = {
  PENDING: 'pending',
  IN_PROGRESS: 'in_progress',
  COMPLETED: 'completed',
}

export const TASK_STATUS_OPTIONS = [
  { value: TASK_STATUS.PENDING, label: 'Pending' },
  { value: TASK_STATUS.IN_PROGRESS, label: 'In progress' },
  { value: TASK_STATUS.COMPLETED, label: 'Completed' },
]

export function statusLabel(value) {
  return TASK_STATUS_OPTIONS.find((o) => o.value === value)?.label ?? value
}

export function dueDateInputValue(isoOrDate) {
  if (!isoOrDate) return ''
  const s = String(isoOrDate)
  return s.slice(0, 10)
}
