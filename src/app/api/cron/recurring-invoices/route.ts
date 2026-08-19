/**
 * Recurring Invoice Processor
 * Runs as Vercel Cron Job to create invoices from recurring schedules
 * 
 * Configure in vercel.json:
 * {
 *   "crons": [
 *     {
 *       "path": "/api/cron/recurring-invoices",
 *       "schedule": "0 0 * * *"  // Daily at midnight
 *     }
 *   ]
 * }
 */

import { createClient } from '@/lib/supabase/server'
import { NextResponse } from 'next/server'

export const dynamic = 'force-dynamic'
export const revalidate = 0

export async function GET(request: Request) {
  // Verify cron secret (Vercel sends this automatically)
  const authHeader = request.headers.get('authorization')
  if (authHeader !== `Bearer ${process.env.CRON_SECRET}`) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const supabase = await createClient()
    const today = new Date().toISOString().split('T')[0]

    // Find recurring invoices due today
    const { data: dueInvoices, error: fetchError } = await supabase
      .from('recurring_invoices')
      .select('*')
      .eq('status', 'active')
      .lte('next_invoice_date', today)

    if (fetchError) throw fetchError
    if (!dueInvoices || dueInvoices.length === 0) {
      return NextResponse.json({ message: 'No invoices due', processed: 0 })
    }

    let processed = 0
    const errors: string[] = []

    for (const recurring of dueInvoices) {
      try {
        // Get line items for this recurring invoice
        const { data: items, error: itemsError } = await supabase
          .from('recurring_invoice_items')
          .select('*')
          .eq('recurring_invoice_id', recurring.id)

        if (itemsError) throw itemsError

        // Calculate totals
        const lineItems = (items || []).map((i: any) => ({
          description: i.description,
          quantity: i.quantity,
          unit_price: i.unit_price,
          amount: i.quantity * i.unit_price,
        }))

        const subtotal = lineItems.reduce((sum: number, item: any) => sum + item.amount, 0)
        const tax = subtotal * ((recurring.tax_rate || 0) / 100)
        const discount = subtotal * ((recurring.discount || 0) / 100)
        const total = subtotal + tax - discount

        // Create invoice
        const invoiceData = {
          client_id: recurring.client_id,
          invoice_number: `INV-${Date.now()}`,
          title: recurring.title,
          issue_date: today,
          due_date: new Date(Date.now() + (recurring.payment_terms || 30) * 24 * 60 * 60 * 1000).toISOString().split('T')[0],
          subtotal,
          tax,
          discount,
          total,
          amount_paid: 0,
          balance_due: total,
          status: 'sent',
          notes: recurring.notes,
        }

        const { data: newInvoice, error: invoiceError } = await supabase
          .from('invoices')
          .insert(invoiceData)
          .select()
          .single()

        if (invoiceError) throw invoiceError

        // Create invoice items
        if (lineItems.length > 0) {
          const { error: itemsInsertError } = await supabase
            .from('invoice_items')
            .insert(lineItems.map((item: any) => ({
              invoice_id: newInvoice.id,
              ...item,
            })))

          if (itemsInsertError) throw itemsInsertError
        }

        // Update next_invoice_date
        const nextDate = calculateNextDate(recurring.next_invoice_date, recurring.frequency)
        const { error: updateError } = await supabase
          .from('recurring_invoices')
          .update({ next_invoice_date: nextDate })
          .eq('id', recurring.id)

        if (updateError) throw updateError

        processed++
      } catch (error) {
        errors.push(`Failed to process recurring invoice ${recurring.id}: ${error}`)
      }
    }

    return NextResponse.json({
      message: `Processed ${processed} invoices`,
      processed,
      errors: errors.length > 0 ? errors : undefined,
    })
  } catch (error) {
    console.error('Cron job error:', error)
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    )
  }
}

function calculateNextDate(currentDate: string, frequency: string): string {
  const date = new Date(currentDate)
  
  switch (frequency) {
    case 'daily':
      date.setDate(date.getDate() + 1)
      break
    case 'weekly':
      date.setDate(date.getDate() + 7)
      break
    case 'monthly':
      date.setMonth(date.getMonth() + 1)
      break
    case 'yearly':
      date.setFullYear(date.getFullYear() + 1)
      break
    default:
      date.setMonth(date.getMonth() + 1)
  }
  
  return date.toISOString().split('T')[0]
}
