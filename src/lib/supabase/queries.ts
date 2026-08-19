/* eslint-disable @typescript-eslint/no-explicit-any -- Supabase relational joins produce untyped nested objects */
import { createClient as createSupabaseClient } from '@/lib/supabase/client'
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
import {
  mapTeamMember,
  mapTeamMembers,
  unmapTeamMember,
  mapClient,
  mapClients,
  unmapClient,
  mapContact,
  mapContacts,
  unmapContact,
  mapLead,
  mapLeads,
  unmapLead,
  unmapLineItem,
  mapLineItems,
  mapEstimate,
  unmapEstimate,
  mapInvoice,
  unmapInvoice,
  mapPayment,
  unmapPayment,
  mapRecurringInvoice,
  unmapRecurringInvoice,
  mapProject,
  unmapProject,
  mapTask,
  unmapTask,
  mapTimeEntry,
  unmapTimeEntry,
  mapExpense,
  unmapExpense,
  mapBankAccount,
  mapBankAccounts,
  unmapBankAccount,
  mapTransaction,
  unmapTransaction,
  mapMessage,
  unmapMessage,
  mapNotification,
  mapNotifications,
  unmapNotification,
  mapEmailTemplate,
  mapEmailTemplates,
  unmapEmailTemplate,
} from '@/lib/supabase/mapping'

// ============ CLIENTS ============
export async function getClients(): Promise<Client[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return mapClients(data || [])
}

export async function getClientById(id: string): Promise<Client | null> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('clients')
    .select('*')
    .eq('id', id)
    .single()

  if (error) throw error
  return data ? mapClient(data) : null
}

export async function createClient(client: Partial<Client>): Promise<Client> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('clients')
    .insert([unmapClient(client)])
    .select()
    .single()

  if (error) throw error
  return mapClient(data)
}

export async function updateClient(id: string, updates: Partial<Client>): Promise<Client> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('clients')
    .update(unmapClient(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapClient(data)
}

export async function deleteClient(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('clients')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ CONTACTS ============
export async function getContactsByClientId(clientId: string): Promise<Contact[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('contacts')
    .select('*')
    .eq('client_id', clientId)
    .order('is_primary', { ascending: false })

  if (error) throw error
  return mapContacts(data || [])
}

export async function createContact(contact: Partial<Contact>): Promise<Contact> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('contacts')
    .insert([unmapContact(contact)])
    .select()
    .single()

  if (error) throw error
  return mapContact(data)
}

export async function updateContact(id: string, updates: Partial<Contact>): Promise<Contact> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('contacts')
    .update(unmapContact(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapContact(data)
}

export async function deleteContact(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('contacts')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ LEADS ============
export async function getLeads(): Promise<Lead[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('leads')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return mapLeads(data || [])
}

export async function createLead(lead: Partial<Lead>): Promise<Lead> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('leads')
    .insert([unmapLead(lead)])
    .select()
    .single()

  if (error) throw error
  return mapLead(data)
}

export async function updateLead(id: string, updates: Partial<Lead>): Promise<Lead> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('leads')
    .update(unmapLead(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapLead(data)
}

export async function deleteLead(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('leads')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ INVOICES ============
export async function getInvoices(): Promise<(Invoice & { client?: Client })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('invoices')
    .select(`
      *,
      client:clients(*)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapInvoice(row),
    client: row.client ? mapClient(row.client) : undefined,
  }))
}

export async function getInvoiceById(id: string): Promise<(Invoice & { client?: Client, items?: LineItem[] }) | null> {
  const supabase = createSupabaseClient()
  const { data: invoice, error: invoiceError } = await supabase
    .from('invoices')
    .select('*, client:clients(*)')
    .eq('id', id)
    .single()

  if (invoiceError) throw invoiceError

  const { data: items, error: itemsError } = await supabase
    .from('invoice_items')
    .select('*')
    .eq('invoice_id', id)
    .order('sort_order')

  if (itemsError) throw itemsError

  const mappedInvoice = mapInvoice(invoice)
  return {
    ...mappedInvoice,
    client: invoice.client ? mapClient(invoice.client) : undefined,
    items: mapLineItems(items || []),
  }
}

export async function createInvoice(invoice: Partial<Invoice>, items: Partial<LineItem[]>): Promise<Invoice> {
  const supabase = createSupabaseClient()
  const { data: newInvoice, error: invoiceError } = await supabase
    .from('invoices')
    .insert([unmapInvoice(invoice)])
    .select()
    .single()

  if (invoiceError) throw invoiceError

  if (items && items.length > 0) {
    const itemsWithInvoiceId = items.filter(item => item != null).map((item, index) => ({
      ...unmapLineItem(item),
      invoice_id: newInvoice.id,
      sort_order: index,
    }))

    const { error: itemsError } = await supabase
      .from('invoice_items')
      .insert(itemsWithInvoiceId)

    if (itemsError) throw itemsError
  }

  return mapInvoice(newInvoice)
}

export async function updateInvoice(id: string, updates: Partial<Invoice>, items?: Partial<LineItem[]>): Promise<Invoice> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('invoices')
    .update(unmapInvoice(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  if (items !== undefined) {
    await supabase
      .from('invoice_items')
      .delete()
      .eq('invoice_id', id)

    if (items.length > 0) {
      const itemsWithInvoiceId = items.filter(item => item != null).map((item, index) => ({
        ...unmapLineItem(item),
        invoice_id: id,
        sort_order: index,
      }))

      const { error: itemsError } = await supabase
        .from('invoice_items')
        .insert(itemsWithInvoiceId)

      if (itemsError) throw itemsError
    }
  }

  return mapInvoice(data)
}

export async function deleteInvoice(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('invoices')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ PAYMENTS ============
export async function getPayments(): Promise<(Payment & { invoice?: Invoice })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('payments')
    .select(`
      *,
      invoice:invoices(*)
    `)
    .order('payment_date', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapPayment(row),
    invoice: row.invoice ? mapInvoice(row.invoice) : undefined,
  }))
}

export async function createPayment(payment: Partial<Payment>): Promise<Payment> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('payments')
    .insert([unmapPayment(payment)])
    .select()
    .single()

  if (error) throw error

  // Recalculate invoice totals after payment creation
  if (payment.invoiceId) {
    await recalculateInvoiceTotals(payment.invoiceId)
  }

  return mapPayment(data)
}

export async function deletePayment(id: string): Promise<void> {
  const supabase = createSupabaseClient()

  // First, get the payment details so we can reverse the invoice totals
  const { data: payment, error: fetchError } = await supabase
    .from('payments')
    .select('id, invoice_id, amount')
    .eq('id', id)
    .single()

  if (fetchError) throw fetchError

  // Delete the payment
  const { error } = await supabase
    .from('payments')
    .delete()
    .eq('id', id)

  if (error) throw error

  // Recalculate invoice totals after payment deletion
  if (payment) {
    await recalculateInvoiceTotals(payment.invoice_id)
  }
}

export async function updatePayment(id: string, updates: Partial<Payment>): Promise<Payment> {
  const supabase = createSupabaseClient()

  // Get old payment to calculate the difference
  const { data: oldPayment, error: fetchError } = await supabase
    .from('payments')
    .select('id, invoice_id, amount')
    .eq('id', id)
    .single()

  if (fetchError) throw fetchError

  // Update the payment
  const { data, error } = await supabase
    .from('payments')
    .update(unmapPayment(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  // If amount changed or invoice changed, recalculate totals
  const newAmount = updates.amount !== undefined ? updates.amount : oldPayment.amount
  const newInvoiceId = updates.invoiceId || oldPayment.invoice_id

  if (updates.invoiceId && updates.invoiceId !== oldPayment.invoice_id) {
    // Payment moved to a different invoice - recalculate both
    await recalculateInvoiceTotals(oldPayment.invoice_id)
    await recalculateInvoiceTotals(newInvoiceId)
  } else if (Number(newAmount) !== Number(oldPayment.amount)) {
    // Amount changed on same invoice
    await recalculateInvoiceTotals(newInvoiceId)
  }

  return mapPayment(data)
}

/**
 * Recalculate invoice amount_paid, balance_due, and status
 * based on all current payments for that invoice.
 */
async function recalculateInvoiceTotals(invoiceId: string): Promise<void> {
  const supabase = createSupabaseClient()

  // Get the invoice total
  const { data: invoice, error: invoiceError } = await supabase
    .from('invoices')
    .select('total, status')
    .eq('id', invoiceId)
    .single()

  if (invoiceError) throw invoiceError

  // Sum all payments for this invoice
  const { data: allPayments, error: paymentsError } = await supabase
    .from('payments')
    .select('amount')
    .eq('invoice_id', invoiceId)

  if (paymentsError) throw paymentsError

  const totalPaid = (allPayments || []).reduce((sum, p) => sum + Number(p.amount), 0)
  const newBalanceDue = Number(invoice.total) - totalPaid

  // Determine new status - preserve overdue if applicable
  let newStatus: string
  if (newBalanceDue <= 0) {
    newStatus = 'paid'
  } else if (totalPaid > 0) {
    newStatus = 'partially_paid'
  } else if (invoice.status === 'overdue') {
    newStatus = 'overdue'
  } else if (invoice.status === 'draft') {
    newStatus = 'draft'
  } else if (invoice.status === 'cancelled') {
    newStatus = 'cancelled'
  } else {
    newStatus = 'sent'
  }

  await supabase
    .from('invoices')
    .update({
      amount_paid: totalPaid,
      balance_due: Math.max(0, newBalanceDue),
      status: newStatus,
    })
    .eq('id', invoiceId)
}

// ============ PROJECTS ============
export async function getProjects(): Promise<(Project & { client?: Client })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('projects')
    .select(`
      *,
      client:clients(*)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapProject(row),
    client: row.client ? mapClient(row.client) : undefined,
  }))
}

export async function createProject(project: Partial<Project>): Promise<Project> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('projects')
    .insert([unmapProject(project)])
    .select()
    .single()

  if (error) throw error
  return mapProject(data)
}

export async function updateProject(id: string, updates: Partial<Project>): Promise<Project> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('projects')
    .update(unmapProject(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapProject(data)
}

export async function deleteProject(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('projects')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ TASKS ============
export async function getTasks(): Promise<(Task & { project?: Project, assignee?: TeamMember })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('tasks')
    .select(`
      *,
      project:projects(*),
      assignee:team_members(*)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapTask(row),
    project: row.project ? mapProject(row.project) : undefined,
    assignee: row.assignee ? mapTeamMember(row.assignee) : undefined,
  }))
}

export async function createTask(task: Partial<Task>): Promise<Task> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('tasks')
    .insert([unmapTask(task)])
    .select()
    .single()

  if (error) throw error
  return mapTask(data)
}

export async function updateTask(id: string, updates: Partial<Task>): Promise<Task> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('tasks')
    .update(unmapTask(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapTask(data)
}

export async function deleteTask(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('tasks')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ TIME ENTRIES ============
export async function getTimeEntries(): Promise<(TimeEntry & { project?: Project, task?: Task })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('time_entries')
    .select(`
      *,
      project:projects(*),
      task:tasks(*)
    `)
    .order('start_time', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapTimeEntry(row),
    project: row.project ? mapProject(row.project) : undefined,
    task: row.task ? mapTask(row.task) : undefined,
  }))
}

export async function createTimeEntry(entry: Partial<TimeEntry>): Promise<TimeEntry> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('time_entries')
    .insert([unmapTimeEntry(entry)])
    .select()
    .single()

  if (error) throw error
  return mapTimeEntry(data)
}

export async function updateTimeEntry(id: string, updates: Partial<TimeEntry>): Promise<TimeEntry> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('time_entries')
    .update(unmapTimeEntry(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapTimeEntry(data)
}

export async function deleteTimeEntry(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('time_entries')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ EXPENSES ============
export async function getExpenses(): Promise<(Expense & { project?: Project, client?: Client })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('expenses')
    .select(`
      *,
      project:projects(*),
      client:clients(*)
    `)
    .order('expense_date', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapExpense(row),
    project: row.project ? mapProject(row.project) : undefined,
    client: row.client ? mapClient(row.client) : undefined,
  }))
}

export async function createExpense(expense: Partial<Expense>): Promise<Expense> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('expenses')
    .insert([unmapExpense(expense)])
    .select()
    .single()

  if (error) throw error
  return mapExpense(data)
}

export async function updateExpense(id: string, updates: Partial<Expense>): Promise<Expense> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('expenses')
    .update(unmapExpense(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapExpense(data)
}

export async function deleteExpense(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('expenses')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ BANK ACCOUNTS ============
export async function getBankAccounts(): Promise<BankAccount[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('bank_accounts')
    .select('*')
    .order('name')

  if (error) throw error
  return mapBankAccounts(data || [])
}

export async function createBankAccount(account: Partial<BankAccount>): Promise<BankAccount> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('bank_accounts')
    .insert([unmapBankAccount(account)])
    .select()
    .single()

  if (error) throw error
  return mapBankAccount(data)
}

export async function updateBankAccount(id: string, updates: Partial<BankAccount>): Promise<BankAccount> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('bank_accounts')
    .update(unmapBankAccount(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapBankAccount(data)
}

export async function deleteBankAccount(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('bank_accounts')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ TRANSACTIONS ============
export async function getTransactions(): Promise<(Transaction & { account?: BankAccount })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('transactions')
    .select(`
      *,
      account:bank_accounts(*)
    `)
    .order('transaction_date', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapTransaction(row),
    account: row.account ? mapBankAccount(row.account) : undefined,
  }))
}

export async function createTransaction(transaction: Partial<Transaction>): Promise<Transaction> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('transactions')
    .insert([unmapTransaction(transaction)])
    .select()
    .single()

  if (error) throw error
  return mapTransaction(data)
}

// ============ ESTIMATES ============
export async function getEstimates(): Promise<(Estimate & { client?: Client })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('estimates')
    .select(`
      *,
      client:clients(*)
    `)
    .order('created_at', { ascending: false })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapEstimate(row),
    client: row.client ? mapClient(row.client) : undefined,
  }))
}

export async function createEstimate(estimate: Partial<Estimate>, items: Partial<LineItem[]>): Promise<Estimate> {
  const supabase = createSupabaseClient()
  const { data: newEstimate, error: estimateError } = await supabase
    .from('estimates')
    .insert([unmapEstimate(estimate)])
    .select()
    .single()

  if (estimateError) throw estimateError

  if (items && items.length > 0) {
    const itemsWithEstimateId = items.filter(item => item != null).map((item, index) => ({
      ...unmapLineItem(item),
      estimate_id: newEstimate.id,
      sort_order: index,
    }))

    const { error: itemsError } = await supabase
      .from('estimate_items')
      .insert(itemsWithEstimateId)

    if (itemsError) throw itemsError
  }

  return mapEstimate(newEstimate)
}

export async function updateEstimate(id: string, updates: Partial<Estimate>, items?: Partial<LineItem[]>): Promise<Estimate> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('estimates')
    .update(unmapEstimate(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error

  if (items !== undefined) {
    await supabase
      .from('estimate_items')
      .delete()
      .eq('estimate_id', id)

    if (items.length > 0) {
      const itemsWithEstimateId = items.filter(item => item != null).map((item, index) => ({
        ...unmapLineItem(item),
        estimate_id: id,
        sort_order: index,
      }))

      const { error: itemsError } = await supabase
        .from('estimate_items')
        .insert(itemsWithEstimateId)

      if (itemsError) throw itemsError
    }
  }

  return mapEstimate(data)
}

export async function deleteEstimate(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('estimates')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ RECURRING INVOICES ============
export async function getRecurringInvoices(): Promise<(RecurringInvoice & { client?: Client })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('recurring_invoices')
    .select(`
      *,
      client:clients(*)
    `)
    .order('next_invoice_date')

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapRecurringInvoice(row),
    client: row.client ? mapClient(row.client) : undefined,
  }))
}

export async function createRecurringInvoice(recurring: Partial<RecurringInvoice>): Promise<RecurringInvoice> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('recurring_invoices')
    .insert([unmapRecurringInvoice(recurring)])
    .select()
    .single()

  if (error) throw error
  return mapRecurringInvoice(data)
}

export async function updateRecurringInvoice(id: string, updates: Partial<RecurringInvoice>): Promise<RecurringInvoice> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('recurring_invoices')
    .update(unmapRecurringInvoice(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapRecurringInvoice(data)
}

export async function deleteRecurringInvoice(id: string): Promise<void> {
  const supabase = createSupabaseClient()
  const { error } = await supabase
    .from('recurring_invoices')
    .delete()
    .eq('id', id)

  if (error) throw error
}

// ============ TEAM MEMBERS ============
export async function getTeamMembers(): Promise<TeamMember[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('team_members')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return mapTeamMembers(data || [])
}

export async function createTeamMember(member: Partial<TeamMember>): Promise<TeamMember> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('team_members')
    .insert([unmapTeamMember(member)])
    .select()
    .single()

  if (error) throw error
  return mapTeamMember(data)
}

// ============ MESSAGES ============
export async function getMessages(): Promise<(Message & { sender?: TeamMember })[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('messages')
    .select(`
      *,
      sender:team_members(*)
    `)
    .order('created_at', { ascending: true })

  if (error) throw error
  return (data || []).map((row: any) => ({
    ...mapMessage(row),
    sender: row.sender ? mapTeamMember(row.sender) : undefined,
  }))
}

export async function createMessage(message: Partial<Message>): Promise<Message> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('messages')
    .insert([unmapMessage(message)])
    .select()
    .single()

  if (error) throw error
  return mapMessage(data)
}

// ============ NOTIFICATIONS ============
export async function getNotifications(): Promise<Notification[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('notifications')
    .select('*')
    .order('created_at', { ascending: false })

  if (error) throw error
  return mapNotifications(data || [])
}

export async function updateNotification(id: string, updates: Partial<Notification>): Promise<Notification> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('notifications')
    .update(unmapNotification(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapNotification(data)
}

// ============ EMAIL TEMPLATES ============
export async function getEmailTemplates(): Promise<EmailTemplate[]> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('email_templates')
    .select('*')
    .order('name')

  if (error) throw error
  return mapEmailTemplates(data || [])
}

export async function updateEmailTemplate(id: string, updates: Partial<EmailTemplate>): Promise<EmailTemplate> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('email_templates')
    .update(unmapEmailTemplate(updates))
    .eq('id', id)
    .select()
    .single()

  if (error) throw error
  return mapEmailTemplate(data)
}

export async function createEmailTemplate(template: Partial<EmailTemplate>): Promise<EmailTemplate> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('email_templates')
    .insert([unmapEmailTemplate(template)])
    .select()
    .single()

  if (error) throw error
  return mapEmailTemplate(data)
}

// ============ SETTINGS ============
export async function getSettings(): Promise<Record<string, string>> {
  const supabase = createSupabaseClient()
  const { data, error } = await supabase
    .from('settings')
    .select('*')

  if (error) throw error

  const settings: Record<string, string> = {}
  data?.forEach((s: any) => {
    settings[s.key] = s.value
  })
  return settings
}

export async function updateSettings(updates: Record<string, string>): Promise<void> {
  const supabase = createSupabaseClient()
  for (const [key, value] of Object.entries(updates)) {
    const { error } = await supabase
      .from('settings')
      .upsert({ key, value }, { onConflict: 'key' })

    if (error) throw error
  }
}
