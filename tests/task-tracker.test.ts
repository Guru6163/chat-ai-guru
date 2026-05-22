import assert from "node:assert/strict"
import test from "node:test"
import {
  DEFAULT_TASKS,
  createTask,
  getProgress,
  getTaskCounts,
  parseStoredTasks,
  sortTasks,
  updateTask,
} from "../lib/task-tracker.ts"
import type { WorkTask } from "../lib/task-tracker.ts"

const baseTask: WorkTask = {
  id: "base",
  title: "Base task",
  scope: "A scoped task",
  owner: "Delivery",
  status: "todo",
  priority: "medium",
  createdAt: 1,
  updatedAt: 1,
}

test("creates scoped tasks with visible ownership and priority", () => {
  const task = createTask(
    {
      title: "Publish roadmap",
      scope: "Share delivery milestones with stakeholders",
      owner: "Product",
      priority: "high",
    },
    123
  )

  assert.deepEqual(task, {
    id: "task-123",
    title: "Publish roadmap",
    scope: "Share delivery milestones with stakeholders",
    owner: "Product",
    status: "todo",
    priority: "high",
    createdAt: 123,
    updatedAt: 123,
  })
})

test("updates status while preserving original task creation metadata", () => {
  const updated = updateTask([baseTask], "base", { status: "done", owner: "Engineering" }, 99)

  assert.equal(updated[0].createdAt, 1)
  assert.equal(updated[0].updatedAt, 99)
  assert.equal(updated[0].status, "done")
  assert.equal(updated[0].owner, "Engineering")
})

test("summarizes task progress and status counts", () => {
  const tasks: WorkTask[] = [
    baseTask,
    { ...baseTask, id: "second", status: "done" },
    { ...baseTask, id: "third", status: "blocked" },
  ]

  assert.equal(getProgress(tasks), 33)
  assert.deepEqual(getTaskCounts(tasks), {
    todo: 1,
    "in-progress": 0,
    blocked: 1,
    done: 1,
  })
})

test("sorts active and high priority work first", () => {
  const tasks: WorkTask[] = [
    { ...baseTask, id: "done", status: "done", priority: "high", updatedAt: 5 },
    { ...baseTask, id: "todo-low", status: "todo", priority: "low", updatedAt: 6 },
    { ...baseTask, id: "active", status: "in-progress", priority: "medium", updatedAt: 1 },
    { ...baseTask, id: "blocked", status: "blocked", priority: "high", updatedAt: 2 },
  ]

  assert.deepEqual(sortTasks(tasks).map((task) => task.id), ["active", "blocked", "todo-low", "done"])
})

test("falls back to default tasks for missing or invalid storage", () => {
  assert.equal(parseStoredTasks(null), DEFAULT_TASKS)
  assert.equal(parseStoredTasks("not-json"), DEFAULT_TASKS)
  assert.equal(parseStoredTasks(JSON.stringify([{ ...baseTask, status: "invalid" }])), DEFAULT_TASKS)
})
