export interface TeamMember {
  id: string
  email: string
  firstName: string
  lastName: string
  avatarUrl?: string
  role: "owner" | "manager" | "accountant" | "sales" | "support"
  status: "active" | "inactive"
}

export interface Client {
  id: string
  name: string
  email: string
  phone: string
  website?: string
  address?: string
  city?: string
  state?: string
  country?: string
  postalCode?: string
  status: "active" | "inactive" | "prospect" | "churned"
  industry?: string
  notes?: string
  ownerId?: string
  contacts: Contact[]
  createdAt: string
  updatedAt: string
}

export interface Contact {
  id: string
  clientId: string
  firstName: string
  lastName?: string
  email: string
  phone?: string
  jobTitle?: string
  isPrimary: boolean
  notes?: string
}

export interface Lead {
  id: string
  name: string
  email: string
  phone?: string
  company?: string
  source: string
  status: "new" | "contacted" | "qualified" | "proposal" | "negotiation" | "won" | "lost"
  estimatedValue?: number
  ownerId?: string
  followUpDate?: string
  notes?: string
  convertedToClientId?: string
  createdAt: string
}

export interface LineItem {
  id: string
  description: string
  quantity: number
  rate: number
  discount: number
  tax: number
  amount: number
}

export interface Estimate {
  id: string
  estimateNumber: string
  clientId: string
  title?: string
  status: "draft" | "sent" | "viewed" | "accepted" | "declined" | "expired" | "converted"
  issueDate: string
  expiryDate?: string
  items: LineItem[]
  subtotal: number
  discount: number
  tax: number
  total: number
  notes?: string
  terms?: string
  createdAt: string
}

export interface Invoice {
  id: string
  invoiceNumber: string
  clientId: string
  estimateId?: string
  title?: string
  status: "draft" | "sent" | "viewed" | "partially_paid" | "paid" | "overdue" | "cancelled"
  issueDate: string
  dueDate?: string
  items: LineItem[]
  subtotal: number
  discount: number
  tax: number
  adjustment: number
  total: number
  amountPaid: number
  balanceDue: number
  reference?: string
  notes?: string
  terms?: string
  createdAt: string
}

export interface Payment {
  id: string
  invoiceId: string
  amount: number
  paymentDate: string
  paymentMethod: "cash" | "bank_transfer" | "card" | "paypal" | "stripe" | "other"
  reference?: string
  notes?: string
  createdAt: string
}

export interface RecurringInvoice {
  id: string
  clientId: string
  title: string
  frequency: "daily" | "weekly" | "monthly" | "quarterly" | "yearly"
  startDate: string
  endDate?: string
  nextInvoiceDate: string
  status: "active" | "paused" | "cancelled"
  autoSend: boolean
  amount: number
  notes?: string
}

export interface Project {
  id: string
  name: string
  clientId?: string
  description?: string
  status: "planning" | "active" | "on_hold" | "completed" | "cancelled"
  budget?: number
  revenue?: number
  cost: number
  progress: number
  startDate?: string
  deadline?: string
  ownerId?: string
  taskCount?: number
  completedTasks?: number
  createdAt: string
}

export interface Task {
  id: string
  projectId?: string
  title: string
  description?: string
  status: "todo" | "in_progress" | "review" | "done" | "cancelled"
  priority: "low" | "medium" | "high" | "urgent"
  assigneeId?: string
  dueDate?: string
  completedAt?: string
  sortOrder: number
  createdAt: string
}

export interface TimeEntry {
  id: string
  projectId?: string
  taskId?: string
  userId?: string
  description?: string
  startTime: string
  endTime?: string
  durationMinutes?: number
  billable: boolean
  hourlyRate?: number
  createdAt: string
}

export interface Expense {
  id: string
  category: string
  amount: number
  expenseDate: string
  vendor?: string
  description?: string
  projectId?: string
  clientId?: string
  billable: boolean
  receiptUrl?: string
  notes?: string
  createdAt: string
}

export interface BankAccount {
  id: string
  name: string
  accountType: "bank" | "cash" | "credit_card"
  balance: number
  currency: string
  notes?: string
}

export interface Transaction {
  id: string
  accountId: string
  type: "income" | "expense" | "transfer"
  amount: number
  transactionDate: string
  description?: string
  category?: string
  reference?: string
  invoiceId?: string
  expenseId?: string
  transferAccountId?: string
  createdAt: string
}

export interface Message {
  id: string
  projectId?: string
  clientId?: string
  invoiceId?: string
  senderId?: string
  content: string
  attachmentUrl?: string
  isRead: boolean
  createdAt: string
}

export interface Notification {
  id: string
  userId?: string
  type: string
  title: string
  message?: string
  link?: string
  isRead: boolean
  createdAt: string
}

export interface EmailTemplate {
  id: string
  name: string
  eventType: string
  subject: string
  content: string
  enabled: boolean
}
