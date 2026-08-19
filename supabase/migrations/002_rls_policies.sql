-- 002_rls_policies.sql
-- Row Level Security policies for Business CRM
-- Depends on: 001_initial_schema.sql

-- ============================================================
-- HELPER FUNCTION: get current user's team_member id
-- SECURITY DEFINER bypasses RLS on team_members to avoid recursion
-- ============================================================
CREATE OR REPLACE FUNCTION get_team_member_id()
RETURNS UUID
LANGUAGE sql
SECURITY DEFINER
STABLE
AS $$
  SELECT id FROM public.team_members WHERE user_id = auth.uid() LIMIT 1;
$$;

-- ============================================================
-- SCHEMA ALTERATION: add owner_id to invoices
-- ============================================================
ALTER TABLE invoices
  ADD COLUMN IF NOT EXISTS owner_id UUID REFERENCES team_members(id);

CREATE INDEX IF NOT EXISTS idx_invoices_owner ON invoices(owner_id);

-- ============================================================
-- ENABLE ROW LEVEL SECURITY ON ALL TABLES
-- ============================================================
ALTER TABLE team_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE contacts ENABLE ROW LEVEL SECURITY;
ALTER TABLE leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimates ENABLE ROW LEVEL SECURITY;
ALTER TABLE estimate_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE recurring_invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE tasks ENABLE ROW LEVEL SECURITY;
ALTER TABLE time_entries ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE bank_accounts ENABLE ROW LEVEL SECURITY;
ALTER TABLE transactions ENABLE ROW LEVEL SECURITY;
ALTER TABLE messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE email_templates ENABLE ROW LEVEL SECURITY;
ALTER TABLE settings ENABLE ROW LEVEL SECURITY;

-- ============================================================
-- POLICIES: team_members
-- Authenticated users can read/update ONLY their own record
-- ============================================================
CREATE POLICY "team_members_select_own"
  ON team_members FOR SELECT
  TO authenticated
  USING (user_id = auth.uid());

CREATE POLICY "team_members_update_own"
  ON team_members FOR UPDATE
  TO authenticated
  USING (user_id = auth.uid())
  WITH CHECK (user_id = auth.uid());

-- ============================================================
-- POLICIES: clients — team members can CRUD all
-- ============================================================
CREATE POLICY "clients_select"
  ON clients FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "clients_insert"
  ON clients FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "clients_update"
  ON clients FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "clients_delete"
  ON clients FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: contacts — team members can CRUD all
-- ============================================================
CREATE POLICY "contacts_select"
  ON contacts FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "contacts_insert"
  ON contacts FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "contacts_update"
  ON contacts FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "contacts_delete"
  ON contacts FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: leads — team members can CRUD all
-- ============================================================
CREATE POLICY "leads_select"
  ON leads FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "leads_insert"
  ON leads FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "leads_update"
  ON leads FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "leads_delete"
  ON leads FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: estimates — team members can CRUD all
-- ============================================================
CREATE POLICY "estimates_select"
  ON estimates FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimates_insert"
  ON estimates FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimates_update"
  ON estimates FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimates_delete"
  ON estimates FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: estimate_items — team members can CRUD all
-- ============================================================
CREATE POLICY "estimate_items_select"
  ON estimate_items FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimate_items_insert"
  ON estimate_items FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimate_items_update"
  ON estimate_items FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "estimate_items_delete"
  ON estimate_items FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: invoices — team members can CRUD all
-- ============================================================
CREATE POLICY "invoices_select"
  ON invoices FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoices_insert"
  ON invoices FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoices_update"
  ON invoices FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoices_delete"
  ON invoices FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: invoice_items — team members can CRUD all
-- ============================================================
CREATE POLICY "invoice_items_select"
  ON invoice_items FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoice_items_insert"
  ON invoice_items FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoice_items_update"
  ON invoice_items FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "invoice_items_delete"
  ON invoice_items FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: payments — team members can CRUD all
-- ============================================================
CREATE POLICY "payments_select"
  ON payments FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "payments_insert"
  ON payments FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "payments_update"
  ON payments FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "payments_delete"
  ON payments FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: recurring_invoices — team members can CRUD all
-- ============================================================
CREATE POLICY "recurring_invoices_select"
  ON recurring_invoices FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "recurring_invoices_insert"
  ON recurring_invoices FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "recurring_invoices_update"
  ON recurring_invoices FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "recurring_invoices_delete"
  ON recurring_invoices FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: projects — team members can CRUD all
-- ============================================================
CREATE POLICY "projects_select"
  ON projects FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "projects_insert"
  ON projects FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "projects_update"
  ON projects FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "projects_delete"
  ON projects FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: tasks — team members can CRUD all
-- ============================================================
CREATE POLICY "tasks_select"
  ON tasks FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "tasks_insert"
  ON tasks FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "tasks_update"
  ON tasks FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "tasks_delete"
  ON tasks FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: time_entries — team members can CRUD all
-- ============================================================
CREATE POLICY "time_entries_select"
  ON time_entries FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "time_entries_insert"
  ON time_entries FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "time_entries_update"
  ON time_entries FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "time_entries_delete"
  ON time_entries FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: expenses — team members can CRUD all
-- ============================================================
CREATE POLICY "expenses_select"
  ON expenses FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "expenses_insert"
  ON expenses FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "expenses_update"
  ON expenses FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "expenses_delete"
  ON expenses FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: bank_accounts — team members can CRUD all
-- ============================================================
CREATE POLICY "bank_accounts_select"
  ON bank_accounts FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "bank_accounts_insert"
  ON bank_accounts FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "bank_accounts_update"
  ON bank_accounts FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "bank_accounts_delete"
  ON bank_accounts FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: transactions — team members can CRUD all
-- ============================================================
CREATE POLICY "transactions_select"
  ON transactions FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "transactions_insert"
  ON transactions FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "transactions_update"
  ON transactions FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "transactions_delete"
  ON transactions FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: messages — team members can CRUD all
-- ============================================================
CREATE POLICY "messages_select"
  ON messages FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "messages_insert"
  ON messages FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "messages_update"
  ON messages FOR UPDATE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL)
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "messages_delete"
  ON messages FOR DELETE
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

-- ============================================================
-- POLICIES: notifications — users can only see/update their own
-- (notifications.user_id references team_members(id))
-- ============================================================
CREATE POLICY "notifications_select_own"
  ON notifications FOR SELECT
  TO authenticated
  USING (user_id = get_team_member_id());

CREATE POLICY "notifications_insert"
  ON notifications FOR INSERT
  TO authenticated
  WITH CHECK (get_team_member_id() IS NOT NULL);

CREATE POLICY "notifications_update_own"
  ON notifications FOR UPDATE
  TO authenticated
  USING (user_id = get_team_member_id())
  WITH CHECK (user_id = get_team_member_id());

CREATE POLICY "notifications_delete_own"
  ON notifications FOR DELETE
  TO authenticated
  USING (user_id = get_team_member_id());

-- ============================================================
-- POLICIES: email_templates
-- All team members can READ; only owner/manager can WRITE
-- ============================================================
CREATE POLICY "email_templates_select"
  ON email_templates FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "email_templates_insert"
  ON email_templates FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role IN ('owner', 'manager')
    )
  );

CREATE POLICY "email_templates_update"
  ON email_templates FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role IN ('owner', 'manager')
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role IN ('owner', 'manager')
    )
  );

CREATE POLICY "email_templates_delete"
  ON email_templates FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role IN ('owner', 'manager')
    )
  );

-- ============================================================
-- POLICIES: settings
-- All team members can READ; only owner can WRITE
-- ============================================================
CREATE POLICY "settings_select"
  ON settings FOR SELECT
  TO authenticated
  USING (get_team_member_id() IS NOT NULL);

CREATE POLICY "settings_insert"
  ON settings FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role = 'owner'
    )
  );

CREATE POLICY "settings_update"
  ON settings FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role = 'owner'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role = 'owner'
    )
  );

CREATE POLICY "settings_delete"
  ON settings FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM team_members
      WHERE user_id = auth.uid()
      AND role = 'owner'
    )
  );
