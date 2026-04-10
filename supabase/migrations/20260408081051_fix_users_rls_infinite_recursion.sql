/*
  # Fix infinite recursion in users table RLS policies

  1. Changes
    - Drop all existing policies that cause recursion
    - Create helper function to get user's company_id
    - Recreate all policies using the helper function to avoid recursion
  
  2. Security
    - Users can only see their own profile directly
    - Company access is based on company_id from helper function
    - All policies check authentication status
*/

-- Drop all existing policies to avoid conflicts
DROP POLICY IF EXISTS "Users can view company users" ON users;
DROP POLICY IF EXISTS "Users can view own profile" ON users;
DROP POLICY IF EXISTS "Users can update own profile" ON users;
DROP POLICY IF EXISTS "Users can view own company" ON companies;
DROP POLICY IF EXISTS "Users can update own company" ON companies;
DROP POLICY IF EXISTS "Users can view company clients" ON clients;
DROP POLICY IF EXISTS "Users can insert company clients" ON clients;
DROP POLICY IF EXISTS "Users can update company clients" ON clients;
DROP POLICY IF EXISTS "Admins can delete clients" ON clients;
DROP POLICY IF EXISTS "Users can view company projects" ON projects;
DROP POLICY IF EXISTS "Users can insert projects" ON projects;
DROP POLICY IF EXISTS "Users can update projects" ON projects;
DROP POLICY IF EXISTS "Admins can delete projects" ON projects;
DROP POLICY IF EXISTS "Users can view company services" ON service_library;
DROP POLICY IF EXISTS "Users can insert services" ON service_library;
DROP POLICY IF EXISTS "Users can update services" ON service_library;
DROP POLICY IF EXISTS "Users can delete services" ON service_library;
DROP POLICY IF EXISTS "Users can view company quotes" ON quotes;
DROP POLICY IF EXISTS "Users can insert quotes" ON quotes;
DROP POLICY IF EXISTS "Users can update quotes" ON quotes;
DROP POLICY IF EXISTS "Users can delete quotes" ON quotes;
DROP POLICY IF EXISTS "Users can view quote items" ON quote_items;
DROP POLICY IF EXISTS "Users can insert quote items" ON quote_items;
DROP POLICY IF EXISTS "Users can update quote items" ON quote_items;
DROP POLICY IF EXISTS "Users can delete quote items" ON quote_items;
DROP POLICY IF EXISTS "Users can view company invoices" ON invoices;
DROP POLICY IF EXISTS "Users can insert invoices" ON invoices;
DROP POLICY IF EXISTS "Users can update invoices" ON invoices;
DROP POLICY IF EXISTS "Users can delete invoices" ON invoices;
DROP POLICY IF EXISTS "Users can view invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Users can insert invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Users can update invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Users can delete invoice items" ON invoice_items;
DROP POLICY IF EXISTS "Users can view payments" ON payments;
DROP POLICY IF EXISTS "Users can insert payments" ON payments;
DROP POLICY IF EXISTS "Users can update payments" ON payments;
DROP POLICY IF EXISTS "Users can delete payments" ON payments;
DROP POLICY IF EXISTS "Users can view company expenses" ON expenses;
DROP POLICY IF EXISTS "Users can insert expenses" ON expenses;
DROP POLICY IF EXISTS "Users can update expenses" ON expenses;
DROP POLICY IF EXISTS "Users can delete expenses" ON expenses;
DROP POLICY IF EXISTS "Users can view company timesheets" ON timesheets;
DROP POLICY IF EXISTS "Users can insert timesheets" ON timesheets;
DROP POLICY IF EXISTS "Users can update timesheets" ON timesheets;
DROP POLICY IF EXISTS "Users can delete timesheets" ON timesheets;
DROP POLICY IF EXISTS "Users can view project documents" ON project_documents;
DROP POLICY IF EXISTS "Users can insert project documents" ON project_documents;
DROP POLICY IF EXISTS "Users can delete project documents" ON project_documents;

-- Create a helper function to get user's company_id without causing recursion
-- This function bypasses RLS by using SECURITY DEFINER
CREATE OR REPLACE FUNCTION get_user_company_id()
RETURNS UUID
LANGUAGE SQL
SECURITY DEFINER
STABLE
SET search_path = public
AS $$
  SELECT company_id FROM public.users WHERE id = auth.uid()
$$;

-- RLS Policies for users (no recursion - direct auth.uid() check only)
CREATE POLICY "Users can view own profile" ON users FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Users can update own profile" ON users FOR UPDATE TO authenticated USING (id = auth.uid());
CREATE POLICY "System can insert users" ON users FOR INSERT TO authenticated WITH CHECK (id = auth.uid());

-- RLS Policies for companies
CREATE POLICY "Users can view own company" ON companies FOR SELECT TO authenticated USING (id = get_user_company_id());
CREATE POLICY "Users can update own company" ON companies FOR UPDATE TO authenticated USING (id = get_user_company_id());

-- RLS Policies for clients
CREATE POLICY "Users can view company clients" ON clients FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert company clients" ON clients FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update company clients" ON clients FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete clients" ON clients FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for projects
CREATE POLICY "Users can view company projects" ON projects FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert projects" ON projects FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update projects" ON projects FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete projects" ON projects FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for service_library
CREATE POLICY "Users can view company services" ON service_library FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert services" ON service_library FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update services" ON service_library FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete services" ON service_library FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for quotes
CREATE POLICY "Users can view company quotes" ON quotes FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert quotes" ON quotes FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update quotes" ON quotes FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete quotes" ON quotes FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for quote_items
CREATE POLICY "Users can view quote items" ON quote_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM quotes WHERE quotes.id = quote_items.quote_id AND quotes.company_id = get_user_company_id())
);
CREATE POLICY "Users can insert quote items" ON quote_items FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM quotes WHERE quotes.id = quote_items.quote_id AND quotes.company_id = get_user_company_id())
);
CREATE POLICY "Users can update quote items" ON quote_items FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM quotes WHERE quotes.id = quote_items.quote_id AND quotes.company_id = get_user_company_id())
);
CREATE POLICY "Users can delete quote items" ON quote_items FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM quotes WHERE quotes.id = quote_items.quote_id AND quotes.company_id = get_user_company_id())
);

-- RLS Policies for invoices
CREATE POLICY "Users can view company invoices" ON invoices FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert invoices" ON invoices FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update invoices" ON invoices FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete invoices" ON invoices FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for invoice_items
CREATE POLICY "Users can view invoice items" ON invoice_items FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can insert invoice items" ON invoice_items FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can update invoice items" ON invoice_items FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can delete invoice items" ON invoice_items FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = invoice_items.invoice_id AND invoices.company_id = get_user_company_id())
);

-- RLS Policies for payments
CREATE POLICY "Users can view payments" ON payments FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = payments.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can insert payments" ON payments FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = payments.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can update payments" ON payments FOR UPDATE TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = payments.invoice_id AND invoices.company_id = get_user_company_id())
);
CREATE POLICY "Users can delete payments" ON payments FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM invoices WHERE invoices.id = payments.invoice_id AND invoices.company_id = get_user_company_id())
);

-- RLS Policies for expenses
CREATE POLICY "Users can view company expenses" ON expenses FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert expenses" ON expenses FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update expenses" ON expenses FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete expenses" ON expenses FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for timesheets
CREATE POLICY "Users can view company timesheets" ON timesheets FOR SELECT TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can insert timesheets" ON timesheets FOR INSERT TO authenticated WITH CHECK (company_id = get_user_company_id());
CREATE POLICY "Users can update timesheets" ON timesheets FOR UPDATE TO authenticated USING (company_id = get_user_company_id());
CREATE POLICY "Users can delete timesheets" ON timesheets FOR DELETE TO authenticated USING (company_id = get_user_company_id());

-- RLS Policies for project_documents
CREATE POLICY "Users can view project documents" ON project_documents FOR SELECT TO authenticated USING (
  EXISTS (SELECT 1 FROM projects WHERE projects.id = project_documents.project_id AND projects.company_id = get_user_company_id())
);
CREATE POLICY "Users can insert project documents" ON project_documents FOR INSERT TO authenticated WITH CHECK (
  EXISTS (SELECT 1 FROM projects WHERE projects.id = project_documents.project_id AND projects.company_id = get_user_company_id())
);
CREATE POLICY "Users can delete project documents" ON project_documents FOR DELETE TO authenticated USING (
  EXISTS (SELECT 1 FROM projects WHERE projects.id = project_documents.project_id AND projects.company_id = get_user_company_id())
);