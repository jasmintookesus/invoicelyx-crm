"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select"
import { Switch } from "@/components/ui/switch"
import { Skeleton } from "@/components/ui/skeleton"
import { Plus, Repeat, Calendar, DollarSign } from "lucide-react"
import { getRecurringInvoices, createRecurringInvoice, updateRecurringInvoice, deleteRecurringInvoice, getClients } from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { RecurringInvoice, Client } from "@/types"

export default function RecurringPage() {
  const { addToast } = useToast()
  const [loading, setLoading] = useState(true)
  const [recurringInvoices, setRecurringInvoices] = useState<RecurringInvoice[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [formData, setFormData] = useState({
    title: "",
    clientId: "",
    frequency: "monthly",
    amount: "",
    startDate: "",
    endDate: "",
    autoSend: false,
  })

  useEffect(() => {
    loadData()
  }, [])

  async function loadData() {
    try {
      setLoading(true)
      const [recurringData, clientsData] = await Promise.all([
        getRecurringInvoices(),
        getClients(),
      ])
      setRecurringInvoices(recurringData)
      setClients(clientsData)
    } catch (error) {
      console.error("Error loading data:", error)
      addToast({ type: "error", title: "Failed to load recurring invoices" })
    } finally {
      setLoading(false)
    }
  }

  async function handleCreate() {
    if (!formData.title || !formData.clientId || !formData.amount || !formData.startDate) {
      addToast({ type: "error", title: "Please fill in all required fields" })
      return
    }

    try {
      const newRecurring = await createRecurringInvoice({
        title: formData.title,
        clientId: formData.clientId,
        frequency: formData.frequency as "daily" | "weekly" | "monthly" | "quarterly" | "yearly",
        amount: parseFloat(formData.amount),
        startDate: formData.startDate,
        endDate: formData.endDate || undefined,
        nextInvoiceDate: formData.startDate,
        autoSend: formData.autoSend,
        status: "active",
      })
      setRecurringInvoices((prev) => [...prev, newRecurring])
      setShowCreateDialog(false)
      setFormData({
        title: "",
        clientId: "",
        frequency: "monthly",
        amount: "",
        startDate: "",
        endDate: "",
        autoSend: false,
      })
      addToast({ type: "success", title: "Recurring invoice created successfully" })
    } catch (error) {
      console.error("Error creating recurring invoice:", error)
      addToast({ type: "error", title: "Failed to create recurring invoice" })
    }
  }

  async function handleToggleStatus(recurring: RecurringInvoice) {
    try {
      const newStatus = recurring.status === "active" ? "paused" : "active"
      await updateRecurringInvoice(recurring.id, { status: newStatus })
      setRecurringInvoices((prev) =>
        prev.map((r) => (r.id === recurring.id ? { ...r, status: newStatus } : r))
      )
      addToast({ type: "success", title: `Recurring invoice ${newStatus}` })
    } catch (error) {
      console.error("Error updating recurring invoice:", error)
      addToast({ type: "error", title: "Failed to update recurring invoice" })
    }
  }

  async function handleDelete(id: string) {
    if (!confirm("Are you sure you want to delete this recurring invoice?")) return

    try {
      await deleteRecurringInvoice(id)
      setRecurringInvoices((prev) => prev.filter((r) => r.id !== id))
      addToast({ type: "success", title: "Recurring invoice deleted" })
    } catch (error) {
      console.error("Error deleting recurring invoice:", error)
      addToast({ type: "error", title: "Failed to delete recurring invoice" })
    }
  }

  const activeRecurring = recurringInvoices.filter((r) => r.status === "active")
  const totalMonthlyRevenue = activeRecurring
    .filter((r) => r.frequency === "monthly")
    .reduce((sum, r) => sum + Number(r.amount), 0)

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div>
          <h1 className="text-3xl font-bold tracking-tight">Recurring Invoices</h1>
          <p className="text-muted-foreground mt-1">Manage recurring invoices and subscriptions</p>
        </div>
        <Card>
          <CardContent className="p-6 space-y-3">
            {[1, 2, 3].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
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
          <h1 className="text-3xl font-bold tracking-tight">Recurring Invoices</h1>
          <p className="text-muted-foreground mt-1">
            Manage recurring invoices and subscriptions
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Recurring Invoice
        </Button>
      </div>

      {/* Summary */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Monthly Recurring Revenue</div>
              <div className="text-3xl font-bold text-green-600 mt-1">
                ${totalMonthlyRevenue.toLocaleString()}
              </div>
            </div>
            <Repeat className="h-12 w-12 text-green-600" />
          </div>
        </CardContent>
      </Card>

      {/* Recurring Invoices Table */}
      <Card>
        <CardContent className="p-0">
          {recurringInvoices.length === 0 ? (
            <div className="py-12 text-center">
              <p className="text-muted-foreground">No recurring invoices yet</p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Title</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Frequency</TableHead>
                  <TableHead>Next Invoice</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead>Auto-send</TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {recurringInvoices.map((recurring) => {
                  const client = (recurring as any).client || clients.find((c) => c.id === recurring.clientId)
                  return (
                    <TableRow key={recurring.id}>
                      <TableCell className="font-medium">{recurring.title}</TableCell>
                      <TableCell>{client?.name || "-"}</TableCell>
                      <TableCell className="capitalize">{recurring.frequency}</TableCell>
                      <TableCell>
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {recurring.nextInvoiceDate}
                        </div>
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${Number(recurring.amount).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            recurring.status === "active"
                              ? "default"
                              : recurring.status === "paused"
                              ? "secondary"
                              : "outline"
                          }
                        >
                          {recurring.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        {recurring.autoSend ? (
                          <Badge variant="default">Yes</Badge>
                        ) : (
                          <Badge variant="secondary">No</Badge>
                        )}
                      </TableCell>
                      <TableCell className="text-right">
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleToggleStatus(recurring)}
                        >
                          {recurring.status === "active" ? "Pause" : "Activate"}
                        </Button>
                        <Button
                          variant="ghost"
                          size="sm"
                          onClick={() => handleDelete(recurring.id)}
                        >
                          Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Create Recurring Invoice Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Create Recurring Invoice</DialogTitle>
            <DialogDescription>Set up a recurring invoice</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Monthly Maintenance"
                value={formData.title}
                onChange={(e) => setFormData({ ...formData, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="client">Client</Label>
              <Select
                value={formData.clientId}
                onValueChange={(value) => {
                  if (value !== null) setFormData({ ...formData, clientId: value as string })
                }}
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
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="frequency">Frequency</Label>
                <Select
                  value={formData.frequency}
                  onValueChange={(value) => {
                    if (value !== null) setFormData({ ...formData, frequency: value as "daily" | "weekly" | "monthly" | "quarterly" | "yearly" })
                  }}
                >
                  <SelectTrigger>
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="daily">Daily</SelectItem>
                    <SelectItem value="weekly">Weekly</SelectItem>
                    <SelectItem value="monthly">Monthly</SelectItem>
                    <SelectItem value="quarterly">Quarterly</SelectItem>
                    <SelectItem value="yearly">Yearly</SelectItem>
                  </SelectContent>
                </Select>
              </div>
              <div className="space-y-2">
                <Label htmlFor="amount">Amount</Label>
                <Input
                  id="amount"
                  type="number"
                  placeholder="500"
                  value={formData.amount}
                  onChange={(e) => setFormData({ ...formData, amount: e.target.value })}
                />
              </div>
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="startDate">Start Date</Label>
                <Input
                  id="startDate"
                  type="date"
                  value={formData.startDate}
                  onChange={(e) => setFormData({ ...formData, startDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="endDate">End Date (Optional)</Label>
                <Input
                  id="endDate"
                  type="date"
                  value={formData.endDate}
                  onChange={(e) => setFormData({ ...formData, endDate: e.target.value })}
                />
              </div>
            </div>
            <div className="flex items-center space-x-2">
              <Switch
                id="autoSend"
                checked={formData.autoSend}
                onCheckedChange={(checked) => setFormData({ ...formData, autoSend: checked })}
              />
              <Label htmlFor="autoSend">Auto-send invoices</Label>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreate}>Create Recurring</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
