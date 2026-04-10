import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Invoice } from '../types/database.types';

// TODO: Replace supabase calls with facturesService from ../services/facturesService
// import { facturesService } from '../services/facturesService';

interface UseFacturesReturn {
  factures: Invoice[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useFactures(): UseFacturesReturn {
  const { profile } = useAuth();
  const [factures, setFactures] = useState<Invoice[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('invoices')
        .select('*, projects(name), clients(name)')
        .eq('company_id', profile.company_id)
        .order('issue_date', { ascending: false });
      if (error) throw error;
      setFactures(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des factures');
    } finally {
      setLoading(false);
    }
  }, [profile?.company_id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { factures, loading, error, refetch: fetch };
}
