"use client"

import { useState, useEffect, useCallback } from "react"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Badge } from "@/components/ui/badge"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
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
import { Search, Plus, MoreVertical, DollarSign, Calendar, User, Loader2, Trash2, Edit } from "lucide-react"
import { getLeads, createLead, updateLead, deleteLead, getTeamMembers } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import { Lead, TeamMember } from "@/types"

const pipelineStages = [
  { value: "new", label: "New", color: "bg-blue-500" },
  { value: "contacted", label: "Contacted", color: "bg-yellow-500" },
  { value: "qualified", label: "Qualified", color: "bg-purple-500" },
  { value: "proposal", label: "Proposal", color: "bg-orange-500" },
  { value: "negotiation", label: "Negotiation", color: "bg-pink-500" },
  { value: "won", label: "Won", color: "bg-green-500" },
  { value: "lost", label: "Lost", color: "bg-gray-500" },
]

interface LeadFormData {
  name: string
  company: string
  email: string
  phone: string
  source: string
  status: Lead["status"]
  estimatedValue: string
  ownerId: string
  followUpDate: string
  notes: string
}

const emptyFormData: LeadFormData = {
  name: "",
  company: "",
  email: "",
  phone: "",
  source: "website",
  status: "new",
  estimatedValue: "",
  ownerId: "",
  followUpDate: "",
  notes: "",
}

export default function LeadsPage() {
  const { addToast } = useToast()
  const [leadsData, setLeadsData] = useState<Lead[]>([])
  const [teamMembers, setTeamMembers] = useState<TeamMember[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [deleting, setDeleting] = useState(false)
  const [error, setError] = useState<string | null>(null)

  const [searchQuery, setSearchQuery] = useState("")
  const [viewMode, setViewMode] = useState<"list" | "pipeline">("list")
  const [selectedLead, setSelectedLead] = useState<Lead | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [showDeleteDialog, setShowDeleteDialog] = useState(false)
  const [leadToDelete, setLeadToDelete] = useState<Lead | null>(null)

  const [formData, setFormData] = useState<LeadFormData>(emptyFormData)
  const [formErrors, setFormErrors] = useState<Partial<Record<keyof LeadFormData, string>>>({})

  const getTeamMemberName = useCallback((ownerId: string) => {
    const member = teamMembers.find(m => m.id === ownerId)
    if (member) return `${member.firstName} ${member.lastName}`
    return "Unassigned"
  }, [teamMembers])

  const fetchLeads = useCallback(async () => {
    try {
      setLoading(true)
      setError(null)
      const [leadsResult, teamResult] = await Promise.all([
        getLeads(),
        getTeamMembers(),
      ])
      setLeadsData(leadsResult)
      setTeamMembers(teamResult)
    } catch (err: any) {
      const message = err?.message || "Failed to load leads"
      setError(message)
      addToast({ type: "error", title: "Error", description: message })
    } finally {
      setLoading(false)
    }
  }, [addToast])

  useEffect(() => {
    fetchLeads()
  }, [fetchLeads])

  const validateForm = (): boolean => {
    const errors: Partial<Record<keyof LeadFormData, string>> = {}
    if (!formData.name.trim()) errors.name = "Name is required"
    if (!formData.email.trim()) {
      errors.email = "Email is required"
    } else if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(formData.email)) {
      errors.email = "Invalid email address"
    }
    if (formData.estimatedValue && isNaN(Number(formData.estimatedValue))) {
      errors.estimatedValue = "Must be a valid number"
    }
    setFormErrors(errors)
    return Object.keys(errors).length === 0
  }

  const handleCreateLead = async () => {
    if (!validateForm()) return

    try {
      setSaving(true)
      const newLead = await createLead({
        name: formData.name.trim(),
        company: formData.company.trim() || undefined,
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        source: formData.source,
        status: formData.status,
        estimatedValue: formData.estimatedValue ? Number(formData.estimatedValue) : undefined,
        ownerId: formData.ownerId || undefined,
        followUpDate: formData.followUpDate || undefined,
        notes: formData.notes.trim() || undefined,
      })
      setLeadsData(prev => [newLead, ...prev])
      setShowCreateDialog(false)
      setFormData(emptyFormData)
      setFormErrors({})
      addToast({ type: "success", title: "Lead created", description: `${newLead.name} has been added to your pipeline.` })
    } catch (err: any) {
      addToast({ type: "error", title: "Failed to create lead", description: err?.message || "An error occurred" })
    } finally {
      setSaving(false)
    }
  }

  const handleEditLead = async () => {
    if (!selectedLead || !validateForm()) return

    try {
      setSaving(true)
      const updatedLead = await updateLead(selectedLead.id, {
        name: formData.name.trim(),
        company: formData.company.trim() || undefined,
        email: formData.email.trim(),
        phone: formData.phone.trim() || undefined,
        source: formData.source,
        status: formData.status,
        estimatedValue: formData.estimatedValue ? Number(formData.estimatedValue) : undefined,
        ownerId: formData.ownerId || undefined,
        followUpDate: formData.followUpDate || undefined,
        notes: formData.notes.trim() || undefined,
      })
      setLeadsData(prev => prev.map(l => l.id === updatedLead.id ? updatedLead : l))
      setSelectedLead(updatedLead)
      setShowEditDialog(false)
      addToast({ type: "success", title: "Lead updated", description: `${updatedLead.name} has been updated.` })
    } catch (err: any) {
      addToast({ type: "error", title: "Failed to update lead", description: err?.message || "An error occurred" })
    } finally {
      setSaving(false)
    }
  }

  const handleDeleteLead = async () => {
    if (!leadToDelete) return

    try {
      setDeleting(true)
      await deleteLead(leadToDelete.id)
      setLeadsData(prev => prev.filter(l => l.id !== leadToDelete.id))
      if (selectedLead?.id === leadToDelete.id) {
        setSelectedLead(null)
      }
      setShowDeleteDialog(false)
      setLeadToDelete(null)
      addToast({ type: "success", title: "Lead deleted", description: `${leadToDelete.name} has been removed.` })
    } catch (err: any) {
      addToast({ type: "error", title: "Failed to delete lead", description: err?.message || "An error occurred" })
    } finally {
      setDeleting(false)
    }
  }

  const openEditDialog = (lead: Lead) => {
    setFormData({
      name: lead.name || "",
      company: lead.company || "",
      email: lead.email || "",
      phone: lead.phone || "",
      source: lead.source || "website",
      status: lead.status || "new",
      estimatedValue: lead.estimatedValue?.toString() || "",
      ownerId: lead.ownerId || "",
      followUpDate: lead.followUpDate || "",
      notes: lead.notes || "",
    })
    setFormErrors({})
    setSelectedLead(lead)
    setShowEditDialog(true)
  }

  const filteredLeads = leadsData.filter(
    (lead) =>
      lead.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.company?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      lead.email.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getLeadsByStatus = (status: string) => {
    return filteredLeads.filter((lead) => lead.status === status)
  }

  // Loading skeleton
  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <div className="h-9 w-32 bg-muted rounded animate-pulse" />
            <div className="h-4 w-64 bg-muted rounded animate-pulse mt-2" />
          </div>
          <div className="h-10 w-28 bg-muted rounded animate-pulse" />
        </div>
        <div className="flex items-center gap-4">
          <div className="h-10 flex-1 max-w-md bg-muted rounded animate-pulse" />
          <div className="h-10 w-32 bg-muted rounded animate-pulse" />
        </div>
        <Card>
          <CardContent className="p-0">
            <div className="p-4 space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="flex items-center gap-4">
                  <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                  <div className="h-4 w-24 bg-muted rounded animate-pulse" />
                  <div className="h-4 w-16 bg-muted rounded animate-pulse" />
                  <div className="h-4 w-20 bg-muted rounded animate-pulse" />
                  <div className="h-4 w-24 bg-muted rounded animate-pulse" />
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>
    )
  }

  // Error state
  if (error && leadsData.length === 0) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
            <p className="text-muted-foreground mt-1">
              Track and manage your sales pipeline
            </p>
          </div>
        </div>
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">Failed to load leads. Please try again.</p>
            <Button onClick={fetchLeads} variant="outline">
              <Loader2 className="h-4 w-4 mr-2" />
              Retry
            </Button>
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
          <h1 className="text-3xl font-bold tracking-tight">Leads</h1>
          <p className="text-muted-foreground mt-1">
            Track and manage your sales pipeline
          </p>
        </div>
        <Button onClick={() => {
          setFormData(emptyFormData)
          setFormErrors({})
          setShowCreateDialog(true)
        }}>
          <Plus className="h-4 w-4 mr-2" />
          New Lead
        </Button>
      </div>

      {/* Controls */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search leads..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <Tabs value={viewMode} onValueChange={(v) => setViewMode(v as "list" | "pipeline")}>
          <TabsList>
            <TabsTrigger value="list">List</TabsTrigger>
            <TabsTrigger value="pipeline">Pipeline</TabsTrigger>
          </TabsList>
        </Tabs>
      </div>

      {/* Empty State */}
      {leadsData.length === 0 && (
        <Card>
          <CardContent className="p-8 text-center">
            <p className="text-muted-foreground mb-4">No leads yet. Create your first lead to get started.</p>
            <Button onClick={() => {
              setFormData(emptyFormData)
              setFormErrors({})
              setShowCreateDialog(true)
            }}>
              <Plus className="h-4 w-4 mr-2" />
              New Lead
            </Button>
          </CardContent>
        </Card>
      )}

      {/* List View */}
      {viewMode === "list" && leadsData.length > 0 && (
        <Card>
          <CardContent className="p-0">
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Lead Name</TableHead>
                  <TableHead>Company</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Value</TableHead>
                  <TableHead>Owner</TableHead>
                  <TableHead>Follow-up</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredLeads.map((lead) => (
                  <TableRow
                    key={lead.id}
                    className="cursor-pointer hover:bg-muted/50"
                    onClick={() => setSelectedLead(lead)}
                  >
                    <TableCell>
                      <div className="font-medium">{lead.name}</div>
                      <div className="text-sm text-muted-foreground">{lead.email}</div>
                    </TableCell>
                    <TableCell>{lead.company || "-"}</TableCell>
                    <TableCell>
                      <Badge
                        variant={
                          lead.status === "won"
                            ? "default"
                            : lead.status === "lost"
                            ? "secondary"
                            : "outline"
                        }
                      >
                        {lead.status}
                      </Badge>
                    </TableCell>
                    <TableCell>
                      {lead.estimatedValue ? (
                        <div className="flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {lead.estimatedValue.toLocaleString()}
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {lead.ownerId ? getTeamMemberName(lead.ownerId) : "Unassigned"}
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {lead.followUpDate ? (
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {lead.followUpDate}
                        </div>
                      ) : (
                        "-"
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={(e) => {
                          e.stopPropagation()
                          setLeadToDelete(lead)
                          setShowDeleteDialog(true)
                        }}
                      >
                        <MoreVertical className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
                {filteredLeads.length === 0 && searchQuery && (
                  <TableRow>
                    <TableCell colSpan={7} className="text-center py-8 text-muted-foreground">
                      No leads found matching "{searchQuery}"
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      )}

      {/* Pipeline View */}
      {viewMode === "pipeline" && (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 xl:grid-cols-7 gap-4">
          {pipelineStages.map((stage) => {
            const stageLeads = getLeadsByStatus(stage.value)
            const totalValue = stageLeads.reduce(
              (sum, lead) => sum + (lead.estimatedValue || 0),
              0
            )

            return (
              <Card key={stage.value} className="flex flex-col">
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-sm font-semibold">{stage.label}</CardTitle>
                    <Badge variant="outline">{stageLeads.length}</Badge>
                  </div>
                  <CardDescription className="text-xs">
                    ${totalValue.toLocaleString()}
                  </CardDescription>
                </CardHeader>
                <CardContent className="flex-1 overflow-y-auto space-y-2 p-3 pt-0">
                  {stageLeads.map((lead) => (
                    <div
                      key={lead.id}
                      onClick={() => setSelectedLead(lead)}
                      className="p-3 border rounded-lg cursor-pointer hover:bg-muted/50 transition-colors"
                    >
                      <div className="font-medium text-sm">{lead.name}</div>
                      <div className="text-xs text-muted-foreground mt-1">
                        {lead.company}
                      </div>
                      {lead.estimatedValue && (
                        <div className="text-xs font-semibold mt-2 flex items-center gap-1">
                          <DollarSign className="h-3 w-3" />
                          {lead.estimatedValue.toLocaleString()}
                        </div>
                      )}
                    </div>
                  ))}
                  {stageLeads.length === 0 && (
                    <div className="text-center text-xs text-muted-foreground py-8">
                      No leads
                    </div>
                  )}
                </CardContent>
              </Card>
            )
          })}
        </div>
      )}

      {/* Lead Detail Dialog */}
      {selectedLead && (
        <Dialog open={!!selectedLead} onOpenChange={() => setSelectedLead(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle className="text-2xl">{selectedLead.name}</DialogTitle>
              <DialogDescription>Lead details and information</DialogDescription>
            </DialogHeader>

            <div className="space-y-4">
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Company</Label>
                  <div className="mt-1 font-medium">{selectedLead.company || "-"}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Status</Label>
                  <div className="mt-1">
                    <Badge
                      variant={
                        selectedLead.status === "won"
                          ? "default"
                          : selectedLead.status === "lost"
                          ? "secondary"
                          : "outline"
                      }
                    >
                      {selectedLead.status}
                    </Badge>
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Email</Label>
                  <div className="mt-1">{selectedLead.email}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Phone</Label>
                  <div className="mt-1">{selectedLead.phone || "-"}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Source</Label>
                  <div className="mt-1">{selectedLead.source}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Estimated Value</Label>
                  <div className="mt-1 font-semibold">
                    ${selectedLead.estimatedValue?.toLocaleString() || "0"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Owner</Label>
                  <div className="mt-1 flex items-center gap-1">
                    <User className="h-3 w-3" />
                    {selectedLead.ownerId
                      ? getTeamMemberName(selectedLead.ownerId)
                      : "Unassigned"}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Follow-up Date</Label>
                  <div className="mt-1">
                    {selectedLead.followUpDate ? (
                      <div className="flex items-center gap-1">
                        <Calendar className="h-3 w-3" />
                        {selectedLead.followUpDate}
                      </div>
                    ) : (
                      "-"
                    )}
                  </div>
                </div>
                <div className="col-span-2">
                  <Label className="text-xs text-muted-foreground">Notes</Label>
                  <div className="mt-1 text-sm text-muted-foreground">
                    {selectedLead.notes || "-"}
                  </div>
                </div>
              </div>
            </div>

            <DialogFooter>
              <Button
                variant="destructive"
                onClick={() => {
                  setLeadToDelete(selectedLead)
                  setShowDeleteDialog(true)
                }}
              >
                <Trash2 className="h-4 w-4 mr-2" />
                Delete
              </Button>
              <Button variant="outline" onClick={() => openEditDialog(selectedLead)}>
                <Edit className="h-4 w-4 mr-2" />
                Edit
              </Button>
              <Button variant="outline" onClick={() => setSelectedLead(null)}>
                Close
              </Button>
              {selectedLead.status !== "won" && selectedLead.status !== "lost" && (
                <Button>Convert to Client</Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Lead Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create New Lead</DialogTitle>
            <DialogDescription>Add a new lead to your pipeline</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-name">Lead Name</Label>
                <Input
                  id="create-name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
                {formErrors.name && <p className="text-xs text-red-500">{formErrors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-company">Company</Label>
                <Input
                  id="create-company"
                  placeholder="Acme Corp"
                  value={formData.company}
                  onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-email">Email</Label>
                <Input
                  id="create-email"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />
                {formErrors.email && <p className="text-xs text-red-500">{formErrors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-phone">Phone</Label>
                <Input
                  id="create-phone"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-source">Source</Label>
                <Select
                  value={formData.source}
                  onValueChange={(val) => setFormData(prev => ({ ...prev, source: val ?? prev.source }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="cold_call">Cold Call</SelectItem>
                    <SelectItem value="conference">Conference</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-value">Estimated Value</Label>
                <Input
                  id="create-value"
                  type="number"
                  placeholder="10000"
                  value={formData.estimatedValue}
                  onChange={(e) => setFormData(prev => ({ ...prev, estimatedValue: e.target.value }))}
                />
                {formErrors.estimatedValue && <p className="text-xs text-red-500">{formErrors.estimatedValue}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="create-status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val) => setFormData(prev => ({ ...prev, status: val as Lead["status"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelineStages.map(stage => (
                      <SelectItem key={stage.value} value={stage.value}>{stage.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="create-followup">Follow-up Date</Label>
                <Input
                  id="create-followup"
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, followUpDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="create-notes">Notes</Label>
              <Textarea
                id="create-notes"
                placeholder="Additional notes about this lead..."
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleCreateLead} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Lead
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Lead Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Lead</DialogTitle>
            <DialogDescription>Update lead information</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-name">Lead Name</Label>
                <Input
                  id="edit-name"
                  placeholder="John Doe"
                  value={formData.name}
                  onChange={(e) => setFormData(prev => ({ ...prev, name: e.target.value }))}
                />
                {formErrors.name && <p className="text-xs text-red-500">{formErrors.name}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-company">Company</Label>
                <Input
                  id="edit-company"
                  placeholder="Acme Corp"
                  value={formData.company}
                  onChange={(e) => setFormData(prev => ({ ...prev, company: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-email">Email</Label>
                <Input
                  id="edit-email"
                  type="email"
                  placeholder="john@example.com"
                  value={formData.email}
                  onChange={(e) => setFormData(prev => ({ ...prev, email: e.target.value }))}
                />
                {formErrors.email && <p className="text-xs text-red-500">{formErrors.email}</p>}
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-phone">Phone</Label>
                <Input
                  id="edit-phone"
                  placeholder="+1 (555) 000-0000"
                  value={formData.phone}
                  onChange={(e) => setFormData(prev => ({ ...prev, phone: e.target.value }))}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-source">Source</Label>
                <Select
                  value={formData.source}
                  onValueChange={(val) => setFormData(prev => ({ ...prev, source: val ?? prev.source }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="website">Website</SelectItem>
                    <SelectItem value="referral">Referral</SelectItem>
                    <SelectItem value="linkedin">LinkedIn</SelectItem>
                    <SelectItem value="cold_call">Cold Call</SelectItem>
                    <SelectItem value="conference">Conference</SelectItem>
                    <SelectItem value="other">Other</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-value">Estimated Value</Label>
                <Input
                  id="edit-value"
                  type="number"
                  placeholder="10000"
                  value={formData.estimatedValue}
                  onChange={(e) => setFormData(prev => ({ ...prev, estimatedValue: e.target.value }))}
                />
                {formErrors.estimatedValue && <p className="text-xs text-red-500">{formErrors.estimatedValue}</p>}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="edit-status">Status</Label>
                <Select
                  value={formData.status}
                  onValueChange={(val) => setFormData(prev => ({ ...prev, status: val as Lead["status"] }))}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    {pipelineStages.map(stage => (
                      <SelectItem key={stage.value} value={stage.value}>{stage.label}</SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="edit-followup">Follow-up Date</Label>
                <Input
                  id="edit-followup"
                  type="date"
                  value={formData.followUpDate}
                  onChange={(e) => setFormData(prev => ({ ...prev, followUpDate: e.target.value }))}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="edit-notes">Notes</Label>
              <Textarea
                id="edit-notes"
                placeholder="Additional notes about this lead..."
                value={formData.notes}
                onChange={(e) => setFormData(prev => ({ ...prev, notes: e.target.value }))}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)} disabled={saving}>
              Cancel
            </Button>
            <Button onClick={handleEditLead} disabled={saving}>
              {saving && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Delete Confirmation Dialog */}
      <Dialog open={showDeleteDialog} onOpenChange={setShowDeleteDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Delete Lead</DialogTitle>
            <DialogDescription>
              Are you sure you want to delete <strong>{leadToDelete?.name}</strong>? This action cannot be undone.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter>
            <Button variant="outline" onClick={() => {
              setShowDeleteDialog(false)
              setLeadToDelete(null)
            }} disabled={deleting}>
              Cancel
            </Button>
            <Button variant="destructive" onClick={handleDeleteLead} disabled={deleting}>
              {deleting && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Delete
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
