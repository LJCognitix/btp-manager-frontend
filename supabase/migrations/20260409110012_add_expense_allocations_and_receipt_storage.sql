/*
  # Add expense allocations for multi-project splitting

  ## Summary
  This migration adds support for allocating a single expense across multiple
  projects by percentage. It also makes project_id optional on expenses since
  allocations can now handle the project association.

  ## Changes

  ### New Tables
  - `expense_allocations`
    - `id` (uuid, primary key)
    - `expense_id` (uuid, FK to expenses)
    - `project_id` (uuid, FK to projects)
    - `percentage` (numeric, 0-100)
    - `amount` (numeric, computed portion of the expense)
    - `created_at` (timestamptz)

  ### Modified Tables
  - `expenses`
    - `project_id` made nullable (expense can be unallocated or split via allocations table)
    - `supplier` column added (optional supplier name)

  ## Security
  - RLS enabled on expense_allocations
  - Policies: users can only access allocations for expenses belonging to their company
*/

ALTER TABLE expenses ALTER COLUMN project_id DROP NOT NULL;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM information_schema.columns
    WHERE table_name = 'expenses' AND column_name = 'supplier'
  ) THEN
    ALTER TABLE expenses ADD COLUMN supplier TEXT;
  END IF;
END $$;

CREATE TABLE IF NOT EXISTS expense_allocations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  expense_id UUID REFERENCES expenses(id) ON DELETE CASCADE NOT NULL,
  project_id UUID REFERENCES projects(id) ON DELETE CASCADE NOT NULL,
  percentage NUMERIC(5,2) NOT NULL CHECK (percentage > 0 AND percentage <= 100),
  amount NUMERIC(12,2) NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE expense_allocations ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Company members can view expense allocations"
  ON expense_allocations FOR SELECT
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM expenses e
      JOIN users u ON u.company_id = e.company_id
      WHERE e.id = expense_allocations.expense_id
        AND u.id = auth.uid()
    )
  );

CREATE POLICY "Company members can insert expense allocations"
  ON expense_allocations FOR INSERT
  TO authenticated
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM expenses e
      JOIN users u ON u.company_id = e.company_id
      WHERE e.id = expense_allocations.expense_id
        AND u.id = auth.uid()
    )
  );

CREATE POLICY "Company members can update expense allocations"
  ON expense_allocations FOR UPDATE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM expenses e
      JOIN users u ON u.company_id = e.company_id
      WHERE e.id = expense_allocations.expense_id
        AND u.id = auth.uid()
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM expenses e
      JOIN users u ON u.company_id = e.company_id
      WHERE e.id = expense_allocations.expense_id
        AND u.id = auth.uid()
    )
  );

CREATE POLICY "Company members can delete expense allocations"
  ON expense_allocations FOR DELETE
  TO authenticated
  USING (
    EXISTS (
      SELECT 1 FROM expenses e
      JOIN users u ON u.company_id = e.company_id
      WHERE e.id = expense_allocations.expense_id
        AND u.id = auth.uid()
    )
  );

CREATE INDEX IF NOT EXISTS idx_expense_allocations_expense_id ON expense_allocations(expense_id);
CREATE INDEX IF NOT EXISTS idx_expense_allocations_project_id ON expense_allocations(project_id);
