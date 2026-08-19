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
import { Search, CreditCard, Calendar, Receipt, Plus, Loader2, MoreVertical, Edit, Trash2 } from "lucide-react"
import {
  getPayments,
  createPayment,
  updatePayment,
  deletePayment,
  getInvoices,
} from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { Payment, Invoice } from "@/types"

interface PaymentWithInvoice extends Payment {
  invoice?: Invoice & { client?: { name: string } }
}

export default function PaymentsPage() {
  const { addToast } = useToast()
  const [payments, setPayments] = useState<PaymentWithInvoice[]>([])
  const [invoices, setInvoices] = useState<Invoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [showRecordDialog, setShowRecordDialog] = useState(false)
  const [showEditDialog, setShowEditDialog] = useState(false)
  const [editingPayment, setEditingPayment] = useState<PaymentWithInvoice | null>(null)
  const [recording, setRecording] = useState(false)
  const [updating, setUpdating] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Record payment form state
  const [paymentForm, setPaymentForm] = useState({
    invoiceId: "",
    paymentDate: "",
    amount: "",
    paymentMethod: "bank_transfer" as Payment["paymentMethod"],
    reference: "",
    notes: "",
  })

  // Edit payment form state
  const [editForm, setEditForm] = useState({
    invoiceId: "",
    paymentDate: "",
    amount: "",
    paymentMethod: "bank_transfer" as Payment["paymentMethod"],
    reference: "",
    notes: "",
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [paymentsData, invoicesData] = await Promise.all([
        getPayments(),
        getInvoices(),
      ])
      setPayments(paymentsData as PaymentWithInvoice[])
      setInvoices(invoicesData)
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to load payments", description: error.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredPayments = payments.filter(
    (payment) =>
      payment.reference?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.invoice?.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      payment.invoice?.client?.name?.toLowerCase().includes(searchQuery.toLowerCase())
  )

  const totalPayments = payments.reduce((sum, p) => sum + Number(p.amount), 0)

  const handleRecordPayment = async () => {
    if (!paymentForm.invoiceId) {
      addToast({ type: "warning", title: "Please select an invoice" })
      return
    }
    if (!paymentForm.paymentDate) {
      addToast({ type: "warning", title: "Please select a payment date" })
      return
    }
    const amount = parseFloat(paymentForm.amount)
    if (!amount || amount <= 0) {
      addToast({ type: "warning", title: "Please enter a valid amount" })
      return
    }

    const selectedInvoice = invoices.find((i) => i.id === paymentForm.invoiceId)
    if (selectedInvoice && amount > Number(selectedInvoice.balanceDue)) {
      addToast({ type: "warning", title: "Amount exceeds balance due" })
      return
    }

    setRecording(true)
    try {
      await createPayment({
        invoiceId: paymentForm.invoiceId,
        amount,
        paymentDate: paymentForm.paymentDate,
        paymentMethod: paymentForm.paymentMethod,
        reference: paymentForm.reference || undefined,
        notes: paymentForm.notes || undefined,
      })

      addToast({ type: "success", title: "Payment recorded", description: `$${amount.toLocaleString()} payment recorded` })
      setShowRecordDialog(false)
      setPaymentForm({ invoiceId: "", paymentDate: "", amount: "", paymentMethod: "bank_transfer", reference: "", notes: "" })
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to record payment", description: error.message })
    } finally {
      setRecording(false)
    }
  }

  const handleEditPayment = (payment: PaymentWithInvoice) => {
    setEditingPayment(payment)
    setEditForm({
      invoiceId: payment.invoiceId,
      paymentDate: payment.paymentDate,
      amount: String(payment.amount),
      paymentMethod: payment.paymentMethod,
      reference: payment.reference || "",
      notes: payment.notes || "",
    })
    setShowEditDialog(true)
  }

  const handleUpdatePayment = async () => {
    if (!editingPayment) return
    if (!editForm.paymentDate) {
      addToast({ type: "warning", title: "Please select a payment date" })
      return
    }
    const amount = parseFloat(editForm.amount)
    if (!amount || amount <= 0) {
      addToast({ type: "warning", title: "Please enter a valid amount" })
      return
    }

    const selectedInvoice = invoices.find((i) => i.id === editForm.invoiceId)
    if (selectedInvoice) {
      // Calculate what the balance would be after this update
      const otherPayments = payments
        .filter(p => p.invoiceId === editForm.invoiceId && p.id !== editingPayment.id)
        .reduce((sum, p) => sum + Number(p.amount), 0)
      const newBalance = Number(selectedInvoice.total) - otherPayments - amount
      if (newBalance < 0) {
        addToast({ type: "warning", title: "Updated amount would exceed balance due" })
        return
      }
    }

    setUpdating(true)
    try {
      await updatePayment(editingPayment.id, {
        invoiceId: editForm.invoiceId,
        amount,
        paymentDate: editForm.paymentDate,
        paymentMethod: editForm.paymentMethod,
        reference: editForm.reference || undefined,
        notes: editForm.notes || undefined,
      })

      addToast({ type: "success", title: "Payment updated", description: `Payment updated to $${amount.toLocaleString()}` })
      setShowEditDialog(false)
      setEditingPayment(null)
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to update payment", description: error.message })
    } finally {
      setUpdating(false)
    }
  }

  const handleDeletePayment = async (payment: PaymentWithInvoice) => {
    if (!confirm(`Delete payment of $${Number(payment.amount).toLocaleString()}? This will recalculate the invoice totals.`)) {
      return
    }

    setDeleting(true)
    try {
      await deletePayment(payment.id)
      addToast({ type: "success", title: "Payment deleted", description: "Invoice totals have been recalculated" })
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to delete payment", description: error.message })
    } finally {
      setDeleting(false)
    }
  }

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
            <p className="text-muted-foreground mt-1">Track all received payments</p>
          </div>
        </div>
        <Card>
          <CardContent className="pt-6">
            <div className="flex items-center justify-between">
              <div>
                <div className="h-4 w-32 bg-muted rounded animate-pulse" />
                <div className="h-8 w-48 bg-muted rounded animate-pulse mt-2" />
              </div>
              <div className="h-12 w-12 bg-muted rounded animate-pulse" />
            </div>
          </CardContent>
        </Card>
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
          <h1 className="text-3xl font-bold tracking-tight">Payments</h1>
          <p className="text-muted-foreground mt-1">
            Track all received payments
          </p>
        </div>
        <Button onClick={() => setShowRecordDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          Record Payment
        </Button>
      </div>

      {/* Summary Card */}
      <Card>
        <CardContent className="pt-6">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-sm text-muted-foreground">Total Received</div>
              <div className="text-3xl font-bold text-green-600 mt-1">
                ${totalPayments.toLocaleString()}
              </div>
            </div>
            <CreditCard className="h-12 w-12 text-green-600" />
          </div>
        </CardContent>
      </Card>

      {/* Search */}
      <div className="flex items-center gap-4">
        <div className="relative flex-1 max-w-md">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
          <Input
            placeholder="Search payments..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
      </div>

      {/* Payments Table */}
      <Card>
        <CardContent className="p-0">
          {filteredPayments.length === 0 ? (
            <div className="text-center py-12">
              <CreditCard className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
              <h3 className="text-lg font-semibold">No payments found</h3>
              <p className="text-muted-foreground mt-1">
                {searchQuery
                  ? "Try adjusting your search"
                  : "Record your first payment to get started"}
              </p>
            </div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Date</TableHead>
                  <TableHead>Invoice</TableHead>
                  <TableHead>Client</TableHead>
                  <TableHead>Method</TableHead>
                  <TableHead>Reference</TableHead>
                  <TableHead className="text-right">Amount</TableHead>
                  <TableHead>Notes</TableHead>
                  <TableHead className="w-[50px]"></TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredPayments.map((payment) => {
                  return (
                    <TableRow key={payment.id}>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Calendar className="h-4 w-4 text-muted-foreground" />
                          <span>{payment.paymentDate}</span>
                        </div>
                      </TableCell>
                      <TableCell>
                        <div className="flex items-center gap-2">
                          <Receipt className="h-4 w-4 text-muted-foreground" />
                          <span className="font-medium">{payment.invoice?.invoiceNumber}</span>
                        </div>
                      </TableCell>
                      <TableCell>{payment.invoice?.client?.name}</TableCell>
                      <TableCell>
                        <Badge variant="outline" className="capitalize">
                          {payment.paymentMethod.replace("_", " ")}
                        </Badge>
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {payment.reference || "-"}
                      </TableCell>
                      <TableCell className="text-right font-semibold text-green-600">
                        ${Number(payment.amount).toLocaleString()}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {payment.notes || "-"}
                      </TableCell>
                      <TableCell>
                        <DropdownMenu>
                          <DropdownMenuTrigger>
                            <Button variant="ghost" size="icon">
                              <MoreVertical className="h-4 w-4" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuLabel>Actions</DropdownMenuLabel>
                            <DropdownMenuItem onClick={() => handleEditPayment(payment)}>
                              <Edit className="h-4 w-4 mr-2" />
                              Edit Payment
                            </DropdownMenuItem>
                            <DropdownMenuSeparator />
                            <DropdownMenuItem
                              className="text-red-600"
                              onClick={() => handleDeletePayment(payment)}
                            >
                              <Trash2 className="h-4 w-4 mr-2" />
                              Delete Payment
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

      {/* Record Payment Dialog */}
      <Dialog open={showRecordDialog} onOpenChange={setShowRecordDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Record Payment</DialogTitle>
            <DialogDescription>
              Record a new payment against an invoice
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="invoiceId">Invoice</Label>
              <Select
                value={paymentForm.invoiceId}
                onValueChange={(value) => {
                  if (value === null) return
                  const inv = invoices.find((i) => i.id === value)
                  setPaymentForm({
                    ...paymentForm,
                    invoiceId: value as string,
                    amount: inv ? String(inv.balanceDue) : "",
                  })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an invoice" />
                </SelectTrigger>
                <SelectContent>
                  {invoices
                    .filter((inv) => Number(inv.balanceDue) > 0)
                    .map((inv) => (
                      <SelectItem key={inv.id} value={inv.id}>
                        {inv.invoiceNumber} - ${Number(inv.balanceDue).toLocaleString()} due
                      </SelectItem>
                    ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentDate">Payment Date</Label>
              <Input
                id="paymentDate"
                type="date"
                value={paymentForm.paymentDate}
                onChange={(e) => setPaymentForm({ ...paymentForm, paymentDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentAmount">Amount</Label>
              <Input
                id="paymentAmount"
                type="number"
                placeholder="0.00"
                value={paymentForm.amount}
                onChange={(e) => setPaymentForm({ ...paymentForm, amount: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentMethod">Payment Method</Label>
              <Select
                value={paymentForm.paymentMethod}
                onValueChange={(value) => {
                  if (value !== null) setPaymentForm({ ...paymentForm, paymentMethod: value as Payment["paymentMethod"] })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="stripe">Stripe</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="reference">Reference Number</Label>
              <Input
                id="reference"
                placeholder="TXN-2024-XXX-XXX"
                value={paymentForm.reference || ""}
                onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="paymentNotes">Notes</Label>
              <Textarea
                id="paymentNotes"
                placeholder="Payment notes..."
                value={paymentForm.notes || ""}
                onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowRecordDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleRecordPayment} disabled={recording}>
              {recording && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Record Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Edit Payment Dialog */}
      <Dialog open={showEditDialog} onOpenChange={setShowEditDialog}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Edit Payment</DialogTitle>
            <DialogDescription>
              Update payment details. Changes will recalculate invoice totals.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="editInvoiceId">Invoice</Label>
              <Select
                value={editForm.invoiceId}
                onValueChange={(value) => {
                  if (value !== null) setEditForm({ ...editForm, invoiceId: value as string })
                }}
              >
                <SelectTrigger>
                  <SelectValue placeholder="Select an invoice" />
                </SelectTrigger>
                <SelectContent>
                  {invoices.map((inv) => (
                    <SelectItem key={inv.id} value={inv.id}>
                      {inv.invoiceNumber} - ${Number(inv.balanceDue).toLocaleString()} due
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="editPaymentDate">Payment Date</Label>
              <Input
                id="editPaymentDate"
                type="date"
                value={editForm.paymentDate}
                onChange={(e) => setEditForm({ ...editForm, paymentDate: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="editPaymentAmount">Amount</Label>
              <Input
                id="editPaymentAmount"
                type="number"
                placeholder="0.00"
                value={editForm.amount}
                onChange={(e) => setEditForm({ ...editForm, amount: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="editPaymentMethod">Payment Method</Label>
              <Select
                value={editForm.paymentMethod}
                onValueChange={(value) => {
                  if (value !== null) setEditForm({ ...editForm, paymentMethod: value as Payment["paymentMethod"] })
                }}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="cash">Cash</SelectItem>
                  <SelectItem value="bank_transfer">Bank Transfer</SelectItem>
                  <SelectItem value="card">Card</SelectItem>
                  <SelectItem value="paypal">PayPal</SelectItem>
                  <SelectItem value="stripe">Stripe</SelectItem>
                  <SelectItem value="other">Other</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="space-y-2">
              <Label htmlFor="editReference">Reference Number</Label>
              <Input
                id="editReference"
                placeholder="TXN-2024-XXX-XXX"
                value={editForm.reference || ""}
                onChange={(e) => setEditForm({ ...editForm, reference: e.target.value })}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="editNotes">Notes</Label>
              <Textarea
                id="editNotes"
                placeholder="Payment notes..."
                value={editForm.notes || ""}
                onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowEditDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleUpdatePayment} disabled={updating}>
              {updating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Update Payment
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
