"use client"

import { FormEvent, useEffect, useMemo, useState } from "react"
import { ClipboardList, Plus, RotateCcw } from "lucide-react"
import { Badge } from "@/components/ui/badge"
import { Button } from "@/components/ui/button"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Input } from "@/components/ui/input"
import { Progress } from "@/components/ui/progress"
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select"
import { Textarea } from "@/components/ui/textarea"
import {
  DEFAULT_TASKS,
  TASK_PRIORITIES,
  TASK_PRIORITY_LABELS,
  TASK_STATUSES,
  TASK_STATUS_LABELS,
  TASK_STORAGE_KEY,
  TaskPriority,
  TaskStatus,
  WorkTask,
  createTask,
  getProgress,
  getTaskCounts,
  parseStoredTasks,
  sortTasks,
  updateTask,
} from "@/lib/task-tracker"

const emptyTask = {
  title: "",
  scope: "",
  owner: "",
  priority: "medium" as TaskPriority,
}

const statusBadgeVariant: Record<TaskStatus, "default" | "secondary" | "destructive" | "outline"> = {
  todo: "outline",
  "in-progress": "default",
  blocked: "destructive",
  done: "secondary",
}

export function TaskTracker() {
  const [tasks, setTasks] = useState<WorkTask[] | null>(null)
  const [newTask, setNewTask] = useState(emptyTask)

  useEffect(() => {
    queueMicrotask(() => {
      setTasks(parseStoredTasks(localStorage.getItem(TASK_STORAGE_KEY)))
    })
  }, [])

  useEffect(() => {
    if (!tasks) return
    localStorage.setItem(TASK_STORAGE_KEY, JSON.stringify(tasks))
  }, [tasks])

  const visibleTasks = tasks ?? DEFAULT_TASKS
  const sortedTasks = useMemo(() => sortTasks(visibleTasks), [visibleTasks])
  const counts = useMemo(() => getTaskCounts(visibleTasks), [visibleTasks])
  const progress = useMemo(() => getProgress(visibleTasks), [visibleTasks])

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault()

    const title = newTask.title.trim()
    const scope = newTask.scope.trim()
    const owner = newTask.owner.trim()
    if (!title || !scope || !owner) return

    setTasks((currentTasks) => [createTask({ title, scope, owner, priority: newTask.priority }), ...(currentTasks ?? DEFAULT_TASKS)])
    setNewTask(emptyTask)
  }

  const handleTaskUpdate = (taskId: string, patch: Partial<Pick<WorkTask, "owner" | "priority" | "status">>) => {
    setTasks((currentTasks) => updateTask(currentTasks ?? DEFAULT_TASKS, taskId, patch))
  }

  const handleReset = () => {
    setTasks(DEFAULT_TASKS)
  }

  return (
    <div className="h-full overflow-y-auto bg-background px-4 py-6 sm:px-8">
      <div className="mx-auto flex max-w-7xl flex-col gap-6">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div className="space-y-2">
            <div className="inline-flex items-center gap-2 rounded-full border bg-muted px-3 py-1 text-sm text-muted-foreground">
              <ClipboardList className="size-4" />
              EMAL-3 tracking tool
            </div>
            <div>
              <h1 className="text-3xl font-bold tracking-tight">Work tracker</h1>
              <p className="max-w-2xl text-muted-foreground">
                Keep tasks visible, scoped, prioritized, and owned so stakeholders can follow delivery progress.
              </p>
            </div>
          </div>
          <Button variant="outline" onClick={handleReset}>
            <RotateCcw className="size-4" />
            Reset defaults
          </Button>
        </div>

        <div className="grid gap-4 md:grid-cols-4">
          <Card className="md:col-span-2">
            <CardHeader>
              <CardTitle>{progress}% complete</CardTitle>
              <CardDescription>{counts.done} of {visibleTasks.length} tasks done</CardDescription>
            </CardHeader>
            <CardContent>
              <Progress value={progress} aria-label="Task completion progress" />
            </CardContent>
          </Card>
          {TASK_STATUSES.map((status) => (
            <Card key={status} className="gap-2 py-4">
              <CardHeader className="px-4">
                <CardDescription>{TASK_STATUS_LABELS[status]}</CardDescription>
                <CardTitle className="text-2xl">{counts[status]}</CardTitle>
              </CardHeader>
            </Card>
          ))}
        </div>

        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_22rem]">
          <div className="space-y-4">
            {sortedTasks.map((task) => (
              <Card key={task.id}>
                <CardHeader className="gap-3">
                  <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
                    <div className="space-y-2">
                      <CardTitle>{task.title}</CardTitle>
                      <CardDescription>{task.scope}</CardDescription>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Badge variant={statusBadgeVariant[task.status]}>{TASK_STATUS_LABELS[task.status]}</Badge>
                      <Badge variant="outline">{TASK_PRIORITY_LABELS[task.priority]} priority</Badge>
                    </div>
                  </div>
                </CardHeader>
                <CardContent>
                  <div className="grid gap-3 sm:grid-cols-3">
                    <label className="space-y-1 text-sm font-medium">
                      <span>Owner</span>
                      <Input
                        value={task.owner}
                        onChange={(event) => handleTaskUpdate(task.id, { owner: event.target.value })}
                        aria-label={`Owner for ${task.title}`}
                      />
                    </label>
                    <label className="space-y-1 text-sm font-medium">
                      <span>Status</span>
                      <Select value={task.status} onValueChange={(status: TaskStatus) => handleTaskUpdate(task.id, { status })}>
                        <SelectTrigger className="w-full" aria-label={`Status for ${task.title}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TASK_STATUSES.map((status) => (
                            <SelectItem key={status} value={status}>{TASK_STATUS_LABELS[status]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>
                    <label className="space-y-1 text-sm font-medium">
                      <span>Priority</span>
                      <Select
                        value={task.priority}
                        onValueChange={(priority: TaskPriority) => handleTaskUpdate(task.id, { priority })}
                      >
                        <SelectTrigger className="w-full" aria-label={`Priority for ${task.title}`}>
                          <SelectValue />
                        </SelectTrigger>
                        <SelectContent>
                          {TASK_PRIORITIES.map((priority) => (
                            <SelectItem key={priority} value={priority}>{TASK_PRIORITY_LABELS[priority]}</SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </label>
                  </div>
                </CardContent>
              </Card>
            ))}
          </div>

          <Card className="h-fit">
            <CardHeader>
              <CardTitle>Add task</CardTitle>
              <CardDescription>Define scope, ownership, and priority before tracking begins.</CardDescription>
            </CardHeader>
            <CardContent>
              <form className="space-y-4" onSubmit={handleSubmit}>
                <label className="space-y-1 text-sm font-medium">
                  <span>Title</span>
                  <Input
                    value={newTask.title}
                    onChange={(event) => setNewTask((task) => ({ ...task, title: event.target.value }))}
                    placeholder="Review release notes"
                    required
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  <span>Scope</span>
                  <Textarea
                    value={newTask.scope}
                    onChange={(event) => setNewTask((task) => ({ ...task, scope: event.target.value }))}
                    placeholder="Describe what is included and what success looks like"
                    required
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  <span>Owner</span>
                  <Input
                    value={newTask.owner}
                    onChange={(event) => setNewTask((task) => ({ ...task, owner: event.target.value }))}
                    placeholder="Team or person"
                    required
                  />
                </label>
                <label className="space-y-1 text-sm font-medium">
                  <span>Priority</span>
                  <Select
                    value={newTask.priority}
                    onValueChange={(priority: TaskPriority) => setNewTask((task) => ({ ...task, priority }))}
                  >
                    <SelectTrigger className="w-full" aria-label="New task priority">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent>
                      {TASK_PRIORITIES.map((priority) => (
                        <SelectItem key={priority} value={priority}>{TASK_PRIORITY_LABELS[priority]}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </label>
                <Button className="w-full" type="submit">
                  <Plus className="size-4" />
                  Add task
                </Button>
              </form>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  )
}
