"use client"

import { useState, useEffect } from "react"
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card"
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
  Receipt,
  DollarSign,
  Send,
  Download,
  Trash2,
  Edit,
  Copy,
  AlertCircle,
  CheckCircle,
  Clock,
  Loader2,
} from "lucide-react"
import {
  getInvoices,
  createInvoice,
  deleteInvoice,
  getClients,
  getPayments,
  createPayment,
} from "@/lib/supabase/queries"
import { useToast } from "@/components/ui/toast-provider"
import type { Invoice, Client, Payment, LineItem } from "@/types"

interface InvoiceWithClient extends Invoice {
  client?: Client
}

interface PaymentWithInvoice extends Payment {
  invoice?: Invoice
}

export default function InvoicesPage() {
  const { addToast } = useToast()
  const [invoices, setInvoices] = useState<InvoiceWithClient[]>([])
  const [clients, setClients] = useState<Client[]>([])
  const [payments, setPayments] = useState<PaymentWithInvoice[]>([])
  const [loading, setLoading] = useState(true)
  const [searchQuery, setSearchQuery] = useState("")
  const [statusFilter, setStatusFilter] = useState<string>("all")
  const [selectedInvoice, setSelectedInvoice] = useState<InvoiceWithClient | null>(null)
  const [showCreateDialog, setShowCreateDialog] = useState(false)
  const [showPaymentDialog, setShowPaymentDialog] = useState(false)
  const [paymentInvoice, setPaymentInvoice] = useState<InvoiceWithClient | null>(null)
  const [creating, setCreating] = useState(false)
  const [recordingPayment, setRecordingPayment] = useState(false)
  const [deleting, setDeleting] = useState(false)

  // Create invoice form state
  const [newInvoice, setNewInvoice] = useState({
    clientId: "",
    title: "",
    issueDate: "",
    dueDate: "",
    reference: "",
    notes: "",
  })
  const [lineItems, setLineItems] = useState([
    { description: "", quantity: 1, rate: 0, discount: 0, tax: 0 },
  ])

  // Payment form state
  const [paymentForm, setPaymentForm] = useState({
    paymentDate: "",
    amount: "",
    paymentMethod: "bank_transfer" as Payment["paymentMethod"],
    reference: "",
    notes: "",
  })

  const loadData = async () => {
    try {
      setLoading(true)
      const [invoicesData, clientsData, paymentsData] = await Promise.all([
        getInvoices(),
        getClients(),
        getPayments(),
      ])
      setInvoices(invoicesData)
      setClients(clientsData)
      setPayments(paymentsData as PaymentWithInvoice[])
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to load invoices", description: error.message })
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    loadData()
  }, [])

  const filteredInvoices = invoices.filter((invoice) => {
    const matchesSearch =
      invoice.invoiceNumber?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.title?.toLowerCase().includes(searchQuery.toLowerCase()) ||
      invoice.client?.name?.toLowerCase().includes(searchQuery.toLowerCase())

    const matchesStatus =
      statusFilter === "all" || invoice.status === statusFilter

    return matchesSearch && matchesStatus
  })

  // KPIs
  const totalInvoices = invoices.length
  const draftInvoices = invoices.filter((i) => i.status === "draft").length
  const sentInvoices = invoices.filter((i) => i.status === "sent").length
  const overdueInvoices = invoices.filter((i) => i.status === "overdue").length
  const paidInvoices = invoices.filter((i) => i.status === "paid").length

  const getStatusBadge = (status: string) => {
    const variants: Record<string, "default" | "secondary" | "destructive" | "outline"> = {
      paid: "default",
      sent: "secondary",
      draft: "outline",
      overdue: "destructive",
      partially_paid: "secondary",
      cancelled: "outline",
    }
    return variants[status] || "outline"
  }

  const getStatusIcon = (status: string) => {
    switch (status) {
      case "paid":
        return <CheckCircle className="h-4 w-4" />
      case "overdue":
        return <AlertCircle className="h-4 w-4" />
      case "sent":
      case "viewed":
        return <Send className="h-4 w-4" />
      default:
        return <Clock className="h-4 w-4" />
    }
  }

  const handleCreateInvoice = async () => {
    if (!newInvoice.clientId) {
      addToast({ type: "warning", title: "Please select a client" })
      return
    }
    if (!newInvoice.issueDate) {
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

      const invoiceNumber = `INV-${String(invoices.length + 1).padStart(4, "0")}`

      await createInvoice(
        {
          invoiceNumber,
          clientId: newInvoice.clientId,
          title: newInvoice.title || undefined,
          status: "draft",
          issueDate: newInvoice.issueDate,
          dueDate: newInvoice.dueDate || undefined,
          reference: newInvoice.reference || undefined,
          notes: newInvoice.notes || undefined,
          subtotal,
          discount: totalDiscount,
          tax: totalTax,
          total,
          amountPaid: 0,
          balanceDue: total,
          adjustment: 0,
        } as any,
        items as any
      )

      addToast({ type: "success", title: "Invoice created", description: `${invoiceNumber} has been created` })
      setShowCreateDialog(false)
      setNewInvoice({ clientId: "", title: "", issueDate: "", dueDate: "", reference: "", notes: "" })
      setLineItems([{ description: "", quantity: 1, rate: 0, discount: 0, tax: 0 }])
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to create invoice", description: error.message })
    } finally {
      setCreating(false)
    }
  }

  const handleDeleteInvoice = async (id: string) => {
    if (!confirm("Delete this invoice? This action cannot be undone.")) {
      return
    }

    setDeleting(true)
    try {
      await deleteInvoice(id)
      addToast({ type: "success", title: "Invoice deleted" })
      setSelectedInvoice(null)
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to delete invoice", description: error.message })
    } finally {
      setDeleting(false)
    }
  }

  const handleRecordPayment = async () => {
    if (!paymentInvoice) return
    if (!paymentForm.paymentDate) {
      addToast({ type: "warning", title: "Please select a payment date" })
      return
    }
    const amount = parseFloat(paymentForm.amount)
    if (!amount || amount <= 0) {
      addToast({ type: "warning", title: "Please enter a valid amount" })
      return
    }
    if (amount > paymentInvoice.balanceDue) {
      addToast({ type: "warning", title: "Amount exceeds balance due" })
      return
    }

    setRecordingPayment(true)
    try {
      await createPayment({
        invoiceId: paymentInvoice.id,
        amount,
        paymentDate: paymentForm.paymentDate,
        paymentMethod: paymentForm.paymentMethod,
        reference: paymentForm.reference || undefined,
        notes: paymentForm.notes || undefined,
      })

      addToast({ type: "success", title: "Payment recorded", description: `$${amount.toLocaleString()} payment recorded` })
      setShowPaymentDialog(false)
      setPaymentInvoice(null)
      setPaymentForm({ paymentDate: "", amount: "", paymentMethod: "bank_transfer", reference: "", notes: "" })
      await loadData()
    } catch (error: any) {
      addToast({ type: "error", title: "Failed to record payment", description: error.message })
    } finally {
      setRecordingPayment(false)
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

  if (loading) {
    return (
      <div className="p-6 lg:p-8 space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
            <p className="text-muted-foreground mt-1">Manage and track your invoices</p>
          </div>
        </div>
        <div className="grid gap-4 md:grid-cols-5">
          {[...Array(5)].map((_, i) => (
            <Card key={i}>
              <CardHeader className="pb-2">
                <CardTitle className="text-sm font-medium h-4 bg-muted rounded animate-pulse" />
              </CardHeader>
              <CardContent>
                <div className="h-8 bg-muted rounded animate-pulse" />
              </CardContent>
            </Card>
          ))}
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
          <h1 className="text-3xl font-bold tracking-tight">Invoices</h1>
          <p className="text-muted-foreground mt-1">
            Manage and track your invoices
          </p>
        </div>
        <Button onClick={() => setShowCreateDialog(true)}>
          <Plus className="h-4 w-4 mr-2" />
          New Invoice
        </Button>
      </div>

      {/* KPI Cards */}
      <div className="grid gap-4 md:grid-cols-5">
        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Total</CardTitle>
            <Receipt className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{totalInvoices}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Draft</CardTitle>
            <Clock className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{draftInvoices}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Sent</CardTitle>
            <Send className="h-4 w-4 text-muted-foreground" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold">{sentInvoices}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Overdue</CardTitle>
            <AlertCircle className="h-4 w-4 text-red-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-red-600">{overdueInvoices}</div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
            <CardTitle className="text-sm font-medium">Paid</CardTitle>
            <CheckCircle className="h-4 w-4 text-green-600" />
          </CardHeader>
          <CardContent>
            <div className="text-2xl font-bold text-green-600">{paidInvoices}</div>
          </CardContent>
        </Card>
      </div>

      {/* Status Tabs */}
      <Tabs value={statusFilter} onValueChange={setStatusFilter}>
        <TabsList className="grid w-full grid-cols-7">
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="draft">Draft</TabsTrigger>
          <TabsTrigger value="sent">Sent</TabsTrigger>
          <TabsTrigger value="partially_paid">Partial</TabsTrigger>
          <TabsTrigger value="paid">Paid</TabsTrigger>
          <TabsTrigger value="overdue">Overdue</TabsTrigger>
          <TabsTrigger value="cancelled">Cancelled</TabsTrigger>
        </TabsList>

        {/* Search & Filter */}
        <div className="flex items-center gap-4 mt-4">
          <div className="relative flex-1 max-w-md">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
            <Input
              placeholder="Search invoices..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-9"
            />
          </div>
        </div>

        {/* Invoices Table */}
        <Card className="mt-4">
          <CardContent className="p-0">
            {filteredInvoices.length === 0 ? (
              <div className="text-center py-12">
                <Receipt className="h-12 w-12 text-muted-foreground mx-auto mb-4" />
                <h3 className="text-lg font-semibold">No invoices found</h3>
                <p className="text-muted-foreground mt-1">
                  {searchQuery || statusFilter !== "all"
                    ? "Try adjusting your filters"
                    : "Create your first invoice to get started"}
                </p>
              </div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Invoice #</TableHead>
                    <TableHead>Client</TableHead>
                    <TableHead>Issue Date</TableHead>
                    <TableHead>Due Date</TableHead>
                    <TableHead className="text-right">Total</TableHead>
                    <TableHead className="text-right">Balance Due</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="w-[50px]"></TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredInvoices.map((invoice) => {
                    return (
                      <TableRow
                        key={invoice.id}
                        className="cursor-pointer hover:bg-muted/50"
                        onClick={() => setSelectedInvoice(invoice)}
                      >
                        <TableCell>
                          <div className="flex items-center gap-2">
                            <Receipt className="h-4 w-4 text-muted-foreground" />
                            <span className="font-medium">{invoice.invoiceNumber}</span>
                          </div>
                        </TableCell>
                        <TableCell>{invoice.client?.name}</TableCell>
                        <TableCell className="text-muted-foreground">
                          {invoice.issueDate}
                        </TableCell>
                        <TableCell className="text-muted-foreground">
                          {invoice.dueDate || "-"}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          ${Number(invoice.total).toLocaleString()}
                        </TableCell>
                        <TableCell className="text-right font-semibold">
                          ${Number(invoice.balanceDue).toLocaleString()}
                        </TableCell>
                        <TableCell>
                          <Badge variant={getStatusBadge(invoice.status)}>
                            <span className="flex items-center gap-1">
                              {getStatusIcon(invoice.status)}
                              {invoice.status.replace("_", " ")}
                            </span>
                          </Badge>
                        </TableCell>
                        <TableCell>
                          <DropdownMenu>
                            <DropdownMenuTrigger>
                              <Button
                                variant="ghost"
                                size="icon"
                                onClick={(e) => e.stopPropagation()}
                              >
                                <MoreVertical className="h-4 w-4" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuLabel>Actions</DropdownMenuLabel>
                              <DropdownMenuItem onClick={() => setSelectedInvoice(invoice)}>
                                <Receipt className="h-4 w-4 mr-2" />
                                View
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Edit className="h-4 w-4 mr-2" />
                                Edit
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Copy className="h-4 w-4 mr-2" />
                                Duplicate
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Send className="h-4 w-4 mr-2" />
                                Send
                              </DropdownMenuItem>
                              <DropdownMenuItem>
                                <Download className="h-4 w-4 mr-2" />
                                Download PDF
                              </DropdownMenuItem>
                              {invoice.balanceDue > 0 && (
                                <>
                                  <DropdownMenuSeparator />
                                  <DropdownMenuItem
                                    onClick={(e) => {
                                      e.stopPropagation()
                                      setPaymentInvoice(invoice)
                                      setPaymentForm({ ...paymentForm, amount: String(invoice.balanceDue) })
                                      setShowPaymentDialog(true)
                                    }}
                                  >
                                    <DollarSign className="h-4 w-4 mr-2" />
                                    Record Payment
                                  </DropdownMenuItem>
                                </>
                              )}
                              <DropdownMenuSeparator />
                              <DropdownMenuItem
                                className="text-red-600"
                                onClick={(e) => {
                                  e.stopPropagation()
                                  handleDeleteInvoice(invoice.id)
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
      </Tabs>

      {/* Invoice Detail Dialog */}
      {selectedInvoice && (
        <Dialog open={!!selectedInvoice} onOpenChange={() => setSelectedInvoice(null)}>
          <DialogContent className="max-w-4xl max-h-[90vh] overflow-y-auto">
            <DialogHeader>
              <div className="flex items-center justify-between">
                <div>
                  <DialogTitle className="text-2xl">
                    {selectedInvoice.invoiceNumber}
                  </DialogTitle>
                  <DialogDescription>{selectedInvoice.title}</DialogDescription>
                </div>
                <Badge variant={getStatusBadge(selectedInvoice.status)} className="text-sm px-3 py-1">
                  {selectedInvoice.status.replace("_", " ")}
                </Badge>
              </div>
            </DialogHeader>

            <div className="space-y-6">
              {/* Balance Hero */}
              {selectedInvoice.balanceDue > 0 && (
                <Card className="bg-primary/5 border-primary/20">
                  <CardContent className="pt-6">
                    <div className="text-center">
                      <div className="text-sm text-muted-foreground mb-1">Balance Due</div>
                      <div className="text-4xl font-bold text-primary">
                        ${Number(selectedInvoice.balanceDue).toLocaleString()}
                      </div>
                      <div className="text-sm text-muted-foreground mt-2">
                        Due {selectedInvoice.dueDate}
                      </div>
                    </div>
                  </CardContent>
                </Card>
              )}

              {/* Client & Details */}
              <div className="grid grid-cols-2 gap-6">
                <div>
                  <Label className="text-xs text-muted-foreground uppercase">Bill To</Label>
                  <div className="mt-2">
                    <div className="font-semibold">
                      {selectedInvoice.client?.name}
                    </div>
                    <div className="text-sm text-muted-foreground mt-1">
                      {selectedInvoice.client?.email}
                    </div>
                  </div>
                </div>
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Invoice Date:</span>
                    <span className="text-sm font-medium">{selectedInvoice.issueDate}</span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-sm text-muted-foreground">Due Date:</span>
                    <span className="text-sm font-medium">{selectedInvoice.dueDate || "-"}</span>
                  </div>
                  {selectedInvoice.reference && (
                    <div className="flex justify-between">
                      <span className="text-sm text-muted-foreground">Reference:</span>
                      <span className="text-sm font-medium">{selectedInvoice.reference}</span>
                    </div>
                  )}
                </div>
              </div>

              {/* Totals */}
              <div className="border-t pt-4">
                <div className="space-y-2">
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Subtotal:</span>
                    <span>${Number(selectedInvoice.subtotal).toLocaleString()}</span>
                  </div>
                  {Number(selectedInvoice.discount) > 0 && (
                    <div className="flex justify-between">
                      <span className="text-muted-foreground">Discount:</span>
                      <span>-${Number(selectedInvoice.discount).toLocaleString()}</span>
                    </div>
                  )}
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Tax:</span>
                    <span>${Number(selectedInvoice.tax).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-lg font-bold border-t pt-2">
                    <span>Total:</span>
                    <span>${Number(selectedInvoice.total).toLocaleString()}</span>
                  </div>
                  {Number(selectedInvoice.amountPaid) > 0 && (
                    <>
                      <div className="flex justify-between text-green-600">
                        <span>Amount Paid:</span>
                        <span>${Number(selectedInvoice.amountPaid).toLocaleString()}</span>
                      </div>
                      <div className="flex justify-between text-lg font-bold border-t pt-2">
                        <span>Balance Due:</span>
                        <span>${Number(selectedInvoice.balanceDue).toLocaleString()}</span>
                      </div>
                    </>
                  )}
                </div>
              </div>

              {/* Payment History */}
              {Number(selectedInvoice.amountPaid) > 0 && (
                <div>
                  <h3 className="font-semibold mb-3">Payment History</h3>
                  <Table>
                    <TableHeader>
                      <TableRow>
                        <TableHead>Date</TableHead>
                        <TableHead>Method</TableHead>
                        <TableHead>Reference</TableHead>
                        <TableHead className="text-right">Amount</TableHead>
                      </TableRow>
                    </TableHeader>
                    <TableBody>
                      {payments
                        .filter((p) => p.invoiceId === selectedInvoice.id)
                        .map((payment) => (
                          <TableRow key={payment.id}>
                            <TableCell>{payment.paymentDate}</TableCell>
                            <TableCell className="capitalize">
                              {payment.paymentMethod.replace("_", " ")}
                            </TableCell>
                            <TableCell className="text-muted-foreground">
                              {payment.reference || "-"}
                            </TableCell>
                            <TableCell className="text-right font-medium">
                              ${Number(payment.amount).toLocaleString()}
                            </TableCell>
                          </TableRow>
                        ))}
                    </TableBody>
                  </Table>
                </div>
              )}

              {/* Notes */}
              {selectedInvoice.notes && (
                <div>
                  <Label className="text-xs text-muted-foreground">Notes</Label>
                  <div className="mt-1 text-sm">{selectedInvoice.notes}</div>
                </div>
              )}
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setSelectedInvoice(null)}>
                Close
              </Button>
              {selectedInvoice.balanceDue > 0 && (
                <Button
                  onClick={() => {
                    setSelectedInvoice(null)
                    setPaymentInvoice(selectedInvoice)
                    setPaymentForm({ ...paymentForm, amount: String(selectedInvoice.balanceDue) })
                    setShowPaymentDialog(true)
                  }}
                >
                  Record Payment
                </Button>
              )}
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Record Payment Dialog */}
      {paymentInvoice && (
        <Dialog open={showPaymentDialog} onOpenChange={setShowPaymentDialog}>
          <DialogContent>
            <DialogHeader>
              <DialogTitle>Record Payment</DialogTitle>
              <DialogDescription>
                Record a payment for {paymentInvoice.invoiceNumber}
              </DialogDescription>
            </DialogHeader>

            <div className="space-y-4 py-4">
              <Card className="bg-muted">
                <CardContent className="pt-4 space-y-2">
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Invoice Total:</span>
                    <span className="font-medium">${Number(paymentInvoice.total).toLocaleString()}</span>
                  </div>
                  <div className="flex justify-between text-sm">
                    <span className="text-muted-foreground">Already Paid:</span>
                    <span className="font-medium text-green-600">
                      ${Number(paymentInvoice.amountPaid).toLocaleString()}
                    </span>
                  </div>
                  <div className="flex justify-between text-sm border-t pt-2">
                    <span className="font-semibold">Remaining Balance:</span>
                    <span className="font-bold text-primary">
                      ${Number(paymentInvoice.balanceDue).toLocaleString()}
                    </span>
                  </div>
                </CardContent>
              </Card>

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
                  placeholder={String(paymentInvoice.balanceDue)}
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
                  value={paymentForm.reference}
                  onChange={(e) => setPaymentForm({ ...paymentForm, reference: e.target.value })}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="notes">Notes</Label>
                <Textarea
                  id="notes"
                  placeholder="Payment notes..."
                  value={paymentForm.notes}
                  onChange={(e) => setPaymentForm({ ...paymentForm, notes: e.target.value })}
                />
              </div>
            </div>

            <DialogFooter>
              <Button variant="outline" onClick={() => setShowPaymentDialog(false)}>
                Cancel
              </Button>
              <Button onClick={handleRecordPayment} disabled={recordingPayment}>
                {recordingPayment && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
                Record Payment
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      )}

      {/* Create Invoice Dialog */}
      <Dialog open={showCreateDialog} onOpenChange={setShowCreateDialog}>
        <DialogContent className="max-w-2xl max-h-[90vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle>Create New Invoice</DialogTitle>
            <DialogDescription>Create a new invoice for a client</DialogDescription>
          </DialogHeader>

          <div className="grid gap-4 py-4">
            <div className="space-y-2">
              <Label htmlFor="client">Client</Label>
              <Select
                value={newInvoice.clientId}
                onValueChange={(value) => {
                  if (value !== null) setNewInvoice({ ...newInvoice, clientId: value as string })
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
                placeholder="Web Development Services"
                value={newInvoice.title}
                onChange={(e) => setNewInvoice({ ...newInvoice, title: e.target.value })}
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div className="space-y-2">
                <Label htmlFor="issueDate">Issue Date</Label>
                <Input
                  id="issueDate"
                  type="date"
                  value={newInvoice.issueDate}
                  onChange={(e) => setNewInvoice({ ...newInvoice, issueDate: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="dueDate">Due Date</Label>
                <Input
                  id="dueDate"
                  type="date"
                  value={newInvoice.dueDate}
                  onChange={(e) => setNewInvoice({ ...newInvoice, dueDate: e.target.value })}
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="reference">Reference / PO Number</Label>
              <Input
                id="reference"
                placeholder="PO-2024-XXX"
                value={newInvoice.reference}
                onChange={(e) => setNewInvoice({ ...newInvoice, reference: e.target.value })}
              />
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

            <div className="space-y-2">
              <Label htmlFor="invoiceNotes">Notes</Label>
              <Textarea
                id="invoiceNotes"
                placeholder="Invoice notes..."
                value={newInvoice.notes || ""}
                onChange={(e) => setNewInvoice({ ...newInvoice, notes: e.target.value })}
              />
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setShowCreateDialog(false)}>
              Cancel
            </Button>
            <Button onClick={handleCreateInvoice} disabled={creating}>
              {creating && <Loader2 className="h-4 w-4 mr-2 animate-spin" />}
              Create Invoice
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </div>
  )
}
