"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog"
import { Label } from "@/components/ui/label"
import { Textarea } from "@/components/ui/textarea"
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Search, Plus, CheckSquare, Calendar, User, Trash2, Edit } from "lucide-react"
import { getTasks, createTask, updateTask, deleteTask, getProjects } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import { Task, Project, TeamMember } from "@/types"

export default function TasksPage() {
  const [tasks, setTasks] = useState<(Task & { project?: Project, assignee?: TeamMember })[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"list" | "board">("board")
  const [selectedTask, setSelectedTask] = useState<(Task & { project?: Project, assignee?: TeamMember }) | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [saving, setSaving] = useState(false)
  const { addToast } = useToast()

  // Create form state
  const [createForm, setCreateForm] = useState({
    title: "",
    description: "",
    projectId: "",
    priority: "medium" as Task["priority"],
    dueDate: "",
  })

  // Edit form state
  const [editForm, setEditForm] = useState({
    title: "",
    description: "",
    projectId: "",
    priority: "medium" as Task["priority"],
    status: "todo" as Task["status"],
    dueDate: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const [tasksData, projectsData] = await Promise.all([
        getTasks(),
        getProjects(),
      ])
      setTasks(tasksData)
      setProjects(projectsData)
    } catch (error) {
      addToast({ type: "error", title: "Failed to load tasks", description: String(error) })
    } finally {
      setLoading(false)
    }
  }

  const filteredTasks = tasks.filter(
    (task) =>
      task.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      task.description?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getTasksByStatus = (status: string) => {
    return filteredTasks.filter((task) => task.status === status)
  }

  const getPriorityColor = (priority: string) => {
    const colors: Record<string, string> = {
      low: "bg-gray-500",
      medium: "bg-blue-500",
      high: "bg-orange-500",
      urgent: "bg-red-500",
    }
    return colors[priority] || "bg-gray-500"
  }

  const taskColumns = [
    { value: "todo", label: "To Do" },
    { value: "in_progress", label: "In Progress" },
    { value: "review", label: "Review" },
    { value: "done", label: "Done" },
  ]

  async function handleCreate() {
    if (!createForm.title.trim()) {
      addToast({ type: "warning", title: "Validation Error", description: "Task title is required" })
      return
    }
    setSaving(true)
    try {
      await createTask({
        title: createForm.title,
        description: createForm.description || undefined,
        project_id: createForm.projectId || undefined,
        priority: createForm.priority,
        status: "todo",
        due_date: createForm.dueDate || undefined,
        sort_order: 0,
      } as any)
      addToast({ type: "success", title: "Task created", description: `"${createForm.title}" has been created successfully.` })
      setShowCreateDialog(false)
      setCreateForm({ title: "", description: "", projectId: "", priority: "medium", dueDate: "" })
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to create task", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  function openEditDialog(task: Task & { project?: Project, assignee?: TeamMember }) {
    setEditForm({
      title: task.title,
      description: task.description || "",
      projectId: task.projectId || "",
      priority: task.priority,
      status: task.status,
      dueDate: task.dueDate || "",
    })
    setSelectedTask(task)
    setShowEditDialog(true)
  }

  async function handleEdit() {
    if (!selectedTask) return
    if (!editForm.title.trim()) {
      addToast({ type: "warning", title: "Validation Error", description: "Task title is required" })
      return
    }
    setSaving(true)
    try {
      await updateTask(selectedTask.id, {
        title: editForm.title,
        description: editForm.description || undefined,
        project_id: editForm.projectId || undefined,
        priority: editForm.priority,
        status: editForm.status,
        due_date: editForm.dueDate || undefined,
      } as any)
      addToast({ type: "success", title: "Task updated", description: `"${editForm.title}" has been updated successfully.` })
      setShowEditDialog(false)
      setSelectedTask(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to update task", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, title: string) {
    if (!confirm(`Are you sure you want to delete "${title}"?`)) return
    try {
      await deleteTask(id)
      addToast({ type: "success", title: "Task deleted", description: `"${title}" has been deleted.` })
      setSelectedTask(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to delete task", description: String(error) })
    }
  }

  async function handleDragStatusChange(taskId: string, newStatus: Task["status"]) {
    try {
      await updateTask(taskId, { status: newStatus } as any)
      addToast({ type: "success", title: "Task status updated" })
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to update task status", description: String(error) })
    }
  }

  // Loading skeleton
  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-8 w-48 bg-muted animate-pulse rounded" />
            <div className="h-4 w-72 bg-muted animate-pulse rounded mt-2" />
          </div>
          <div className="h-10 w-36 bg-muted animate-pulse rounded" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-10 w-96 bg-muted animate-pulse rounded" />
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-5 w-24 bg-muted animate-pulse rounded" />
              </CardHeader>
              <CardContent className="space-y-2">
                <div className="h-20 bg-muted animate-pulse rounded" />
                <div className="h-20 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Tasks</h1>
          <p className="text-muted-foreground mt-1">
            Manage and track your tasks
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Task
        </Button>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search tasks..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "list" | "board")}>
          <TabsList>
            <TabsTrigger value="board">Board</TabsTrigger>
            <TabsTrigger value="list">List</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Board View */}
      {viewMode === "board" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-4">
          {taskColumns.map((column) => {
            const columnTasks = getTasksByStatus(column.value)

            return (
              <Card 
                key={column.value} 
                className="flex flex-col"
                onDragOver={(e) => e.preventDefault()}
                onDrop={async (e) => {
                  e.preventDefault()
                  const taskId = e.dataTransfer.getData("taskId")
                  if (taskId && taskId !== e.currentTarget.dataset.lastDropped) {
                    e.currentTarget.dataset.lastDropped = taskId
                    await handleDragStatusChange(taskId, column.value as Task["status"])
                  }
                }}
              >
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{column.label}</CardTitle>
                    <Badge variant="outline">{columnTasks.length}</Badge>
                  </div>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto space-y-2 p-3 pt-0 min-h-[200px]">
                  {columnTasks.map((task) => {
                    return (
                      <div
                        key={task.id}
                        onClick={() => setSelectedTask(task)}
                        draggable
                        onDragStart={(e) => {
                          e.dataTransfer.setData("taskId", task.id)
                          e.stopPropagation()
                        }}
                        className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                      >
                        <div className="flex items-start gap-2">
                          <div className={`w-2 h-2 rounded-full mt-1.5 ${getPriorityColor(task.priority)}`}></div>
                          <div className="flex-1">
                            <div className="font-medium text-sm">{task.title}</div>
                            {task.project && (
                              <div className="text-xs text-muted-foreground mt-1">
                                {task.project.name}
                              </div>
                            )}
                            <div className="flex items-center gap-2 mt-2 text-xs text-muted-foreground">
                              {task.assignee && (
                                <div className="flex items-center gap-1">
                                  <User className="h-3 w-3" />
                                  {task.assignee.firstName} {task.assignee.lastName}
                                </div>
                              )}
                              {task.dueDate && (
                                <div className="flex items-center gap-1">
                                  <Calendar className="h-3 w-3" />
                                  {task.dueDate}
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      </div>
                    )
                  })}
                  {columnTasks.length === 0 && (
                    <div className="text-center text-xs text-muted-foreground py-8">
                      No tasks
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* List View */}
      {viewMode === "list" && (
        <div className="space-y-2">
          {filteredTasks.length === 0 ? (
            <Card>
              <CardContent className="py-12 text-center">
                <CheckSquare className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold">No tasks found</h3>
                <p className="text-muted-foreground mt-1">
                  {searchQuery ? "Try adjusting your search." : "Create your first task to get started."}
                </p>
              </CardContent>
            </Card>
          ) : (
            filteredTasks.map((task) => {
              return (
                <Card
                  key={task.id}
                  className="cursor-pointer hover:shadow-md transition-shadow"
                  onClick={() => setSelectedTask(task)}
                >
                  <CardContent className="p-4">
                    <div className="flex items-center justify-between">
                      <div className="flex items-start gap-3 flex-1">
                        <div className={`w-3 h-3 rounded-full mt-1 ${getPriorityColor(task.priority)}`}></div>
                        <div className="flex-1">
                          <div className="font-medium">{task.title}</div>
                          {task.description && (
                            <div className="text-sm text-muted-foreground mt-1">
                              {task.description}
                            </div>
                          )}
                          <div className="flex items-center gap-4 mt-2 text-xs text-muted-foreground">
                            {task.project && <span>{task.project.name}</span>}
                            {task.assignee && (
                              <span className="flex items-center gap-1">
                                <User className="h-3 w-3" />
                                {task.assignee.firstName} {task.assignee.lastName}
                              </span>
                            )}
                            {task.dueDate && (
                              <span className="flex items-center gap-1">
                                <Calendar className="h-3 w-3" />
                                {task.dueDate}
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" className="capitalize">
                        {task.status.replace("_", " ")}
                      </Badge>
                    </div>
                  </CardContent>
                </Card>
              )
            })
          )}
        </div>
      )}

      {/* Task Detail Dialog */}
      {selectedTask && (
        <Dialog open={!!selectedTask && !showEditDialog} onOpenChange={() => setSelectedTask(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedTask.title}</DialogTitle>
              <DialogDescription>Task details</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              {selectedTask.description && (
                <div>
                  <Label className="text-xs text-muted-foreground">Description</Label>
                  <div className="mt-1">{selectedTask.description}</div>
                </div>
              )}

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge variant="outline" className="capitalize">
                      {selectedTask.status.replace("_", " ")}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Priority</Label>
                  <div className="mt-1 flex items-center gap-2">
                    <div className={`w-3 h-3 rounded-full ${getPriorityColor(selectedTask.priority)}`}></div>
                    <span className="capitalize">{selectedTask.priority}</span>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Project</Label>
                  <div className="mt-1">
                    {selectedTask.project?.name || "-"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Assignee</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {selectedTask.assignee
                      ? `${selectedTask.assignee.firstName} ${selectedTask.assignee.lastName}`
                      : "Unassigned"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Due Date</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {selectedTask.dueDate || "-"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Created</Label>
                  <div className="mt-1">
                    {new Date(selectedTask.createdAt).toLocaleDateString()}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="destructive" onClick={() => handleDelete(selectedTask.id, selectedTask.title)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              <Button variant="outline" onClick={() => setSelectedTask(null)}>
                Close
              </Button>
              <Button onClick={() => openEditDialog(selectedTask)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Task
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Task Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Task</DialogTitle>
            <DialogDescription>Update task details</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-title">Title</Label>
              <Input
                id="edit-title"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-description">Description</Label>
              <Textarea
                id="edit-description"
                value={editForm.description}
                onChange={(e) => setEditForm({ ...editForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-project">Project</Label>
                <Select
                  value={editForm.projectId}
                  onValueChange={(v) => setEditForm({ ...editForm, projectId: v || "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-priority">Priority</Label>
                <Select
                  value={editForm.priority}
                  onValueChange={(v) => setEditForm({ ...editForm, priority: v as Task["priority"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(v) => setEditForm({ ...editForm, status: v as Task["status"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="todo">To Do</SelectItem>
                  <SelectItem value="in_progress">In Progress</SelectItem>
                  <SelectItem value="review">Review</SelectItem>
                  <SelectItem value="done">Done</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-dueDate">Due Date</Label>
              <Input
                id="edit-dueDate"
                type="date"
                value={editForm.dueDate}
                onChange={(e) => setEditForm({ ...editForm, dueDate: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleEdit} disabled={saving}>
              {saving ? "Saving..." : "Save Changes"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Create Task Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Task</DialogTitle>
            <DialogDescription>Add a new task</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Task title"
                value={createForm.title}
                onChange={(e) => setCreateForm({ ...createForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Task description..."
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="project">Project</Label>
                <Select
                  value={createForm.projectId}
                  onValueChange={(v) => setCreateForm({ ...createForm, projectId: v || "" })}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select project" />
                  </SelectTrigger>
                  <SelectContent>
                    {projects.map((project) => (
                      <SelectItem key={project.id} value={project.id}>
                        {project.name}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="priority">Priority</Label>
                <Select
                  value={createForm.priority}
                  onValueChange={(v) => setCreateForm({ ...createForm, priority: v as Task["priority"] })}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="low">Low</SelectItem>
                    <SelectItem value="medium">Medium</SelectItem>
                    <SelectItem value="high">High</SelectItem>
                    <SelectItem value="urgent">Urgent</SelectItem>
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="dueDate">Due Date</Label>
              <Input
                id="dueDate"
                type="date"
                value={createForm.dueDate}
                onChange={(e) => setCreateForm({ ...createForm, dueDate: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? "Creating..." : "Create Task"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
