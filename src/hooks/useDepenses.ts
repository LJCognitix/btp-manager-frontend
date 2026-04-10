import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Expense } from '../types/database.types';

// TODO: Replace supabase calls with depensesService from ../services/depensesService
// import { depensesService } from '../services/depensesService';

type ExpenseWithAllocations = Expense & {
  projects?: { name: string } | null;
  expense_allocations?: Array<{ id: string; project_id: string; percentage: number; amount: number; projects?: { name: string } | null }>;
};

interface UseDepensesReturn {
  depenses: ExpenseWithAllocations[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useDepenses(): UseDepensesReturn {
  const { profile } = useAuth();
  const [depenses, setDepenses] = useState<ExpenseWithAllocations[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('expenses')
        .select('*, projects(name), expense_allocations(*, projects(name))')
        .eq('company_id', profile.company_id)
        .order('expense_date', { ascending: false });
      if (error) throw error;
      setDepenses(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des dépenses');
    } finally {
      setLoading(false);
    }
  }, [profile?.company_id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { depenses, loading, error, refetch: fetch };
}
