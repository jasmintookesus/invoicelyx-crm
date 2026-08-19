"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table"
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
import { Switch } from "@/components/ui/switch"
import { Search, Plus, Clock, Play, Square, Trash2, Edit } from "lucide-react"
import {
  getTimeEntries,
  createTimeEntry,
  updateTimeEntry,
  deleteTimeEntry,
  getProjects,
  getTasks,
} from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import { TimeEntry, Project, Task } from "@/types"

export default function TimeTrackingPage() {
  const [timeEntries, setTimeEntries] = useState<(TimeEntry & { project?: Project, task?: Task })[]>([])
  const [projects, setProjects] = useState<Project[]>([])
  const [tasks, setTasks] = useState<Task[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [selectedEntry, setSelectedEntry] = useState<(TimeEntry & { project?: Project, task?: Task }) | null>(null)
  const [saving, setSaving] = useState(false)
  const { addToast } = useToast()

  // Timer state
  const [isTimerRunning, setIsTimerRunning] = useState(false)
  const [timerStartTime, setTimerStartTime] = useState<string>("")
  const [timerProjectId, setTimerProjectId] = useState("")
  const [timerTaskId, setTimerTaskId] = useState("")
  const [timerDescription, setTimerDescription] = useState("")
  const [elapsedSeconds, setElapsedSeconds] = useState(0)

  // Create form state
  const [createForm, setCreateForm] = useState({
    projectId: "",
    taskId: "",
    description: "",
    startTime: "",
    endTime: "",
    billable: true,
    hourlyRate: "",
  })

  // Edit form state
  const [editForm, setEditForm] = useState({
    projectId: "",
    taskId: "",
    description: "",
    startTime: "",
    endTime: "",
    billable: true,
    hourlyRate: "",
  })

  useEffect(() => {
    loadData()
  }, [])

  // Timer effect
  useEffect(() => {
    let interval: NodeJS.Timeout | null = null
    if (isTimerRunning && timerStartTime) {
      interval = setInterval(() => {
        const start = new Date(timerStartTime).getTime()
        const now = new Date().getTime()
        const elapsed = Math.floor((now - start) / 1000)
        setElapsedSeconds(elapsed)
      }, 1000)
    }
    return () => {
      if (interval) clearInterval(interval)
    }
  }, [isTimerRunning, timerStartTime])

  async function loadData() {
    setLoading(true)
    try {
      const [entriesData, projectsData, tasksData] = await Promise.all([
        getTimeEntries(),
        getProjects(),
        getTasks(),
      ])
      setTimeEntries(entriesData)
      setProjects(projectsData)
      setTasks(tasksData)
    } catch (error) {
      addToast({ type: "error", title: "Failed to load time entries", description: String(error) })
    } finally {
      setLoading(false)
    }
  }

  const filteredEntries = timeEntries.filter(
    (entry) =>
      entry.description?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      entry.project?.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalMinutes = timeEntries.reduce((sum, e) => sum + (e.durationMinutes || 0), 0)
  const totalHours = Math.floor(totalMinutes / 60)
  const remainingMinutes = totalMinutes % 60
  const totalBillable = timeEntries
    .filter((e) => e.billable)
    .reduce((sum, e) => sum + (e.durationMinutes || 0), 0)
  const billableHours = Math.floor(totalBillable / 60)
  const billableRemainingMinutes = totalBillable % 60

  function calculateDuration(start: string, end: string): number {
    if (!start || !end) return 0
    const startDate = new Date(start)
    const endDate = new Date(end)
    const diffMs = endDate.getTime() - startDate.getTime()
    return Math.max(0, Math.round(diffMs / 60000))
  }

  async function handleCreate() {
    if (!createForm.startTime) {
      addToast({ type: "warning", title: "Validation Error", description: "Start time is required" })
      return
    }
    setSaving(true)
    try {
      const duration = calculateDuration(createForm.startTime, createForm.endTime)
      await createTimeEntry({
        project_id: createForm.projectId || undefined,
        task_id: createForm.taskId || undefined,
        description: createForm.description || undefined,
        start_time: createForm.startTime,
        end_time: createForm.endTime || undefined,
        duration_minutes: duration,
        billable: createForm.billable,
        hourly_rate: createForm.hourlyRate ? Number(createForm.hourlyRate) : undefined,
      } as any)
      addToast({ type: "success", title: "Time entry created", description: "Your time entry has been logged." })
      setShowCreateDialog(false)
      setCreateForm({ projectId: "", taskId: "", description: "", startTime: "", endTime: "", billable: true, hourlyRate: "" })
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to create time entry", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  function openEditDialog(entry: TimeEntry & { project?: Project, task?: Task }) {
    setEditForm({
      projectId: entry.projectId || "",
      taskId: entry.taskId || "",
      description: entry.description || "",
      startTime: entry.startTime?.slice(0, 16) || "",
      endTime: entry.endTime?.slice(0, 16) || "",
      billable: entry.billable,
      hourlyRate: String(entry.hourlyRate || ""),
    })
    setSelectedEntry(entry)
    setShowEditDialog(true)
  }

  async function handleEdit() {
    if (!selectedEntry) return
    if (!editForm.startTime) {
      addToast({ type: "warning", title: "Validation Error", description: "Start time is required" })
      return
    }
    setSaving(true)
    try {
      const duration = calculateDuration(editForm.startTime, editForm.endTime)
      await updateTimeEntry(selectedEntry.id, {
        project_id: editForm.projectId || undefined,
        task_id: editForm.taskId || undefined,
        description: editForm.description || undefined,
        start_time: editForm.startTime,
        end_time: editForm.endTime || undefined,
        duration_minutes: duration,
        billable: editForm.billable,
        hourly_rate: editForm.hourlyRate ? Number(editForm.hourlyRate) : undefined,
      } as any)
      addToast({ type: "success", title: "Time entry updated" })
      setShowEditDialog(false)
      setSelectedEntry(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to update time entry", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this time entry?")) return
    try {
      await deleteTimeEntry(id)
      addToast({ type: "success", title: "Time entry deleted" })
      setSelectedEntry(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to delete time entry", description: String(error) })
    }
  }

  function startTimer() {
    const now = new Date().toISOString()
    setTimerStartTime(now)
    setIsTimerRunning(true)
    setElapsedSeconds(0)
    addToast({ type: "success", title: "Timer started" })
  }

  async function stopTimer() {
    if (!timerStartTime) return
    
    const endTime = new Date().toISOString()
    const duration = calculateDuration(timerStartTime, endTime)
    
    setSaving(true)
    try {
      await createTimeEntry({
        project_id: timerProjectId || undefined,
        task_id: timerTaskId || undefined,
        description: timerDescription || undefined,
        start_time: timerStartTime,
        end_time: endTime,
        duration_minutes: duration,
        billable: true,
        hourly_rate: undefined,
      } as any)
      
      addToast({ type: "success", title: "Timer stopped", description: `Logged ${duration} minutes` })
      
      // Reset timer state
      setIsTimerRunning(false)
      setTimerStartTime("")
      setTimerProjectId("")
      setTimerTaskId("")
      setTimerDescription("")
      setElapsedSeconds(0)
      
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to save time entry", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  function formatTimerDisplay(seconds: number): string {
    const hours = Math.floor(seconds / 3600)
    const minutes = Math.floor((seconds % 3600) / 60)
    const secs = seconds % 60
    return `${hours.toString().padStart(2, '0')}:${minutes.toString().padStart(2, '0')}:${secs.toString().padStart(2, '0')}`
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
          <div className="h-10 w-40 bg-muted animate-pulse rounded" />
        </div>
        <div className="grid gap-4 md:grid-cols-2">
          {[1, 2].map((i) => (
            <Card key={i}>
              <CardContent className="pt-6">
                <div className="flex items-center justify-between">
                  <div>
                    <div className="h-4 w-24 bg-muted animate-pulse rounded" />
                    <div className="h-8 w-32 bg-muted animate-pulse rounded mt-2" />
                  </div>
                  <div className="h-12 w-12 bg-muted animate-pulse rounded" />
                </div>
              </CardContent>
            </Card>
          ))}
        </div>
        <Card>
          <CardContent className="p-4 space-y-3">
            {[1, 2, 3, 4, 5].map((i) => (
              <div key={i} className="h-12 bg-muted animate-pulse rounded" />
            ))}
          </CardContent>
        </Card>
      </div>
    )
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Time Tracking</h1>
          <p className="text-muted-foreground mt-1">
            Track time spent on projects and tasks
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Add Time Entry
        </Button>
      </div>

      {/* Timer Card */}
      <Card className="border-primary/50 bg-primary/5">
        <CardContent className="pt-6">
          <div className="flex flex-col md:flex-row items-center gap-4">
            <div className="flex-1 w-full space-y-3">
              <Input
                placeholder="What are you working on?"
                value={timerDescription}
                onChange={(e) => setTimerDescription(e.target.value)}
                disabled={isTimerRunning}
                className="text-lg"
              />
              <div className="flex gap-3">
                <Select
                  value={timerProjectId}
                  onValueChange={(v) => setTimerProjectId(v || "")}
                  disabled={isTimerRunning}
                >
                  <SelectTrigger className="flex-1">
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
                <Select
                  value={timerTaskId}
                  onValueChange={(v) => setTimerTaskId(v || "")}
                  disabled={isTimerRunning}
                >
                  <SelectTrigger className="flex-1">
                    <SelectValue placeholder="Select task (optional)" />
                  </SelectTrigger>
                  <SelectContent>
                    {tasks.map((task) => (
                      <SelectItem key={task.id} value={task.id}>
                        {task.title}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <div className="flex items-center gap-4">
              <div className="text-4xl font-mono font-bold tabular-nums min-w-[180px] text-center">
                {formatTimerDisplay(elapsedSeconds)}
              </div>
              {!isTimerRunning ? (
                <Button size="lg" onClick={startTimer} className="h-14 w-14 rounded-full">
                  <Play className="h-6 w-6 ml-0.5" />
                </Button>
              ) : (
                <Button size="lg" variant="destructive" onClick={stopTimer} disabled={saving} className="h-14 w-14 rounded-full">
                  <Square className="h-5 w-5" />
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>

      {/* Summary Cards */}
      <div className="grid gap-4 md:grid-cols-2">
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Total Time</div>
                <div className="text-3xl font-bold mt-1">
                  {totalHours}h {remainingMinutes}m
                </div>
              </div>
              <Clock className="h-12 w-12 text-muted-foreground" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="text-sm text-muted-foreground">Billable Time</div>
                <div className="text-3xl font-bold text-green-600 mt-1">
                  {billableHours}h {billableRemainingMinutes}m
                </div>
              </div>
              <Clock className="h-12 w-12 text-green-600" />
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search time entries..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Time Entries Table */}
      <Card>
        <CardContent className="p-0">
          {filteredEntries.length === 0 ? (
            <div className="py-12 text-center">
              <Clock className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No time entries found</h3>
              <p className="text-muted-foreground mt-1">
                {searchQuery ? "Try adjusting your search." : "Log your first time entry to get started."}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Project</TableHead>
                  <TableHead>Task</TableHead>
                  <TableHead>Description</TableHead>
                  <TableHead>Duration</TableHead>
                  <TableHead>Billable</TableHead>
                  <TableHead>Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEntries.map((entry) => {
                  const hours = Math.floor((entry.durationMinutes || 0) / 60)
                  const mins = (entry.durationMinutes || 0) % 60

                  return (
                    <TableRow key={entry.id}>
                      <TableCell>
                        {new Date(entry.startTime).toLocaleDateString()}
                      </TableCell>
                      <TableCell className="font-medium">{entry.project?.name || "-"}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {entry.task?.title || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {entry.description || "-"}
                      </TableCell>
                      <TableCell className="font-medium">
                        {hours}h {mins}m
                      </TableCell>
                      <TableCell>
                        {entry.billable ? (
                          <Badge variant="default">Billable</Badge>
                        ) : (
                          <Badge variant="secondary">Non-billable</Badge>
                        )}
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => openEditDialog(entry)}
                          >
                            <Edit className="h-4 w-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={() => handleDelete(entry.id)}
                          >
                            <Trash2 className="h-4 w-4 text-red-500" />
                          </Button>
                        </div>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Time Entry Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Time Entry</DialogTitle>
            <DialogDescription>Update your time entry</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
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
              <Label htmlFor="edit-task">Task (Optional)</Label>
              <Select
                value={editForm.taskId}
                onValueChange={(v) => setEditForm({ ...editForm, taskId: v || "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select task" />
                </SelectTrigger>
                <SelectContent>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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
                <Label htmlFor="edit-startTime">Start Time</Label>
                <Input
                  id="edit-startTime"
                  type="datetime-local"
                  value={editForm.startTime}
                  onChange={(e) => setEditForm({ ...editForm, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-endTime">End Time</Label>
                <Input
                  id="edit-endTime"
                  type="datetime-local"
                  value={editForm.endTime}
                  onChange={(e) => setEditForm({ ...editForm, endTime: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="edit-billable"
                checked={editForm.billable}
                onCheckedChange={(checked) => setEditForm({ ...editForm, billable: checked })}
              />
              <Label htmlFor="edit-billable">Billable</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-hourlyRate">Hourly Rate</Label>
              <Input
                id="edit-hourlyRate"
                type="number"
                placeholder="85"
                value={editForm.hourlyRate}
                onChange={(e) => setEditForm({ ...editForm, hourlyRate: e.target.value })}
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

      {/* Create Time Entry Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Add Time Entry</DialogTitle>
            <DialogDescription>Log time spent on work</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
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
              <Label htmlFor="task">Task (Optional)</Label>
              <Select
                value={createForm.taskId}
                onValueChange={(v) => setCreateForm({ ...createForm, taskId: v || "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select task" />
                </SelectTrigger>
                <SelectContent>
                  {tasks.map((task) => (
                    <SelectItem key={task.id} value={task.id}>
                      {task.title}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="What did you work on?"
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startTime">Start Time</Label>
                <Input
                  id="startTime"
                  type="datetime-local"
                  value={createForm.startTime}
                  onChange={(e) => setCreateForm({ ...createForm, startTime: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endTime">End Time</Label>
                <Input
                  id="endTime"
                  type="datetime-local"
                  value={createForm.endTime}
                  onChange={(e) => setCreateForm({ ...createForm, endTime: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="billable"
                checked={createForm.billable}
                onCheckedChange={(checked) => setCreateForm({ ...createForm, billable: checked })}
              />
              <Label htmlFor="billable">Billable</Label>
            </div>
            <div className="space-y-2">
              <Label htmlFor="hourlyRate">Hourly Rate</Label>
              <Input
                id="hourlyRate"
                type="number"
                placeholder="85"
                value={createForm.hourlyRate}
                onChange={(e) => setCreateForm({ ...createForm, hourlyRate: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? "Saving..." : "Save Entry"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
