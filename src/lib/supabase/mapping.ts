/**
 * Database field mapping utilities
 * Converts snake_case database fields to camelCase TypeScript interfaces
 */

import type {
  TeamMember,
  Client,
  Contact,
  Lead,
  Estimate,
  Invoice,
  Payment,
  RecurringInvoice,
  Project,
  Task,
  TimeEntry,
  Expense,
  BankAccount,
  Transaction,
  Message,
  Notification,
  EmailTemplate,
  LineItem,
} from '@/types'

// Generic snake_case to camelCase converter
function toCamelCase(str: string): string {
  return str.replace(/_([a-z])/g, (_, letter) => letter.toUpperCase())
}

function toSnakeCase(str: string): string {
  return str.replace(/[A-Z]/g, (letter) => `_${letter.toLowerCase()}`)
}

// Convert database row to client object
function mapObject<T>(row: Record<string, any>, fieldMap: Record<string, string>): T {
  const mapped: Record<string, any> = {}
  
  for (const [dbKey, value] of Object.entries(row)) {
    const clientKey = fieldMap[dbKey] || toCamelCase(dbKey)
    mapped[clientKey] = value
  }
  
  return mapped as T
}

// Convert client object to database row
function unmapObject<T>(obj: Record<string, any>, fieldMap: Record<string, string>): T {
  const mapped: Record<string, any> = {}
  const reverseMap: Record<string, string> = {}
  
  for (const [dbKey, clientKey] of Object.entries(fieldMap)) {
    reverseMap[clientKey] = dbKey
  }
  
  for (const [clientKey, value] of Object.entries(obj)) {
    const dbKey = reverseMap[clientKey] || toSnakeCase(clientKey)
    mapped[dbKey] = value
  }
  
  return mapped as T
}

// Field mappings for each entity
const TEAM_MEMBER_FIELDS = {
  id: 'id',
  email: 'email',
  first_name: 'firstName',
  last_name: 'lastName',
  avatar_url: 'avatarUrl',
  role: 'role',
  status: 'status',
}

const CLIENT_FIELDS = {
  id: 'id',
  name: 'name',
  email: 'email',
  phone: 'phone',
  website: 'website',
  address: 'address',
  city: 'city',
  state: 'state',
  country: 'country',
  postal_code: 'postalCode',
  status: 'status',
  industry: 'industry',
  notes: 'notes',
  owner_id: 'ownerId',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const CONTACT_FIELDS = {
  id: 'id',
  client_id: 'clientId',
  first_name: 'firstName',
  last_name: 'lastName',
  email: 'email',
  phone: 'phone',
  job_title: 'jobTitle',
  is_primary: 'isPrimary',
  notes: 'notes',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const LEAD_FIELDS = {
  id: 'id',
  name: 'name',
  email: 'email',
  phone: 'phone',
  company: 'company',
  source: 'source',
  status: 'status',
  estimated_value: 'estimatedValue',
  owner_id: 'ownerId',
  follow_up_date: 'followUpDate',
  notes: 'notes',
  converted_to_client_id: 'convertedToClientId',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const LINE_ITEM_FIELDS = {
  id: 'id',
  description: 'description',
  quantity: 'quantity',
  rate: 'rate',
  discount: 'discount',
  tax: 'tax',
  amount: 'amount',
}

const ESTIMATE_FIELDS = {
  id: 'id',
  estimate_number: 'estimateNumber',
  client_id: 'clientId',
  title: 'title',
  status: 'status',
  issue_date: 'issueDate',
  expiry_date: 'expiryDate',
  subtotal: 'subtotal',
  discount: 'discount',
  tax: 'tax',
  total: 'total',
  notes: 'notes',
  terms: 'terms',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const INVOICE_FIELDS = {
  id: 'id',
  invoice_number: 'invoiceNumber',
  client_id: 'clientId',
  estimate_id: 'estimateId',
  title: 'title',
  status: 'status',
  issue_date: 'issueDate',
  due_date: 'dueDate',
  subtotal: 'subtotal',
  discount: 'discount',
  tax: 'tax',
  adjustment: 'adjustment',
  total: 'total',
  amount_paid: 'amountPaid',
  balance_due: 'balanceDue',
  reference: 'reference',
  notes: 'notes',
  terms: 'terms',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const PAYMENT_FIELDS = {
  id: 'id',
  invoice_id: 'invoiceId',
  amount: 'amount',
  payment_date: 'paymentDate',
  payment_method: 'paymentMethod',
  reference: 'reference',
  notes: 'notes',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const RECURRING_INVOICE_FIELDS = {
  id: 'id',
  client_id: 'clientId',
  title: 'title',
  frequency: 'frequency',
  start_date: 'startDate',
  end_date: 'endDate',
  next_invoice_date: 'nextInvoiceDate',
  status: 'status',
  auto_send: 'autoSend',
  amount: 'amount',
  notes: 'notes',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const PROJECT_FIELDS = {
  id: 'id',
  name: 'name',
  client_id: 'clientId',
  description: 'description',
  status: 'status',
  budget: 'budget',
  revenue: 'revenue',
  cost: 'cost',
  progress: 'progress',
  start_date: 'startDate',
  deadline: 'deadline',
  owner_id: 'ownerId',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const TASK_FIELDS = {
  id: 'id',
  project_id: 'projectId',
  title: 'title',
  description: 'description',
  status: 'status',
  priority: 'priority',
  assignee_id: 'assigneeId',
  due_date: 'dueDate',
  completed_at: 'completedAt',
  sort_order: 'sortOrder',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const TIME_ENTRY_FIELDS = {
  id: 'id',
  project_id: 'projectId',
  task_id: 'taskId',
  user_id: 'userId',
  description: 'description',
  start_time: 'startTime',
  end_time: 'endTime',
  duration_minutes: 'durationMinutes',
  billable: 'billable',
  hourly_rate: 'hourlyRate',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const EXPENSE_FIELDS = {
  id: 'id',
  category: 'category',
  amount: 'amount',
  expense_date: 'expenseDate',
  vendor: 'vendor',
  description: 'description',
  project_id: 'projectId',
  client_id: 'clientId',
  billable: 'billable',
  receipt_url: 'receiptUrl',
  notes: 'notes',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const BANK_ACCOUNT_FIELDS = {
  id: 'id',
  name: 'name',
  account_type: 'accountType',
  balance: 'balance',
  currency: 'currency',
  notes: 'notes',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const TRANSACTION_FIELDS = {
  id: 'id',
  account_id: 'accountId',
  type: 'type',
  amount: 'amount',
  transaction_date: 'transactionDate',
  description: 'description',
  category: 'category',
  reference: 'reference',
  invoice_id: 'invoiceId',
  expense_id: 'expenseId',
  transfer_account_id: 'transferAccountId',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

const MESSAGE_FIELDS = {
  id: 'id',
  project_id: 'projectId',
  client_id: 'clientId',
  invoice_id: 'invoiceId',
  sender_id: 'senderId',
  content: 'content',
  attachment_url: 'attachmentUrl',
  is_read: 'isRead',
  created_at: 'createdAt',
}

const NOTIFICATION_FIELDS = {
  id: 'id',
  user_id: 'userId',
  type: 'type',
  title: 'title',
  message: 'message',
  link: 'link',
  is_read: 'isRead',
  created_at: 'createdAt',
}

const EMAIL_TEMPLATE_FIELDS = {
  id: 'id',
  name: 'name',
  event_type: 'eventType',
  subject: 'subject',
  content: 'content',
  enabled: 'enabled',
  created_at: 'createdAt',
  updated_at: 'updatedAt',
}

// Mapping functions
export function mapTeamMember(row: Record<string, any>): TeamMember {
  return mapObject<TeamMember>(row, TEAM_MEMBER_FIELDS)
}

export function mapTeamMembers(rows: Record<string, any>[]): TeamMember[] {
  return rows.map(mapTeamMember)
}

export function unmapTeamMember(obj: Partial<TeamMember>): Record<string, any> {
  return unmapObject(obj, TEAM_MEMBER_FIELDS)
}

export function mapClient(row: Record<string, any>): Client {
  const client = mapObject<Client>(row, CLIENT_FIELDS)
  // Initialize contacts array if not present
  if (!client.contacts) {
    client.contacts = []
  }
  return client
}

export function mapClients(rows: Record<string, any>[]): Client[] {
  return rows.map(mapClient)
}

export function unmapClient(obj: Partial<Client>): Record<string, any> {
  return unmapObject(obj, CLIENT_FIELDS)
}

export function mapContact(row: Record<string, any>): Contact {
  return mapObject<Contact>(row, CONTACT_FIELDS)
}

export function mapContacts(rows: Record<string, any>[]): Contact[] {
  return rows.map(mapContact)
}

export function unmapContact(obj: Partial<Contact>): Record<string, any> {
  return unmapObject(obj, CONTACT_FIELDS)
}

export function mapLead(row: Record<string, any>): Lead {
  return mapObject<Lead>(row, LEAD_FIELDS)
}

export function mapLeads(rows: Record<string, any>[]): Lead[] {
  return rows.map(mapLead)
}

export function unmapLead(obj: Partial<Lead>): Record<string, any> {
  return unmapObject(obj, LEAD_FIELDS)
}

export function mapLineItem(row: Record<string, any>): LineItem {
  return mapObject<LineItem>(row, LINE_ITEM_FIELDS)
}

export function mapLineItems(rows: Record<string, any>[]): LineItem[] {
  return rows.map(mapLineItem)
}

export function unmapLineItem(obj: Partial<LineItem>): Record<string, any> {
  return unmapObject(obj, LINE_ITEM_FIELDS)
}

export function mapEstimate(row: Record<string, any>): Estimate {
  const estimate = mapObject<Estimate>(row, ESTIMATE_FIELDS)
  // Initialize items array if not present
  if (!estimate.items) {
    estimate.items = []
  }
  return estimate
}

export function mapEstimates(rows: Record<string, any>[]): Estimate[] {
  return rows.map(mapEstimate)
}

export function unmapEstimate(obj: Partial<Estimate>): Record<string, any> {
  return unmapObject(obj, ESTIMATE_FIELDS)
}

export function mapInvoice(row: Record<string, any>): Invoice {
  const invoice = mapObject<Invoice>(row, INVOICE_FIELDS)
  // Initialize items array if not present
  if (!invoice.items) {
    invoice.items = []
  }
  return invoice
}

export function mapInvoices(rows: Record<string, any>[]): Invoice[] {
  return rows.map(mapInvoice)
}

export function unmapInvoice(obj: Partial<Invoice>): Record<string, any> {
  return unmapObject(obj, INVOICE_FIELDS)
}

export function mapPayment(row: Record<string, any>): Payment {
  return mapObject<Payment>(row, PAYMENT_FIELDS)
}

export function mapPayments(rows: Record<string, any>[]): Payment[] {
  return rows.map(mapPayment)
}

export function unmapPayment(obj: Partial<Payment>): Record<string, any> {
  return unmapObject(obj, PAYMENT_FIELDS)
}

export function mapRecurringInvoice(row: Record<string, any>): RecurringInvoice {
  return mapObject<RecurringInvoice>(row, RECURRING_INVOICE_FIELDS)
}

export function mapRecurringInvoices(rows: Record<string, any>[]): RecurringInvoice[] {
  return rows.map(mapRecurringInvoice)
}

export function unmapRecurringInvoice(obj: Partial<RecurringInvoice>): Record<string, any> {
  return unmapObject(obj, RECURRING_INVOICE_FIELDS)
}

export function mapProject(row: Record<string, any>): Project {
  return mapObject<Project>(row, PROJECT_FIELDS)
}

export function mapProjects(rows: Record<string, any>[]): Project[] {
  return rows.map(mapProject)
}

export function unmapProject(obj: Partial<Project>): Record<string, any> {
  return unmapObject(obj, PROJECT_FIELDS)
}

export function mapTask(row: Record<string, any>): Task {
  return mapObject<Task>(row, TASK_FIELDS)
}

export function mapTasks(rows: Record<string, any>[]): Task[] {
  return rows.map(mapTask)
}

export function unmapTask(obj: Partial<Task>): Record<string, any> {
  return unmapObject(obj, TASK_FIELDS)
}

export function mapTimeEntry(row: Record<string, any>): TimeEntry {
  return mapObject<TimeEntry>(row, TIME_ENTRY_FIELDS)
}

export function mapTimeEntries(rows: Record<string, any>[]): TimeEntry[] {
  return rows.map(mapTimeEntry)
}

export function unmapTimeEntry(obj: Partial<TimeEntry>): Record<string, any> {
  return unmapObject(obj, TIME_ENTRY_FIELDS)
}

export function mapExpense(row: Record<string, any>): Expense {
  return mapObject<Expense>(row, EXPENSE_FIELDS)
}

export function mapExpenses(rows: Record<string, any>[]): Expense[] {
  return rows.map(mapExpense)
}

export function unmapExpense(obj: Partial<Expense>): Record<string, any> {
  return unmapObject(obj, EXPENSE_FIELDS)
}

export function mapBankAccount(row: Record<string, any>): BankAccount {
  return mapObject<BankAccount>(row, BANK_ACCOUNT_FIELDS)
}

export function mapBankAccounts(rows: Record<string, any>[]): BankAccount[] {
  return rows.map(mapBankAccount)
}

export function unmapBankAccount(obj: Partial<BankAccount>): Record<string, any> {
  return unmapObject(obj, BANK_ACCOUNT_FIELDS)
}

export function mapTransaction(row: Record<string, any>): Transaction {
  return mapObject<Transaction>(row, TRANSACTION_FIELDS)
}

export function mapTransactions(rows: Record<string, any>[]): Transaction[] {
  return rows.map(mapTransaction)
}

export function unmapTransaction(obj: Partial<Transaction>): Record<string, any> {
  return unmapObject(obj, TRANSACTION_FIELDS)
}

export function mapMessage(row: Record<string, any>): Message {
  return mapObject<Message>(row, MESSAGE_FIELDS)
}

export function mapMessages(rows: Record<string, any>[]): Message[] {
  return rows.map(mapMessage)
}

export function unmapMessage(obj: Partial<Message>): Record<string, any> {
  return unmapObject(obj, MESSAGE_FIELDS)
}

export function mapNotification(row: Record<string, any>): Notification {
  return mapObject<Notification>(row, NOTIFICATION_FIELDS)
}

export function mapNotifications(rows: Record<string, any>[]): Notification[] {
  return rows.map(mapNotification)
}

export function unmapNotification(obj: Partial<Notification>): Record<string, any> {
  return unmapObject(obj, NOTIFICATION_FIELDS)
}

export function mapEmailTemplate(row: Record<string, any>): EmailTemplate {
  return mapObject<EmailTemplate>(row, EMAIL_TEMPLATE_FIELDS)
}

export function mapEmailTemplates(rows: Record<string, any>[]): EmailTemplate[] {
  return rows.map(mapEmailTemplate)
}

export function unmapEmailTemplate(obj: Partial<EmailTemplate>): Record<string, any> {
  return unmapObject(obj, EMAIL_TEMPLATE_FIELDS)
}
