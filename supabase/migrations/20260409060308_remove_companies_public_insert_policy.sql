/*
  # Remove overly permissive companies INSERT policy

  The Edge Function uses SUPABASE_SERVICE_ROLE_KEY to create companies,
  so authenticated users no longer need direct INSERT access.
*/

DROP POLICY IF EXISTS "Authenticated users can create company" ON companies;
