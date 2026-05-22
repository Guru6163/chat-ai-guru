export type TaskStatus = "todo" | "in-progress" | "blocked" | "done"
export type TaskPriority = "high" | "medium" | "low"

export interface TrackingTask {
  id: string
  title: string
  scope: string
  owner: string
  status: TaskStatus
  priority: TaskPriority
  updatedAt: number
}

export interface TaskDraft {
  title: string
  scope: string
  owner: string
  status: TaskStatus
  priority: TaskPriority
}

const TASK_STORAGE_KEY = "tracking-tasks"

export const statusLabels: Record<TaskStatus, string> = {
  todo: "To do",
  "in-progress": "In progress",
  blocked: "Blocked",
  done: "Done",
}

export const priorityLabels: Record<TaskPriority, string> = {
  high: "High",
  medium: "Medium",
  low: "Low",
}

export const taskStatuses = Object.keys(statusLabels) as TaskStatus[]
export const taskPriorities = Object.keys(priorityLabels) as TaskPriority[]

export const defaultTrackingTasks: TrackingTask[] = [
  {
    id: "emal-3-define-scope",
    title: "Define task intake requirements",
    scope: "Capture the fields stakeholders need for visible ownership, priority, status, and task scope.",
    owner: "Product",
    status: "done",
    priority: "high",
    updatedAt: 1763798400000,
  },
  {
    id: "emal-3-build-tracker",
    title: "Build local task tracker",
    scope: "Add an interface for creating, updating, deleting, filtering, and persisting tasks in the app.",
    owner: "Engineering",
    status: "in-progress",
    priority: "high",
    updatedAt: 1763798400000,
  },
  {
    id: "emal-3-validate-progress",
    title: "Validate progress visibility",
    scope: "Verify the board shows counts, priorities, owners, and task statuses clearly for stakeholders.",
    owner: "QA",
    status: "todo",
    priority: "medium",
    updatedAt: 1763798400000,
  },
]

let cachedSerializedTasks: string | null = null
let cachedTasks = defaultTrackingTasks

export function createTrackingTask(draft: TaskDraft): TrackingTask {
  return {
    ...draft,
    id: crypto.randomUUID(),
    updatedAt: Date.now(),
  }
}

export function sortTasksByPriority(tasks: TrackingTask[]): TrackingTask[] {
  const priorityRank: Record<TaskPriority, number> = {
    high: 0,
    medium: 1,
    low: 2,
  }

  return [...tasks].sort((first, second) => {
    const priorityDifference = priorityRank[first.priority] - priorityRank[second.priority]
    if (priorityDifference !== 0) return priorityDifference
    return second.updatedAt - first.updatedAt
  })
}

function isTrackingTask(value: unknown): value is TrackingTask {
  if (!value || typeof value !== "object") return false
  const task = value as Partial<TrackingTask>

  return (
    typeof task.id === "string" &&
    typeof task.title === "string" &&
    typeof task.scope === "string" &&
    typeof task.owner === "string" &&
    typeof task.updatedAt === "number" &&
    taskStatuses.includes(task.status as TaskStatus) &&
    taskPriorities.includes(task.priority as TaskPriority)
  )
}

export const taskStorage = {
  getTasks(): TrackingTask[] {
    try {
      if (typeof localStorage === "undefined") return defaultTrackingTasks

      const data = localStorage.getItem(TASK_STORAGE_KEY)
      if (data === cachedSerializedTasks) return cachedTasks
      if (!data) {
        cachedSerializedTasks = null
        cachedTasks = defaultTrackingTasks
        return cachedTasks
      }

      const parsed = JSON.parse(data)
      if (!Array.isArray(parsed)) return defaultTrackingTasks

      cachedSerializedTasks = data
      cachedTasks = parsed.filter(isTrackingTask)
      return cachedTasks
    } catch (error) {
      console.error("Error reading tracking tasks:", error)
      return defaultTrackingTasks
    }
  },

  saveTasks(tasks: TrackingTask[]): void {
    try {
      if (typeof localStorage === "undefined") return

      const serializedTasks = JSON.stringify(tasks)
      localStorage.setItem(TASK_STORAGE_KEY, serializedTasks)
      cachedSerializedTasks = serializedTasks
      cachedTasks = tasks
    } catch (error) {
      console.error("Error saving tracking tasks:", error)
    }
  },
}
