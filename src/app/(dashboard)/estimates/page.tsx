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
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu"
import {
  Search,
  Plus,
  MoreVertical,
  FileText,
  Calendar,
  Trash2,
  Edit,
  Send,
  CheckCircle,
  XCircle,
  Copy,
  Receipt,
  Loader2,
} from "lucide-react"
import {
  getEstimates,
  createEstimate,
  updateEstimate,
  deleteEstimate,
  getClients,
} from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"

// DB row type (snake_case as returned by Supabase)
interface EstimateRow {
  id: string
  estimate_number: string
  client_id: string
  title?: string
  status: string
  issue_date: string
  expiry_date?: string
  items?: any[]
  subtotal: number
  discount: number
  tax: number
  total: number
  notes?: string
  terms?: string
  created_at: string
  client?: ClientRow
}

interface ClientRow {
  id: string
  name: string
  email?: string
}

export default function EstimatesPage() {
  const { addToast } = useToast()
  const [estimates, setEstimates] = useState<EstimateRow[]>([])
  const [clients, setClients] = useState<ClientRow[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [selectedEstimate, setSelectedEstimate] = useState<EstimateRow | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editEstimate, setEditEstimate] = useState<EstimateRow | null>(null)
  const [creating, setCreating] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Create form state
  const [newEstimate, setNewEstimate] = useState({
    clientId: "",
    title: "",
    issueDate: "",
    expiryDate: "",
    notes: "",
    terms: "",
  })
  const [lineItems, setLineItems] = useState([
    { description: "", quantity: 1, rate: 0, discount: 0, tax: 0 },
  ])

  // Edit form state
  const [editForm, setEditForm] = useState({
    title: "",
    status: "",
    notes: "",
    terms: "",
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [estimatesData, clientsData] = await Promise.all([
        getEstimates(),
        getClients(),
      ])
      setEstimates(estimatesData as any as EstimateRow[])
      setClients(clientsData as any as ClientRow[])
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to load estimates", description: error.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredEstimates = estimates.filter(
    (estimate) =>
      estimate.estimate_number?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      estimate.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      estimate.client?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const getStatusBadge = (status: string) => {
    switch (status) {
      case "accepted":
        return "default"
      case "declined":
      case "expired":
        return "destructive"
      default:
        return "secondary"
    }
  }

  const addLineItem = () => {
    setLineItems([...lineItems, { description: "", quantity: 1, rate: 0, discount: 0, tax: 0 }])
  }

  const removeLineItem = (index: number) => {
    if (lineItems.length > 1) {
      setLineItems(lineItems.filter((_, i) => i !== index))
    }
  }

  const updateLineItem = (index: number, field: string, value: any) => {
    setLineItems(lineItems.map((item, i) => (i === index ? { ...item, [field]: value } : item)))
  }

  const handleCreateEstimate = async () => {
    if (!newEstimate.clientId) {
      addToast({ type: "warning", title: "Please select a client" })
      return
    }
    if (!newEstimate.issueDate) {
      addToast({ type: "warning", title: "Please select an issue date" })
      return
    }
    if (lineItems.some((item) => !item.description || item.rate <= 0)) {
      addToast({ type: "warning", title: "Please fill all line item fields" })
      return
    }

    setCreating(true)
    try {
      const items = lineItems.map((item) => ({
        description: item.description,
        quantity: item.quantity,
        rate: item.rate,
        discount: item.discount,
        tax: item.tax,
        amount: item.quantity * item.rate - item.discount + item.tax,
      }))

      const subtotal = items.reduce((sum, item) => sum + item.quantity * item.rate, 0)
      const totalDiscount = items.reduce((sum, item) => sum + item.discount, 0)
      const totalTax = items.reduce((sum, item) => sum + item.tax, 0)
      const total = subtotal - totalDiscount + totalTax

      const estimateNumber = `EST-${String(estimates.length + 1).padStart(4, "0")}`

      await createEstimate(
        {
          estimateNumber,
          clientId: newEstimate.clientId,
          title: newEstimate.title || undefined,
          status: "draft",
          issueDate: newEstimate.issueDate,
          expiryDate: newEstimate.expiryDate || undefined,
          notes: newEstimate.notes || undefined,
          terms: newEstimate.terms || undefined,
          subtotal,
          discount: totalDiscount,
          tax: totalTax,
          total,
        } as any,
        items as any
      )

      addToast({ type: "success", title: "Estimate created", description: `${estimateNumber} has been created` })
      setShowCreateDialog(false)
      setNewEstimate({ clientId: "", title: "", issueDate: "", expiryDate: "", notes: "", terms: "" })
      setLineItems([{ description: "", quantity: 1, rate: 0, discount: 0, tax: 0 }])
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to create estimate", description: error.message })
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteEstimate = async (id: string) => {
    setDeleting(true)
    try {
      await deleteEstimate(id)
      addToast({ type: "success", title: "Estimate deleted" })
      setSelectedEstimate(null)
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to delete estimate", description: error.message })
    } finally {
      setDeleting(false)
    }
  }

  const handleUpdateStatus = async (id: string, status: string) => {
    try {
      await updateEstimate(id, { status } as any)
      addToast({ type: "success", title: "Estimate updated", description: `Status changed to ${status}` })
      await loadData()
      // Update selected estimate if it's open
      if (selectedEstimate?.id === id) {
        setSelectedEstimate({ ...selectedEstimate, status })
      }
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to update estimate", description: error.message })
    }
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Estimates</h1>
            <p className="text-muted-foreground mt-1">Create and manage quotes and proposals</p>
          </div>
        </div>
        <Card>
          <CardContent className="p-6">
            <div className="space-y-4">
              {[...Array(5)].map((_, i) => (
                <div key={i} className="h-12 bg-muted rounded animate-pulse" />
              ))}
            </div>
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
          <h1 className="text-3xl font-bold tracking-tight">Estimates</h1>
          <p className="text-muted-foreground mt-1">
            Create and manage quotes and proposals
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Estimate
        </Button>
      </div>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search estimates..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Estimates Table */}
      <Card>
        <CardContent className="p-0">
          {filteredEstimates.length === 0 ? (
            <div className="text-center py-12">
              <FileText className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No estimates found</h3>
              <p className="text-muted-foreground mt-1">
                {searchQuery
                  ? "Try adjusting your search"
                  : "Create your first estimate to get started"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Estimate #</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Title</TableHead>
                  <TableHead>Issue Date</TableHead>
                  <TableHead>Expiry Date</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Status</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredEstimates.map((estimate) => {
                  return (
                    <TableRow
                      key={estimate.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => setSelectedEstimate(estimate)}
                    >
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <FileText className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{estimate.estimate_number}</span>
                        </div>
                      </TableCell>
                      <TableCell>{estimate.client?.name}</TableCell>
                      <TableCell className="text-muted-foreground">
                        {estimate.title || "-"}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        <div className="flex items-center gap-1">
                          <Calendar className="h-3 w-3" />
                          {estimate.issue_date}
                        </div>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {estimate.expiry_date || "-"}
                      </TableCell>
                      <TableCell className="text-right font-semibold">
                        ${Number(estimate.total).toLocaleString()}
                      </TableCell>
                      <TableCell>
                        <Badge variant={getStatusBadge(estimate.status) as any}>
                          {estimate.status}
                        </Badge>
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger>
                            <Button
                              variant="ghost"
                              size="icon"
                              onClick={(e) => {
                                e.stopPropagation()
                              }}
                            >
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => setSelectedEstimate(estimate)}>
                              <FileText className="h-4 w-4 mr-2" />
                              View
                            </DropdownMenuItem>
                            <DropdownMenuItem
                              onClick={(e) => {
                                e.stopPropagation()
                                setEditEstimate(estimate)
                                setEditForm({
                                  title: estimate.title || "",
                                  status: estimate.status,
                                  notes: estimate.notes || "",
                                  terms: estimate.terms || "",
                                })
                                setShowEditDialog(true)
                              }}
                            >
                              <Edit className="h-4 w-4 mr-2" />
                              Edit
                            </DropdownMenuItem>
                            <DropdownMenuItem>
                              <Copy className="h-4 w-4 mr-2" />
                              Duplicate
                            </DropdownMenuItem>
                            {estimate.status === "draft" && (
                              <DropdownMenuItem
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleUpdateStatus(estimate.id, "sent")
                                }}
                              >
                                <Send className="h-4 w-4 mr-2" />
                                Send to Client
                              </DropdownMenuItem>
                            )}
                            {estimate.status === "sent" && (
                              <>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateStatus(estimate.id, "accepted")
                                  }}
                                >
                                  <CheckCircle className="h-4 w-4 mr-2" />
                                  Mark Accepted
                                </DropdownMenuItem>
                                <DropdownMenuItem
                                  onClick={(e) => {
                                    e.stopPropagation()
                                    handleUpdateStatus(estimate.id, "declined")
                                  }}
                                >
                                  <XCircle className="h-4 w-4 mr-2" />
                                  Mark Declined
                                </DropdownMenuItem>
                              </>
                            )}
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={(e) => {
                                e.stopPropagation()
                                handleDeleteEstimate(estimate.id)
                              }}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete
                            </DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  )
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>

      {/* Estimate Detail Dialog */}
      {selectedEstimate && (
        <Dialog open={!!selectedEstimate} onOpenChange={() => setSelectedEstimate(null)}>
          <DialogContent className="max-w-3xl max-h-[80vh] overflow-y-auto">
            <DialogHeader>
              <DialogTitle className="text-2xl">
                {selectedEstimate.estimate_number}
              </DialogTitle>
              <DialogDescription>{selectedEstimate.title}</DialogDescription>
            </DialogHeader>

            <div className="space-y-6">
              {/* Client & Dates */}
              <div className="grid grid-cols-3 gap-4">
                <div>
                  <Label className="text-xs text-muted-foreground">Client</Label>
                  <div className="mt-1 font-medium">
                    {selectedEstimate.client?.name}
                  </div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Issue Date</Label>
                  <div className="mt-1">{selectedEstimate.issue_date}</div>
                </div>
                <div>
                  <Label className="text-xs text-muted-foreground">Expiry Date</Label>
                  <div className="mt-1">{selectedEstimate.expiry_date || "-"}</div>
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>${Number(selectedEstimate.subtotal).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Discount:</span>
                    <span>-${Number(selectedEstimate.discount).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax:</span>
                    <span>${Number(selectedEstimate.tax).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span>${Number(selectedEstimate.total).toLocaleString()}</span>
                  </div>
                </div>
              </div>

              {/* Notes & Terms */}
              {(selectedEstimate.notes || selectedEstimate.terms) && (
                <div className="grid grid-cols-2 gap-4">
                  {selectedEstimate.notes && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Notes</Label>
                      <div className="mt-1 text-sm">{selectedEstimate.notes}</div>
                    </div>
                  )}
                  {selectedEstimate.terms && (
                    <div>
                      <Label className="text-xs text-muted-foreground">Terms</Label>
                      <div className="mt-1 text-sm">{selectedEstimate.terms}</div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedEstimate(null)}>
                Close
              </Button>
              <Button>Convert to Invoice</Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Estimate Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Estimate</DialogTitle>
            <DialogDescription>Create a new quote or proposal</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="client">Client</Label>
              <Select
                value={newEstimate.clientId}
                onValueChange={(value) => {
                  if (value !== null) setNewEstimate({ ...newEstimate, clientId: value as string })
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
            <div className="space-y-2">
              <Label htmlFor="title">Title</Label>
              <Input
                id="title"
                placeholder="Website Redesign Project"
                value={newEstimate.title}
                onChange={(e) => setNewEstimate({ ...newEstimate, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issueDate">Issue Date</Label>
                <Input
                  id="issueDate"
                  type="date"
                  value={newEstimate.issueDate}
                  onChange={(e) => setNewEstimate({ ...newEstimate, issueDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="expiryDate">Expiry Date</Label>
                <Input
                  id="expiryDate"
                  type="date"
                  value={newEstimate.expiryDate}
                  onChange={(e) => setNewEstimate({ ...newEstimate, expiryDate: e.target.value })}
                />
              </div>
            </div>

            {/* Line Items */}
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <Label>Line Items</Label>
                <Button variant="outline" size="sm" onClick={addLineItem}>
                  <Plus className="h-3 w-3 mr-1" />
                  Add Item
                </Button>
              </div>
              {lineItems.map((item, index) => (
                <div key={index} className="grid grid-cols-12 gap-2 items-end">
                  <div className="col-span-5 space-y-1">
                    {index === 0 && <Label className="text-xs">Description</Label>}
                    <Input
                      placeholder="Item description"
                      value={item.description}
                      onChange={(e) => updateLineItem(index, "description", e.target.value)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    {index === 0 && <Label className="text-xs">Qty</Label>}
                    <Input
                      type="number"
                      min="1"
                      value={item.quantity}
                      onChange={(e) => updateLineItem(index, "quantity", parseInt(e.target.value) || 1)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    {index === 0 && <Label className="text-xs">Rate</Label>}
                    <Input
                      type="number"
                      min="0"
                      step="0.01"
                      value={item.rate || ""}
                      onChange={(e) => updateLineItem(index, "rate", parseFloat(e.target.value) || 0)}
                    />
                  </div>
                  <div className="col-span-2 space-y-1">
                    {index === 0 && <Label className="text-xs">Amount</Label>}
                    <div className="flex items-center h-10 px-3 text-sm font-medium bg-muted rounded-md">
                      ${(item.quantity * item.rate).toLocaleString()}
                    </div>
                  </div>
                  <div className="col-span-1">
                    {lineItems.length > 1 && (
                      <Button
                        variant="ghost"
                        size="icon"
                        onClick={() => removeLineItem(index)}
                      >
                        <Trash2 className="h-4 w-4 text-red-500" />
                      </Button>
                    )}
                  </div>
                </div>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Estimate notes..."
                  value={newEstimate.notes || ""}
                  onChange={(e) => setNewEstimate({ ...newEstimate, notes: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="terms">Terms</Label>
                <Textarea
                  id="terms"
                  placeholder="Terms and conditions..."
                  value={newEstimate.terms || ""}
                  onChange={(e) => setNewEstimate({ ...newEstimate, terms: e.target.value })}
                />
              </div>
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateEstimate} disabled={creating}>
              {creating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Estimate
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Estimate Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Edit Estimate</DialogTitle>
            <DialogDescription>
              Update estimate {editEstimate?.estimate_number}
            </DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editTitle">Title</Label>
              <Input
                id="editTitle"
                value={editForm.title}
                onChange={(e) => setEditForm({ ...editForm, title: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editStatus">Status</Label>
              <Select
                value={editForm.status}
                onValueChange={(value) => {
                  if (value !== null) setEditForm({ ...editForm, status: value })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="draft">Draft</SelectItem>
                  <SelectItem value="sent">Sent</SelectItem>
                  <SelectItem value="viewed">Viewed</SelectItem>
                  <SelectItem value="accepted">Accepted</SelectItem>
                  <SelectItem value="declined">Declined</SelectItem>
                  <SelectItem value="expired">Expired</SelectItem>
                </SelectContent>
              </Select>
            </div>
            <div className="space-y-2">
              <Label htmlFor="editNotes">Notes</Label>
              <Textarea
                id="editNotes"
                value={editForm.notes || ""}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="editTerms">Terms</Label>
              <Textarea
                id="editTerms"
                value={editForm.terms || ""}
                onChange={(e) => setEditForm({ ...editForm, terms: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button
              onClick={async () => {
                if (!editEstimate) return
                setUpdating(true)
                try {
                  await updateEstimate(editEstimate.id, {
                    title: editForm.title || undefined,
                    status: editForm.status as any,
                    notes: editForm.notes || undefined,
                    terms: editForm.terms || undefined,
                  } as any)
                  addToast({ type: "success", title: "Estimate updated" })
                  setShowEditDialog(false)
                  setEditEstimate(null)
                  await loadData()
                } catch (error: any) {
                  addToast({ type: "error", title: "Failed to update estimate", description: error.message })
                } finally {
                  setUpdating(false)
                }
              }}
              disabled={updating}
            >
              {updating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Save Changes
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
