export const TASK_STATUSES = ["todo", "in-progress", "blocked", "done"] as const
export const TASK_PRIORITIES = ["high", "medium", "low"] as const

export type TaskStatus = (typeof TASK_STATUSES)[number]
export type TaskPriority = (typeof TASK_PRIORITIES)[number]

export interface WorkTask {
  id: string
  title: string
  scope: string
  owner: string
  status: TaskStatus
  priority: TaskPriority
  createdAt: number
  updatedAt: number
}

export type NewTaskInput = Pick<WorkTask, "title" | "scope" | "owner" | "priority">

export const TASK_STATUS_LABELS: Record<TaskStatus, string> = {
  todo: "To do",
  "in-progress": "In progress",
  blocked: "Blocked",
  done: "Done",
}

export const TASK_PRIORITY_LABELS: Record<TaskPriority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
}

export const TASK_STORAGE_KEY = "work-tracker-tasks"

export const DEFAULT_TASKS: WorkTask[] = [
  {
    id: "emal-3-define-scope",
    title: "Define tracking fields",
    scope: "Capture the minimum fields stakeholders need: title, scope, owner, status, and priority.",
    owner: "Product",
    status: "done",
    priority: "high",
    createdAt: 1717200000000,
    updatedAt: 1717200000000,
  },
  {
    id: "emal-3-build-dashboard",
    title: "Build visible task board",
    scope: "Show all tracked tasks in priority order with clear progress and status grouping.",
    owner: "Engineering",
    status: "in-progress",
    priority: "high",
    createdAt: 1717200000000,
    updatedAt: 1717200000000,
  },
  {
    id: "emal-3-maintain-updates",
    title: "Keep ownership and status current",
    scope: "Allow stakeholders to update task owner, status, and priority as work changes.",
    owner: "Delivery",
    status: "todo",
    priority: "medium",
    createdAt: 1717200000000,
    updatedAt: 1717200000000,
  },
]

export function createTask(input: NewTaskInput, now = Date.now()): WorkTask {
  return {
    ...input,
    id: `task-${now}`,
    status: "todo",
    createdAt: now,
    updatedAt: now,
  }
}

export function updateTask(tasks: WorkTask[], taskId: string, patch: Partial<Omit<WorkTask, "id" | "createdAt">>, now = Date.now()) {
  return tasks.map((task) => (task.id === taskId ? { ...task, ...patch, updatedAt: now } : task))
}

export function getProgress(tasks: WorkTask[]) {
  if (tasks.length === 0) return 0
  const completeCount = tasks.filter((task) => task.status === "done").length
  return Math.round((completeCount / tasks.length) * 100)
}

export function getTaskCounts(tasks: WorkTask[]) {
  return TASK_STATUSES.reduce<Record<TaskStatus, number>>(
    (counts, status) => ({ ...counts, [status]: tasks.filter((task) => task.status === status).length }),
    { todo: 0, "in-progress": 0, blocked: 0, done: 0 }
  )
}

export function sortTasks(tasks: WorkTask[]) {
  const priorityWeight: Record<TaskPriority, number> = { high: 0, medium: 1, low: 2 }
  const statusWeight: Record<TaskStatus, number> = { "in-progress": 0, blocked: 1, todo: 2, done: 3 }

  return [...tasks].sort((first, second) => {
    const statusDelta = statusWeight[first.status] - statusWeight[second.status]
    if (statusDelta !== 0) return statusDelta

    const priorityDelta = priorityWeight[first.priority] - priorityWeight[second.priority]
    if (priorityDelta !== 0) return priorityDelta

    return second.updatedAt - first.updatedAt
  })
}

export function parseStoredTasks(value: string | null): WorkTask[] {
  if (!value) return DEFAULT_TASKS

  try {
    const parsed = JSON.parse(value)
    if (!Array.isArray(parsed)) return DEFAULT_TASKS

    const tasks = parsed.filter(isWorkTask)
    return tasks.length > 0 ? tasks : DEFAULT_TASKS
  } catch {
    return DEFAULT_TASKS
  }
}

function isWorkTask(task: unknown): task is WorkTask {
  if (!task || typeof task !== "object") return false

  const candidate = task as WorkTask
  return (
    typeof candidate.id === "string" &&
    typeof candidate.title === "string" &&
    typeof candidate.scope === "string" &&
    typeof candidate.owner === "string" &&
    TASK_STATUSES.includes(candidate.status) &&
    TASK_PRIORITIES.includes(candidate.priority) &&
    typeof candidate.createdAt === "number" &&
    typeof candidate.updatedAt === "number"
  )
}
