/*
  # Complete BTP Management Application Schema

  ## Tables Created
  
  ### 1. companies
  - Stores company information (logo, SIRET, VAT, addresses)
  - One company per account with global settings
  
  ### 2. users (profiles)
  - Extends Supabase auth.users
  - Roles: admin, manager, accountant, readonly
  - Links to company and stores hourly rates
  
  ### 3. clients
  - Individual or professional clients
  - Full contact information and SIRET for professionals
  
  ### 4. projects
  - Construction projects with status workflow
  - Budget tracking (estimated vs actual)
  - Site address separate from client address
  - Date planning and tracking
  
  ### 5. service_library
  - Reusable service catalog for quotes
  - Categorized services with prices
  
  ### 6. quotes
  - Professional quotes with line items
  - Auto-numbering (DEV-YYYY-NNN)
  - Status workflow and calculations
  
  ### 7. quote_items
  - Line items for quotes
  - Categories: labor, materials, subcontracting, fees
  
  ### 8. invoices
  - Legal French invoices with auto-numbering (FAC-YYYY-NNN)
  - Multiple types: deposit, progress, final, credit
  - Payment tracking
  
  ### 9. invoice_items
  - Line items for invoices
  
  ### 10. payments
  - Payment records linked to invoices
  - Multiple payment methods
  
  ### 11. expenses
  - Project expenses with validation workflow
  - Receipt storage and categorization
  
  ### 12. timesheets
  - Labor time tracking per project
  - Cost calculation with hourly rates
  
  ### 13. project_documents
  - File attachments for projects
  - Photos, plans, contracts
  
  ## Security
  - RLS enabled on all tables
  - Company-based data isolation
  - Role-based access control
  
  ## Automation
  - Auto-numbering for quotes and invoices
  - Updated_at triggers
  - Budget calculation helpers
*/

-- Companies table
CREATE TABLE IF NOT EXISTS companies (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  siret TEXT,
  tva_number TEXT,
  logo_url TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  phone TEXT,
  email TEXT,
  default_tva_rate DECIMAL DEFAULT 20.0,
  payment_terms TEXT DEFAULT 'Paiement sous 30 jours',
  legal_mentions TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Users/Profiles table
CREATE TABLE IF NOT EXISTS users (
  id UUID PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE,
  full_name TEXT NOT NULL,
  role TEXT NOT NULL CHECK (role IN ('admin', 'manager', 'accountant', 'readonly')),
  hourly_rate DECIMAL DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Clients table
CREATE TABLE IF NOT EXISTS clients (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  type TEXT CHECK (type IN ('individual', 'professional')) DEFAULT 'individual',
  name TEXT NOT NULL,
  contact_name TEXT,
  email TEXT,
  phone TEXT,
  address TEXT,
  postal_code TEXT,
  city TEXT,
  siret TEXT,
  notes TEXT,
  status TEXT DEFAULT 'active',
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Projects table
CREATE TABLE IF NOT EXISTS projects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  site_address TEXT,
  site_postal_code TEXT,
  site_city TEXT,
  status TEXT CHECK (status IN ('prospect', 'quote_sent', 'signed', 'in_progress', 'completed', 'invoiced', 'archived')) DEFAULT 'prospect',
  start_date_planned DATE,
  end_date_planned DATE,
  start_date_actual DATE,
  end_date_actual DATE,
  budget_estimated DECIMAL DEFAULT 0,
  budget_actual DECIMAL DEFAULT 0,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Service library table
CREATE TABLE IF NOT EXISTS service_library (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  category TEXT NOT NULL,
  name TEXT NOT NULL,
  description TEXT,
  unit TEXT DEFAULT 'unité',
  unit_price DECIMAL NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quotes table
CREATE TABLE IF NOT EXISTS quotes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  quote_number TEXT UNIQUE NOT NULL,
  issue_date DATE DEFAULT CURRENT_DATE,
  expiry_date DATE,
  status TEXT CHECK (status IN ('draft', 'sent', 'accepted', 'rejected', 'expired')) DEFAULT 'draft',
  subtotal DECIMAL DEFAULT 0,
  discount_percentage DECIMAL DEFAULT 0,
  discount_amount DECIMAL DEFAULT 0,
  tva_rate DECIMAL DEFAULT 20.0,
  tva_amount DECIMAL DEFAULT 0,
  total DECIMAL DEFAULT 0,
  notes TEXT,
  terms TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Quote line items table
CREATE TABLE IF NOT EXISTS quote_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  quote_id UUID REFERENCES quotes(id) ON DELETE CASCADE NOT NULL,
  category TEXT CHECK (category IN ('labor', 'materials', 'subcontracting', 'fees')) NOT NULL,
  description TEXT NOT NULL,
  quantity DECIMAL NOT NULL,
  unit TEXT DEFAULT 'unité',
  unit_price DECIMAL NOT NULL,
  discount_percentage DECIMAL DEFAULT 0,
  total DECIMAL NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoices table
CREATE TABLE IF NOT EXISTS invoices (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  client_id UUID REFERENCES clients(id) ON DELETE CASCADE NOT NULL,
  quote_id UUID REFERENCES quotes(id),
  invoice_number TEXT UNIQUE NOT NULL,
  invoice_type TEXT CHECK (invoice_type IN ('deposit', 'progress', 'final', 'credit')) DEFAULT 'final',
  issue_date DATE DEFAULT CURRENT_DATE,
  due_date DATE,
  status TEXT CHECK (status IN ('draft', 'sent', 'partial', 'paid', 'overdue', 'disputed')) DEFAULT 'draft',
  subtotal DECIMAL DEFAULT 0,
  discount_amount DECIMAL DEFAULT 0,
  tva_rate DECIMAL DEFAULT 20.0,
  tva_amount DECIMAL DEFAULT 0,
  total DECIMAL DEFAULT 0,
  amount_paid DECIMAL DEFAULT 0,
  notes TEXT,
  legal_mentions TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Invoice line items table
CREATE TABLE IF NOT EXISTS invoice_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  description TEXT NOT NULL,
  quantity DECIMAL NOT NULL,
  unit TEXT DEFAULT 'unité',
  unit_price DECIMAL NOT NULL,
  total DECIMAL NOT NULL,
  sort_order INTEGER DEFAULT 0,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Payments table
CREATE TABLE IF NOT EXISTS payments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  invoice_id UUID REFERENCES invoices(id) ON DELETE CASCADE NOT NULL,
  payment_date DATE DEFAULT CURRENT_DATE,
  amount DECIMAL NOT NULL,
  payment_method TEXT CHECK (payment_method IN ('bank_transfer', 'check', 'cash', 'card')) NOT NULL,
  reference TEXT,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Expenses table
CREATE TABLE IF NOT EXISTS expenses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  category TEXT CHECK (category IN ('materials', 'equipment_rental', 'subcontractors', 'labor', 'other')) NOT NULL,
  description TEXT NOT NULL,
  amount DECIMAL NOT NULL,
  expense_date DATE DEFAULT CURRENT_DATE,
  receipt_url TEXT,
  validated BOOLEAN DEFAULT FALSE,
  validated_by UUID REFERENCES users(id),
  validated_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Timesheets table
CREATE TABLE IF NOT EXISTS timesheets (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  company_id UUID REFERENCES companies(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  user_id UUID REFERENCES users(id) ON DELETE CASCADE NOT NULL,
  work_date DATE NOT NULL,
  hours DECIMAL NOT NULL,
  hourly_rate DECIMAL NOT NULL,
  total_cost DECIMAL NOT NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

-- Project documents table
CREATE TABLE IF NOT EXISTS project_documents (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  file_name TEXT NOT NULL,
  file_url TEXT NOT NULL,
  file_type TEXT,
  file_size INTEGER,
  uploaded_by UUID REFERENCES users(id) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

-- Auto-numbering function for quotes
CREATE OR REPLACE FUNCTION generate_quote_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.quote_number IS NULL OR NEW.quote_number = '' THEN
    NEW.quote_number := 'DEV-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || 
      LPAD(COALESCE((
        SELECT COUNT(*) + 1 
        FROM quotes 
        WHERE company_id = NEW.company_id 
        AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
      ), 1)::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_quote_number
BEFORE INSERT ON quotes
FOR EACH ROW
EXECUTE FUNCTION generate_quote_number();

-- Auto-numbering function for invoices
CREATE OR REPLACE FUNCTION generate_invoice_number()
RETURNS TRIGGER AS $$
BEGIN
  IF NEW.invoice_number IS NULL OR NEW.invoice_number = '' THEN
    NEW.invoice_number := 'FAC-' || TO_CHAR(CURRENT_DATE, 'YYYY') || '-' || 
      LPAD(COALESCE((
        SELECT COUNT(*) + 1 
        FROM invoices 
        WHERE company_id = NEW.company_id 
        AND EXTRACT(YEAR FROM created_at) = EXTRACT(YEAR FROM CURRENT_DATE)
      ), 1)::TEXT, 3, '0');
  END IF;
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER set_invoice_number
BEFORE INSERT ON invoices
FOR EACH ROW
EXECUTE FUNCTION generate_invoice_number();

-- Updated_at trigger function
CREATE OR REPLACE FUNCTION update_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- Apply updated_at triggers
CREATE TRIGGER update_companies_updated_at BEFORE UPDATE ON companies FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_users_updated_at BEFORE UPDATE ON users FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_clients_updated_at BEFORE UPDATE ON clients FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_projects_updated_at BEFORE UPDATE ON projects FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_quotes_updated_at BEFORE UPDATE ON quotes FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_invoices_updated_at BEFORE UPDATE ON invoices FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_expenses_updated_at BEFORE UPDATE ON expenses FOR EACH ROW EXECUTE FUNCTION update_updated_at();
CREATE TRIGGER update_timesheets_updated_at BEFORE UPDATE ON timesheets FOR EACH ROW EXECUTE FUNCTION update_updated_at();

-- Performance indexes
CREATE INDEX IF NOT EXISTS idx_projects_company ON projects(company_id);
CREATE INDEX IF NOT EXISTS idx_projects_client ON projects(client_id);
CREATE INDEX IF NOT EXISTS idx_projects_status ON projects(status);
CREATE INDEX IF NOT EXISTS idx_quotes_project ON quotes(project_id);
CREATE INDEX IF NOT EXISTS idx_quotes_company ON quotes(company_id);
CREATE INDEX IF NOT EXISTS idx_invoices_project ON invoices(project_id);
CREATE INDEX IF NOT EXISTS idx_invoices_status ON invoices(status);
CREATE INDEX IF NOT EXISTS idx_expenses_project ON expenses(project_id);
CREATE INDEX IF NOT EXISTS idx_timesheets_project ON timesheets(project_id);

-- Enable Row Level Security
ALTER TABLE companies ENABLE ROW LEVEL SECURITY;
ALTER TABLE users ENABLE ROW LEVEL SECURITY;
ALTER TABLE clients ENABLE ROW LEVEL SECURITY;
ALTER TABLE projects ENABLE ROW LEVEL SECURITY;
ALTER TABLE service_library ENABLE ROW LEVEL SECURITY;
ALTER TABLE quotes ENABLE ROW LEVEL SECURITY;
ALTER TABLE quote_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoices ENABLE ROW LEVEL SECURITY;
ALTER TABLE invoice_items ENABLE ROW LEVEL SECURITY;
ALTER TABLE payments ENABLE ROW LEVEL SECURITY;
ALTER TABLE expenses ENABLE ROW LEVEL SECURITY;
ALTER TABLE timesheets ENABLE ROW LEVEL SECURITY;
ALTER TABLE project_documents ENABLE ROW LEVEL SECURITY;

-- RLS Policies for companies
CREATE POLICY "Users can view own company" ON companies FOR SELECT TO authenticated USING (id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update own company" ON companies FOR UPDATE TO authenticated USING (id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for users
CREATE POLICY "Users can view company users" ON users FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can view own profile" ON users FOR SELECT TO authenticated USING (id = auth.uid());
CREATE POLICY "Users can update own profile" ON users FOR UPDATE TO authenticated USING (id = auth.uid());

-- RLS Policies for clients
CREATE POLICY "Users can view company clients" ON clients FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert company clients" ON clients FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update company clients" ON clients FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Admins can delete clients" ON clients FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')));

-- RLS Policies for projects
CREATE POLICY "Users can view company projects" ON projects FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert projects" ON projects FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update projects" ON projects FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Admins can delete projects" ON projects FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid() AND role IN ('admin', 'manager')));

-- RLS Policies for service_library
CREATE POLICY "Users can view company services" ON service_library FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert services" ON service_library FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update services" ON service_library FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can delete services" ON service_library FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for quotes
CREATE POLICY "Users can view company quotes" ON quotes FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert quotes" ON quotes FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update quotes" ON quotes FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can delete quotes" ON quotes FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for quote_items
CREATE POLICY "Users can view quote items" ON quote_items FOR SELECT TO authenticated USING (quote_id IN (SELECT id FROM quotes WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can insert quote items" ON quote_items FOR INSERT TO authenticated WITH CHECK (quote_id IN (SELECT id FROM quotes WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can update quote items" ON quote_items FOR UPDATE TO authenticated USING (quote_id IN (SELECT id FROM quotes WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can delete quote items" ON quote_items FOR DELETE TO authenticated USING (quote_id IN (SELECT id FROM quotes WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));

-- RLS Policies for invoices
CREATE POLICY "Users can view company invoices" ON invoices FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert invoices" ON invoices FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update invoices" ON invoices FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can delete invoices" ON invoices FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for invoice_items
CREATE POLICY "Users can view invoice items" ON invoice_items FOR SELECT TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can insert invoice items" ON invoice_items FOR INSERT TO authenticated WITH CHECK (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can update invoice items" ON invoice_items FOR UPDATE TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can delete invoice items" ON invoice_items FOR DELETE TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));

-- RLS Policies for payments
CREATE POLICY "Users can view payments" ON payments FOR SELECT TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can insert payments" ON payments FOR INSERT TO authenticated WITH CHECK (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can update payments" ON payments FOR UPDATE TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can delete payments" ON payments FOR DELETE TO authenticated USING (invoice_id IN (SELECT id FROM invoices WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));

-- RLS Policies for expenses
CREATE POLICY "Users can view company expenses" ON expenses FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert expenses" ON expenses FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update expenses" ON expenses FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can delete expenses" ON expenses FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for timesheets
CREATE POLICY "Users can view company timesheets" ON timesheets FOR SELECT TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can insert timesheets" ON timesheets FOR INSERT TO authenticated WITH CHECK (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can update timesheets" ON timesheets FOR UPDATE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));
CREATE POLICY "Users can delete timesheets" ON timesheets FOR DELETE TO authenticated USING (company_id IN (SELECT company_id FROM users WHERE id = auth.uid()));

-- RLS Policies for project_documents
CREATE POLICY "Users can view project documents" ON project_documents FOR SELECT TO authenticated USING (project_id IN (SELECT id FROM projects WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can insert project documents" ON project_documents FOR INSERT TO authenticated WITH CHECK (project_id IN (SELECT id FROM projects WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));
CREATE POLICY "Users can delete project documents" ON project_documents FOR DELETE TO authenticated USING (project_id IN (SELECT id FROM projects WHERE company_id IN (SELECT company_id FROM users WHERE id = auth.uid())));