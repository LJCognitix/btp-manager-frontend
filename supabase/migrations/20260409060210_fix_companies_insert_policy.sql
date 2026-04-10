/*
  # Fix companies INSERT policy and registration flow

  1. Changes
    - Add INSERT policy for companies table so new users can create a company during registration
    - The policy allows any authenticated user to insert a company
    - This is needed because during signup, user inserts company before their user profile exists
*/

CREATE POLICY "Authenticated users can create company"
  ON companies FOR INSERT
  TO authenticated
  WITH CHECK (true);
