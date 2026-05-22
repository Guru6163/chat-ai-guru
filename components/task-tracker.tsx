"use client"

import { FormEvent, useMemo, useState, useSyncExternalStore } from "react"
import { CheckCircle2, ClipboardList, Plus, Trash2 } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import {
  Card,
  CardAction,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Progress } from "@/components/ui/progress"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  createTrackingTask,
  priorityLabels,
  sortTasksByPriority,
  statusLabels,
  taskPriorities,
  taskStatuses,
  taskStorage,
  TaskDraft,
  TaskPriority,
  TaskStatus,
  TrackingTask,
} from "@/lib/tasks"
import { cn } from "@/lib/utils"

const emptyDraft: TaskDraft = {
  title: "",
  scope: "",
  owner: "",
  status: "todo",
  priority: "medium",
}

const statusTone: Record<TaskStatus, string> = {
  todo: "bg-secondary text-secondary-foreground",
  "in-progress": "bg-blue-500/15 text-blue-700 dark:text-blue-300",
  blocked: "bg-destructive/15 text-destructive",
  done: "bg-emerald-500/15 text-emerald-700 dark:text-emerald-300",
}

const priorityTone: Record<TaskPriority, string> = {
  high: "border-red-500/40 text-red-700 dark:text-red-300",
  medium: "border-amber-500/40 text-amber-700 dark:text-amber-300",
  low: "border-slate-500/40 text-muted-foreground",
}

const taskChangeEvent = "tracking-tasks-change"

function subscribeToTasks(onStoreChange: () => void) {
  window.addEventListener("storage", onStoreChange)
  window.addEventListener(taskChangeEvent, onStoreChange)

  return () => {
    window.removeEventListener("storage", onStoreChange)
    window.removeEventListener(taskChangeEvent, onStoreChange)
  }
}

function emitTaskChange() {
  window.dispatchEvent(new Event(taskChangeEvent))
}

export function TaskTracker() {
  const tasks = useSyncExternalStore(subscribeToTasks, taskStorage.getTasks, taskStorage.getTasks)
  const [draft, setDraft] = useState<TaskDraft>(emptyDraft)
  const [statusFilter, setStatusFilter] = useState<TaskStatus | "all">("all")

  const filteredTasks = useMemo(() => {
    const visibleTasks = statusFilter === "all" ? tasks : tasks.filter((task) => task.status === statusFilter)
    return sortTasksByPriority(visibleTasks)
  }, [statusFilter, tasks])

  const completedCount = tasks.filter((task) => task.status === "done").length
  const blockedCount = tasks.filter((task) => task.status === "blocked").length
  const progressValue = tasks.length > 0 ? Math.round((completedCount / tasks.length) * 100) : 0

  const updateTasks = (nextTasks: TrackingTask[]) => {
    taskStorage.saveTasks(nextTasks)
    emitTaskChange()
  }

  const handleAddTask = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const trimmedDraft = {
      ...draft,
      title: draft.title.trim(),
      scope: draft.scope.trim(),
      owner: draft.owner.trim(),
    }

    if (!trimmedDraft.title || !trimmedDraft.scope || !trimmedDraft.owner) return

    updateTasks([createTrackingTask(trimmedDraft), ...tasks])
    setDraft(emptyDraft)
  }

  const handleTaskChange = (taskId: string, updates: Partial<Pick<TrackingTask, "owner" | "priority" | "status">>) => {
    updateTasks(
      tasks.map((task) =>
        task.id === taskId
          ? {
              ...task,
              ...updates,
              updatedAt: Date.now(),
            }
          : task
      )
    )
  }

  const handleDeleteTask = (taskId: string) => {
    updateTasks(tasks.filter((task) => task.id !== taskId))
  }

  return (
    <div className="flex-1 overflow-auto bg-background">
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 px-4 py-6 lg:px-8">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <p className="text-sm font-medium text-muted-foreground">Tracking tool</p>
            <h1 className="text-3xl font-semibold tracking-tight">Task visibility board</h1>
            <p className="mt-2 max-w-2xl text-sm text-muted-foreground">
              Define scoped work, assign ownership, prioritize tasks, and keep status visible for stakeholders.
            </p>
          </div>
          <Badge variant="outline" className="w-fit gap-2 px-3 py-1.5">
            <CheckCircle2 className="size-4" /> {progressValue}% complete
          </Badge>
        </div>

        <div className="grid gap-4 md:grid-cols-3">
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Total tasks</CardDescription>
              <CardTitle className="text-3xl">{tasks.length}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Blocked</CardDescription>
              <CardTitle className="text-3xl">{blockedCount}</CardTitle>
            </CardHeader>
          </Card>
          <Card>
            <CardHeader className="pb-2">
              <CardDescription>Progress</CardDescription>
              <CardTitle className="text-3xl">{completedCount}/{tasks.length}</CardTitle>
            </CardHeader>
            <CardContent>
              <Progress value={progressValue} aria-label="Task completion progress" />
            </CardContent>
          </Card>
        </div>

        <div className="grid gap-6 lg:grid-cols-[360px_1fr]">
          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Add a task</CardTitle>
              <CardDescription>Capture scope, owner, priority, and starting status.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="grid gap-4" onSubmit={handleAddTask}>
                <div className="grid gap-2">
                  <Label htmlFor="task-title">Task title</Label>
                  <Input
                    id="task-title"
                    value={draft.title}
                    onChange={(event) => setDraft({ ...draft, title: event.target.value })}
                    placeholder="e.g. Add due date reminders"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="task-scope">Scope</Label>
                  <Textarea
                    id="task-scope"
                    value={draft.scope}
                    onChange={(event) => setDraft({ ...draft, scope: event.target.value })}
                    placeholder="What needs to be delivered?"
                  />
                </div>
                <div className="grid gap-2">
                  <Label htmlFor="task-owner">Owner</Label>
                  <Input
                    id="task-owner"
                    value={draft.owner}
                    onChange={(event) => setDraft({ ...draft, owner: event.target.value })}
                    placeholder="Team or person"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div className="grid gap-2">
                    <Label>Priority</Label>
                    <Select
                      value={draft.priority}
                      onValueChange={(value) => setDraft({ ...draft, priority: value as TaskPriority })}
                    >
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {taskPriorities.map((priority) => (
                          <SelectItem key={priority} value={priority}>
                            {priorityLabels[priority]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                  <div className="grid gap-2">
                    <Label>Status</Label>
                    <Select value={draft.status} onValueChange={(value) => setDraft({ ...draft, status: value as TaskStatus })}>
                      <SelectTrigger className="w-full">
                        <SelectValue />
                      </SelectTrigger>
                      <SelectContent>
                        {taskStatuses.map((status) => (
                          <SelectItem key={status} value={status}>
                            {statusLabels[status]}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>
                </div>
                <Button type="submit" className="w-full">
                  <Plus className="size-4" /> Add task
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <div>
                <CardTitle>Tracked tasks</CardTitle>
                <CardDescription>Sorted by priority and most recent updates.</CardDescription>
              </div>
              <CardAction>
                <Select value={statusFilter} onValueChange={(value) => setStatusFilter(value as TaskStatus | "all")}>
                  <SelectTrigger className="w-[150px]">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="all">All statuses</SelectItem>
                    {taskStatuses.map((status) => (
                      <SelectItem key={status} value={status}>
                        {statusLabels[status]}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </CardAction>
            </CardHeader>
            <CardContent className="grid gap-3">
              {filteredTasks.length === 0 ? (
                <div className="flex min-h-48 flex-col items-center justify-center rounded-lg border border-dashed text-center text-muted-foreground">
                  <ClipboardList className="mb-3 size-8" />
                  <p className="font-medium">No tasks match this filter</p>
                  <p className="text-sm">Add a task or change the status filter.</p>
                </div>
              ) : (
                filteredTasks.map((task) => (
                  <article key={task.id} className="rounded-lg border bg-card p-4 shadow-xs">
                    <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                      <div className="min-w-0 flex-1">
                        <div className="flex flex-wrap items-center gap-2">
                          <h2 className="font-semibold">{task.title}</h2>
                          <Badge className={cn("border-0", statusTone[task.status])}>{statusLabels[task.status]}</Badge>
                          <Badge variant="outline" className={priorityTone[task.priority]}>
                            {priorityLabels[task.priority]}
                          </Badge>
                        </div>
                        <p className="mt-2 text-sm text-muted-foreground">{task.scope}</p>
                      </div>
                      <Button variant="ghost" size="icon-sm" aria-label={`Delete ${task.title}`} onClick={() => handleDeleteTask(task.id)}>
                        <Trash2 className="size-4" />
                      </Button>
                    </div>
                    <div className="mt-4 grid gap-3 md:grid-cols-3">
                      <div className="grid gap-2">
                        <Label htmlFor={`${task.id}-owner`}>Owner</Label>
                        <Input
                          id={`${task.id}-owner`}
                          value={task.owner}
                          onChange={(event) => handleTaskChange(task.id, { owner: event.target.value })}
                        />
                      </div>
                      <div className="grid gap-2">
                        <Label>Priority</Label>
                        <Select value={task.priority} onValueChange={(value) => handleTaskChange(task.id, { priority: value as TaskPriority })}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {taskPriorities.map((priority) => (
                              <SelectItem key={priority} value={priority}>
                                {priorityLabels[priority]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                      <div className="grid gap-2">
                        <Label>Status</Label>
                        <Select value={task.status} onValueChange={(value) => handleTaskChange(task.id, { status: value as TaskStatus })}>
                          <SelectTrigger className="w-full">
                            <SelectValue />
                          </SelectTrigger>
                          <SelectContent>
                            {taskStatuses.map((status) => (
                              <SelectItem key={status} value={status}>
                                {statusLabels[status]}
                              </SelectItem>
                            ))}
                          </SelectContent>
                        </Select>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
