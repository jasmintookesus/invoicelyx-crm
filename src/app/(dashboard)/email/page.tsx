"use client"

import { useState, useEffect } from "react"
import { Card, CardContent } from "@/components/ui/card"
import { Button } from "@/components/ui/button"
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
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Mail, Edit } from "lucide-react"
import { EmailTemplate } from "@/types"
import { getEmailTemplates, updateEmailTemplate, createEmailTemplate } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"

export default function EmailPage() {
  const { addToast } = useToast()

  const [templates, setTemplates] = useState<EmailTemplate[]>([])
  const [loading, setLoading] = useState(true)
  const [saving, setSaving] = useState(false)
  const [creating, setCreating] = useState(false)

  const [selectedTemplate, setSelectedTemplate] = useState<EmailTemplate | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)

  // Edit form state
  const [editName, setEditName] = useState("")
  const [editSubject, setEditSubject] = useState("")
  const [editContent, setEditContent] = useState("")
  const [editEnabled, setEditEnabled] = useState(false)

  // Create form state
  const [newName, setNewName] = useState("")
  const [newEventType, setNewEventType] = useState("")
  const [newSubject, setNewSubject] = useState("")
  const [newContent, setNewContent] = useState("")
  const [newEnabled, setNewEnabled] = useState(true)

  useEffect(() => {
    fetchTemplates()
  }, [])

  async function fetchTemplates() {
    try {
      setLoading(true)
      const data = await getEmailTemplates()
      setTemplates(data)
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to load email templates",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      })
    } finally {
      setLoading(false)
    }
  }

  function openEditDialog(template: EmailTemplate) {
    setSelectedTemplate(template)
    setEditName(template.name)
    setEditSubject(template.subject)
    setEditContent(template.content)
    setEditEnabled(template.enabled)
  }

  function closeEditDialog() {
    setSelectedTemplate(null)
  }

  async function handleSaveTemplate() {
    if (!selectedTemplate) return

    try {
      setSaving(true)
      const updated = await updateEmailTemplate(selectedTemplate.id, {
        name: editName,
        subject: editSubject,
        content: editContent,
        enabled: editEnabled,
      })
      setTemplates(prev =>
        prev.map(t => (t.id === updated.id ? updated : t))
      )
      closeEditDialog()
      addToast({
        type: "success",
        title: "Template updated",
        description: `"${updated.name}" has been saved.`,
      })
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to update template",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      })
    } finally {
      setSaving(false)
    }
  }

  function openCreateDialog() {
    setNewName("")
    setNewEventType("")
    setNewSubject("")
    setNewContent("")
    setNewEnabled(true)
    setShowCreateDialog(true)
  }

  function closeCreateDialog() {
    setShowCreateDialog(false)
  }

  async function handleCreateTemplate() {
    try {
      setCreating(true)
      const created = await createEmailTemplate({
        name: newName,
        eventType: newEventType,
        subject: newSubject,
        content: newContent,
        enabled: newEnabled,
      })
      setTemplates(prev => [...prev, created])
      closeCreateDialog()
      addToast({
        type: "success",
        title: "Template created",
        description: `"${created.name}" has been created.`,
      })
    } catch (error) {
      addToast({
        type: "error",
        title: "Failed to create template",
        description: error instanceof Error ? error.message : "An unexpected error occurred",
      })
    } finally {
      setCreating(false)
    }
  }

  return (
    <div className="p-6 lg:p-8 space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Email Templates</h1>
          <p className="text-muted-foreground mt-1">
            Manage automated email templates
          </p>
        </div>
        <Button onClick={openCreateDialog}>
          <Plus className="h-4 w-4 mr-2" />
          New Template
        </Button>
      </div>

      {/* Email Templates Table */}
      <Card>
        <CardContent className="p-0">
          {loading ? (
            <div className="p-4 space-y-3">
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
              <Skeleton className="h-10 w-full" />
            </div>
          ) : templates.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-12 px-4 text-center">
              <Mail className="h-12 w-12 text-muted-foreground/50 mb-4" />
              <h3 className="text-lg font-semibold">No email templates</h3>
              <p className="text-muted-foreground mt-1">
                Create your first email template to get started.
              </p>
              <Button onClick={openCreateDialog} className="mt-4">
                <Plus className="h-4 w-4 mr-2" />
                New Template
              </Button>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Name</TableHead>
                  <TableHead>Event Type</TableHead>
                  <TableHead>Subject</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[100px]">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {templates.map((template) => (
                  <TableRow key={template.id}>
                    <TableCell className="font-medium">{template.name}</TableCell>
                    <TableCell>
                      <Badge variant="outline">{template.eventType}</Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">
                      {template.subject}
                    </TableCell>
                    <TableCell>
                      {template.enabled ? (
                        <Badge variant="default">Active</Badge>
                      ) : (
                        <Badge variant="secondary">Disabled</Badge>
                      )}
                    </TableCell>
                    <TableCell>
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => openEditDialog(template)}
                      >
                        <Edit className="h-4 w-4" />
                      </Button>
                    </TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Edit Template Dialog */}
      {selectedTemplate && (
        <Dialog open={!!selectedTemplate} onOpenChange={() => setSelectedTemplate(null)}>
          <DialogContent className="max-w-2xl">
            <DialogHeader>
              <DialogTitle>Edit Email Template</DialogTitle>
              <DialogDescription>{selectedTemplate.name}</DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <div className="space-y-2">
                <Label htmlFor="name">Template Name</Label>
                <Input
                  id="name"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subject">Subject</Label>
                <Input
                  id="subject"
                  value={editSubject}
                  onChange={(e) => setEditSubject(e.target.value)}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="content">Content</Label>
                <Textarea
                  id="content"
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="min-h-[200px]"
                />
                <p className="text-xs text-muted-foreground">
                  Available variables: {"{client_name}, {invoice_number}, {total_amount}, {due_date}, {company_name}"}
                </p>
              </div>
              <div className="flex items-center space-x-2">
                <Switch
                  id="enabled"
                  checked={editEnabled}
                  onCheckedChange={setEditEnabled}
                />
                <Label htmlFor="enabled">Enable this template</Label>
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={closeEditDialog}>
                Cancel
              </Button>
              <Button onClick={handleSaveTemplate} disabled={saving}>
                {saving ? "Saving..." : "Save Changes"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Template Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl">
          <DialogHeader>
            <DialogTitle>Create Email Template</DialogTitle>
            <DialogDescription>Create a new email template</DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="newName">Template Name</Label>
              <Input
                id="newName"
                placeholder="Payment Reminder"
                value={newName}
                onChange={(e) => setNewName(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="eventType">Event Type</Label>
              <Input
                id="eventType"
                placeholder="payment_reminder"
                value={newEventType}
                onChange={(e) => setNewEventType(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newSubject">Subject</Label>
              <Input
                id="newSubject"
                placeholder="Reminder: Invoice {invoice_number}"
                value={newSubject}
                onChange={(e) => setNewSubject(e.target.value)}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="newContent">Content</Label>
              <Textarea
                id="newContent"
                placeholder="Email content with variables..."
                className="min-h-[200px]"
                value={newContent}
                onChange={(e) => setNewContent(e.target.value)}
              />
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="newEnabled"
                checked={newEnabled}
                onCheckedChange={setNewEnabled}
              />
              <Label htmlFor="newEnabled">Enable this template</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={closeCreateDialog}>
              Cancel
            </Button>
            <Button onClick={handleCreateTemplate} disabled={creating}>
              {creating ? "Creating..." : "Create Template"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
