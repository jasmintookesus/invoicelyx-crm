"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Progress } from "@/components/ui/progress"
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
import { Search, Plus, FolderKanban, Calendar, DollarSign, User, Trash2, Edit } from "lucide-react"
import { getProjects, createProject, updateProject, deleteProject, getTasks } from "@/lib/supabase/queries"
import { getClients } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import { Project, Client, Task } from "@/types"

export default function ProjectsPage() {
  const [projects, setProjects] = useState<(Project & { client?: Client })[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedProject, setSelectedProject] = useState<(Project & { client?: Client }) | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [saving, setSaving] = useState(false)
  const { addToast } = useToast()

  // Create form state
  const [createForm, setCreateForm] = useState({
    name: "",
    clientId: "",
    description: "",
    startDate: "",
    deadline: "",
    budget: "",
    revenue: "",
  })

  // Edit form state
  const [editForm, setEditForm] = useState({
    name: "",
    clientId: "",
    description: "",
    startDate: "",
    deadline: "",
    budget: "",
    revenue: "",
    status: "planning" as Project["status"],
    progress: "0",
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    setLoading(true)
    try {
      const [projectsData, clientsData, tasksData] = await Promise.all([
        getProjects(),
        getClients(),
        getTasks(),
      ])
      
      // Compute task counts for each project
      const projectsWithTaskCounts = projectsData.map(project => {
        const projectTasks = tasksData.filter(t => t.projectId === project.id)
        const completedTasks = projectTasks.filter(t => t.status === "done").length
        return {
          ...project,
          taskCount: projectTasks.length,
          completedTasks,
        }
      })
      
      setProjects(projectsWithTaskCounts)
      setClients(clientsData)
    } catch (error) {
      addToast({ type: "error", title: "Failed to load projects", description: String(error) })
    } finally {
      setLoading(false)
    }
  }

  const filteredProjects = projects.filter(
    (project) =>
      project.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      project.client?.name.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const activeProjects = projects.filter((p) => p.status === "active")
  const completedProjects = projects.filter((p) => p.status === "completed")
  const totalRevenue = projects.reduce((sum, p) => sum + (p.revenue || 0), 0)
  const totalCost = projects.reduce((sum, p) => sum + p.cost, 0)
  const totalProfit = totalRevenue - totalCost

  async function handleCreate() {
    if (!createForm.name.trim()) {
      addToast({ type: "warning", title: "Validation Error", description: "Project name is required" })
      return
    }
    setSaving(true)
    try {
      await createProject({
        name: createForm.name,
        client_id: createForm.clientId || undefined,
        description: createForm.description || undefined,
        start_date: createForm.startDate || undefined,
        deadline: createForm.deadline || undefined,
        budget: createForm.budget ? Number(createForm.budget) : undefined,
        revenue: createForm.revenue ? Number(createForm.revenue) : undefined,
        status: "planning",
        progress: 0,
        cost: 0,
      } as any)
      addToast({ type: "success", title: "Project created", description: `"${createForm.name}" has been created successfully.` })
      setShowCreateDialog(false)
      setCreateForm({ name: "", clientId: "", description: "", startDate: "", deadline: "", budget: "", revenue: "" })
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to create project", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  function openEditDialog(project: Project & { client?: Client }) {
    setEditForm({
      name: project.name,
      clientId: project.clientId || "",
      description: project.description || "",
      startDate: project.startDate || "",
      deadline: project.deadline || "",
      budget: String(project.budget || ""),
      revenue: String(project.revenue || ""),
      status: project.status,
      progress: String(project.progress),
    })
    setSelectedProject(project)
    setShowEditDialog(true)
  }

  async function handleEdit() {
    if (!selectedProject) return
    if (!editForm.name.trim()) {
      addToast({ type: "warning", title: "Validation Error", description: "Project name is required" })
      return
    }
    setSaving(true)
    try {
      await updateProject(selectedProject.id, {
        name: editForm.name,
        client_id: editForm.clientId || undefined,
        description: editForm.description || undefined,
        start_date: editForm.startDate || undefined,
        deadline: editForm.deadline || undefined,
        budget: editForm.budget ? Number(editForm.budget) : undefined,
        revenue: editForm.revenue ? Number(editForm.revenue) : undefined,
        status: editForm.status,
        progress: Number(editForm.progress),
      } as any)
      addToast({ type: "success", title: "Project updated", description: `"${editForm.name}" has been updated successfully.` })
      setShowEditDialog(false)
      setSelectedProject(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to update project", description: String(error) })
    } finally {
      setSaving(false)
    }
  }

  async function handleDelete(id: string, name: string) {
    if (!confirm(`Are you sure you want to delete "${name}"?`)) return
    try {
      await deleteProject(id)
      addToast({ type: "success", title: "Project deleted", description: `"${name}" has been deleted.` })
      setSelectedProject(null)
      await loadData()
    } catch (error) {
      addToast({ type: "error", title: "Failed to delete project", description: String(error) })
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
        <div className="grid gap-4 md:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <div className="h-4 w-24 bg-muted animate-pulse rounded" />
              </CardHeader>
              <CardContent>
                <div className="h-8 w-16 bg-muted animate-pulse rounded" />
              </CardContent>
            </Card>
          ))}
        </div>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {[1, 2, 3].map((i) => (
            <Card key={i}>
              <CardHeader>
                <div className="h-5 w-32 bg-muted animate-pulse rounded" />
                <div className="h-4 w-24 bg-muted animate-pulse rounded mt-1" />
              </CardHeader>
              <CardContent className="space-y-4">
                <div className="h-2 w-full bg-muted animate-pulse rounded" />
                <div className="grid grid-cols-2 gap-4">
                  <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                  <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                  <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                  <div className="h-4 w-16 bg-muted animate-pulse rounded" />
                </div>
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
          <h1 className="text-3xl font-bold tracking-tight">Projects</h1>
          <p className="text-muted-foreground mt-1">
            Manage your projects and track progress
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Project
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-4">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Active Projects</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{activeProjects.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Completed</CardTitle>
            <FolderKanban className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{completedProjects.length}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Revenue</CardTitle>
            <DollarSign className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">${totalRevenue.toLocaleString()}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total Profit</CardTitle>
            <DollarSign className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">
              ${totalProfit.toLocaleString()}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search projects..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Projects Grid */}
      {filteredProjects.length === 0 ? (
        <Card>
          <CardContent className="py-12 text-center">
            <FolderKanban className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
            <h3 className="text-lg font-semibold">No projects found</h3>
            <p className="text-muted-foreground mt-1">
              {searchQuery ? "Try adjusting your search." : "Create your first project to get started."}
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filteredProjects.map((project) => {
            const profit = (project.revenue || 0) - project.cost

            return (
              <Card
                key={project.id}
                className="cursor-pointer hover:shadow-lg transition-shadow"
                onClick={() => setSelectedProject(project)}
              >
                <CardHeader>
                  <div className="flex items-start justify-between">
                    <div className="flex-1">
                      <CardTitle className="text-lg">{project.name}</CardTitle>
                      <CardDescription className="mt-1">{project.client?.name}</CardDescription>
                    </div>
                    <Badge
                      variant={
                        project.status === "active"
                          ? "default"
                          : project.status === "completed"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {project.status}
                    </Badge>
                  </div>
                </CardHeader>
                <CardContent className="space-y-4">
                  {/* Progress */}
                  <div>
                    <div className="flex justify-between text-sm mb-2">
                      <span className="text-muted-foreground">Progress</span>
                      <span className="font-medium">{project.progress}%</span>
                    </div>
                    <Progress value={project.progress} className="h-2" />
                  </div>

                  {/* Details */}
                  <div className="grid grid-cols-2 gap-4 text-sm">
                    <div>
                      <div className="text-muted-foreground">Budget</div>
                      <div className="font-medium">
                        ${project.budget?.toLocaleString() || "0"}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Profit</div>
                      <div className={`font-medium ${profit >= 0 ? "text-green-600" : "text-red-600"}`}>
                        ${profit.toLocaleString()}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Tasks</div>
                      <div className="font-medium">
                        {project.completedTasks}/{project.taskCount}
                      </div>
                    </div>
                    <div>
                      <div className="text-muted-foreground">Deadline</div>
                      <div className="font-medium flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {project.deadline || "-"}
                      </div>
                    </div>
                  </div>
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Project Detail Dialog */}
      {selectedProject && (
        <Dialog open={!!selectedProject && !showEditDialog} onOpenChange={() => setSelectedProject(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl">{selectedProject.name}</DialogTitle>
                  <DialogDescription>
                    {selectedProject.client?.name}
                  </DialogDescription>
                </div>
                <Badge
                  variant={
                    selectedProject.status === "active"
                      ? "default"
                      : selectedProject.status === "completed"
                      ? "secondary"
                      : "outline"
                  }
                >
                  {selectedProject.status}
                </Badge>
              </div>
            </DialogHeader>

            <div className="space-y-6">
              {/* Description */}
              {selectedProject.description && (
                <div>
                  <Label className="text-xs text-muted-foreground">Description</Label>
                  <div className="mt-1">{selectedProject.description}</div>
                </div>
              )}

              {/* Progress */}
              <div>
                <div className="flex justify-between text-sm mb-2">
                  <span className="text-muted-foreground">Progress</span>
                  <span className="font-medium">{selectedProject.progress}%</span>
                </div>
                <Progress value={selectedProject.progress} className="h-3" />
              </div>

              {/* Details Grid */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label className="text-xs text-muted-foreground">Start Date</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {selectedProject.startDate || "-"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Deadline</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <Calendar className="h-3 w-3" />
                    {selectedProject.deadline || "-"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Budget</Label>
                  <div className="mt-1 font-medium">
                    ${selectedProject.budget?.toLocaleString() || "0"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Revenue</Label>
                  <div className="mt-1 font-medium">
                    ${selectedProject.revenue?.toLocaleString() || "0"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Cost</Label>
                  <div className="mt-1 font-medium">${selectedProject.cost.toLocaleString()}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Profit</Label>
                  <div className={`mt-1 font-bold ${
                    (selectedProject.revenue || 0) - selectedProject.cost >= 0
                      ? "text-green-600"
                      : "text-red-600"
                  }`}>
                    ${((selectedProject.revenue || 0) - selectedProject.cost).toLocaleString()}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Tasks</Label>
                  <div className="mt-1 font-medium">
                    {selectedProject.completedTasks} / {selectedProject.taskCount} completed
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Owner</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {selectedProject.ownerId || "Unassigned"}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button variant="destructive" onClick={() => handleDelete(selectedProject.id, selectedProject.name)}>
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              <Button variant="outline" onClick={() => setSelectedProject(null)}>
                Close
              </Button>
              <Button onClick={() => openEditDialog(selectedProject)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit Project
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Edit Project Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Edit Project</DialogTitle>
            <DialogDescription>Update project details</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="edit-name">Project Name</Label>
              <Input
                id="edit-name"
                value={editForm.name}
                onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-client">Client</Label>
              <Select
                value={editForm.clientId}
                onValueChange={(v) => setEditForm({ ...editForm, clientId: v || "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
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
            <div className="space-y-2">
              <Label htmlFor="edit-status">Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(v) => setEditForm({ ...editForm, status: v as Project["status"] })}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="planning">Planning</SelectItem>
                  <SelectItem value="active">Active</SelectItem>
                  <SelectItem value="on_hold">On Hold</SelectItem>
                  <SelectItem value="completed">Completed</SelectItem>
                  <SelectItem value="cancelled">Cancelled</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-startDate">Start Date</Label>
                <Input
                  id="edit-startDate"
                  type="date"
                  value={editForm.startDate}
                  onChange={(e) => setEditForm({ ...editForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-deadline">Deadline</Label>
                <Input
                  id="edit-deadline"
                  type="date"
                  value={editForm.deadline}
                  onChange={(e) => setEditForm({ ...editForm, deadline: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-budget">Budget</Label>
                <Input
                  id="edit-budget"
                  type="number"
                  value={editForm.budget}
                  onChange={(e) => setEditForm({ ...editForm, budget: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-revenue">Revenue</Label>
                <Input
                  id="edit-revenue"
                  type="number"
                  value={editForm.revenue}
                  onChange={(e) => setEditForm({ ...editForm, revenue: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-progress">Progress (%)</Label>
              <Input
                id="edit-progress"
                type="number"
                min="0"
                max="100"
                value={editForm.progress}
                onChange={(e) => setEditForm({ ...editForm, progress: e.target.value })}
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

      {/* Create Project Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create New Project</DialogTitle>
            <DialogDescription>Start a new project</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="name">Project Name</Label>
              <Input
                id="name"
                placeholder="Website Redesign"
                value={createForm.name}
                onChange={(e) => setCreateForm({ ...createForm, name: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client">Client</Label>
              <Select
                value={createForm.clientId}
                onValueChange={(v) => setCreateForm({ ...createForm, clientId: v || "" })}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select a client" />
                </SelectTrigger>
                <SelectContent>
                  {clients.map((client) => (
                    <SelectItem key={client.id} value={client.id}>
                      {client.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="description">Description</Label>
              <Textarea
                id="description"
                placeholder="Project description..."
                value={createForm.description}
                onChange={(e) => setCreateForm({ ...createForm, description: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={createForm.startDate}
                  onChange={(e) => setCreateForm({ ...createForm, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="deadline">Deadline</Label>
                <Input
                  id="deadline"
                  type="date"
                  value={createForm.deadline}
                  onChange={(e) => setCreateForm({ ...createForm, deadline: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="budget">Budget</Label>
                <Input
                  id="budget"
                  type="number"
                  placeholder="10000"
                  value={createForm.budget}
                  onChange={(e) => setCreateForm({ ...createForm, budget: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="revenue">Revenue</Label>
                <Input
                  id="revenue"
                  type="number"
                  placeholder="15000"
                  value={createForm.revenue}
                  onChange={(e) => setCreateForm({ ...createForm, revenue: e.target.value })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate} disabled={saving}>
              {saving ? "Creating..." : "Create Project"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
