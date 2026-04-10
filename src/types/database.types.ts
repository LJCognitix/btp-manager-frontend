export type UserRole = 'admin' | 'manager' | 'accountant' | 'readonly';
export type ClientType = 'individual' | 'professional';
export type ProjectStatus = 'prospect' | 'quote_sent' | 'signed' | 'in_progress' | 'completed' | 'invoiced' | 'archived';
export type QuoteStatus = 'draft' | 'sent' | 'accepted' | 'rejected' | 'expired';
export type InvoiceStatus = 'draft' | 'sent' | 'partial' | 'paid' | 'overdue' | 'disputed';
export type InvoiceType = 'deposit' | 'progress' | 'final' | 'credit';
export type PaymentMethod = 'bank_transfer' | 'check' | 'cash' | 'card';
export type ExpenseCategory = 'materials' | 'equipment_rental' | 'subcontractors' | 'labor' | 'other';
export type LineItemCategory = 'labor' | 'materials' | 'subcontracting' | 'fees';

export interface Company {
  id: string;
  name: string;
  siret: string | null;
  tva_number: string | null;
  logo_url: string | null;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  phone: string | null;
  email: string | null;
  default_tva_rate: number;
  payment_terms: string;
  legal_mentions: string | null;
  created_at: string;
  updated_at: string;
}

export interface User {
  id: string;
  company_id: string | null;
  full_name: string;
  role: UserRole;
  hourly_rate: number;
  created_at: string;
  updated_at: string;
}

export interface Client {
  id: string;
  company_id: string;
  type: ClientType;
  name: string;
  contact_name: string | null;
  email: string | null;
  phone: string | null;
  address: string | null;
  postal_code: string | null;
  city: string | null;
  siret: string | null;
  notes: string | null;
  status: string;
  created_at: string;
  updated_at: string;
}

export interface Project {
  id: string;
  company_id: string;
  client_id: string;
  name: string;
  description: string | null;
  site_address: string | null;
  site_postal_code: string | null;
  site_city: string | null;
  status: ProjectStatus;
  start_date_planned: string | null;
  end_date_planned: string | null;
  start_date_actual: string | null;
  end_date_actual: string | null;
  budget_estimated: number;
  budget_actual: number;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ServiceLibrary {
  id: string;
  company_id: string;
  category: string;
  name: string;
  description: string | null;
  unit: string;
  unit_price: number;
  created_at: string;
}

export interface Quote {
  id: string;
  company_id: string;
  project_id: string;
  client_id: string;
  quote_number: string;
  issue_date: string;
  expiry_date: string | null;
  status: QuoteStatus;
  subtotal: number;
  discount_percentage: number;
  discount_amount: number;
  tva_rate: number;
  tva_amount: number;
  total: number;
  notes: string | null;
  terms: string | null;
  created_at: string;
  updated_at: string;
}

export interface QuoteItem {
  id: string;
  quote_id: string;
  category: LineItemCategory;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  discount_percentage: number;
  total: number;
  sort_order: number;
  created_at: string;
}

export interface Invoice {
  id: string;
  company_id: string;
  project_id: string;
  client_id: string;
  quote_id: string | null;
  invoice_number: string;
  invoice_type: InvoiceType;
  issue_date: string;
  due_date: string | null;
  status: InvoiceStatus;
  subtotal: number;
  discount_amount: number;
  tva_rate: number;
  tva_amount: number;
  total: number;
  amount_paid: number;
  notes: string | null;
  legal_mentions: string | null;
  created_at: string;
  updated_at: string;
}

export interface InvoiceItem {
  id: string;
  invoice_id: string;
  description: string;
  quantity: number;
  unit: string;
  unit_price: number;
  total: number;
  sort_order: number;
  created_at: string;
}

export interface Payment {
  id: string;
  invoice_id: string;
  payment_date: string;
  amount: number;
  payment_method: PaymentMethod;
  reference: string | null;
  notes: string | null;
  created_at: string;
}

export interface Expense {
  id: string;
  company_id: string;
  project_id: string | null;
  category: ExpenseCategory;
  description: string;
  amount: number;
  expense_date: string;
  receipt_url: string | null;
  supplier: string | null;
  validated: boolean;
  validated_by: string | null;
  validated_at: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface ExpenseAllocation {
  id: string;
  expense_id: string;
  project_id: string;
  percentage: number;
  amount: number;
  created_at: string;
}

export interface Timesheet {
  id: string;
  company_id: string;
  project_id: string;
  user_id: string;
  work_date: string;
  hours: number;
  hourly_rate: number;
  total_cost: number;
  description: string | null;
  created_at: string;
  updated_at: string;
}

export interface ProjectDocument {
  id: string;
  project_id: string;
  file_name: string;
  file_url: string;
  file_type: string | null;
  file_size: number | null;
  uploaded_by: string;
  created_at: string;
}
