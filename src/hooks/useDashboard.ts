import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

// TODO: Replace supabase calls with dashboardService from ../services/dashboardService
// import { dashboardService } from '../services/dashboardService';

export interface DashboardData {
  totalClients: number;
  chantiersActifs: number;
  totalFacture: number;
  totalEncaisse: number;
  totalDepenses: number;
  devisBrouillon: number;
}

interface UseDashboardReturn {
  data: DashboardData | null;
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useDashboard(): UseDashboardReturn {
  const { profile } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    setError(null);
    try {
      const companyId = profile.company_id;
      const [clients, projects, invoices, expenses, quotes] = await Promise.all([
        supabase.from('clients').select('id', { count: 'exact', head: true }).eq('company_id', companyId),
        supabase.from('projects').select('id, status', { count: 'exact' }).eq('company_id', companyId).in('status', ['in_progress', 'signed']),
        supabase.from('invoices').select('total, amount_paid').eq('company_id', companyId),
        supabase.from('expenses').select('amount').eq('company_id', companyId),
        supabase.from('quotes').select('id', { count: 'exact', head: true }).eq('company_id', companyId).eq('status', 'draft'),
      ]);

      const totalFacture = invoices.data?.reduce((s, i) => s + i.total, 0) ?? 0;
      const totalEncaisse = invoices.data?.reduce((s, i) => s + i.amount_paid, 0) ?? 0;
      const totalDepenses = expenses.data?.reduce((s, e) => s + e.amount, 0) ?? 0;

      setData({
        totalClients: clients.count ?? 0,
        chantiersActifs: projects.count ?? 0,
        totalFacture,
        totalEncaisse,
        totalDepenses,
        devisBrouillon: quotes.count ?? 0,
      });
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement du dashboard');
    } finally {
      setLoading(false);
    }
  }, [profile?.company_id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { data, loading, error, refetch: fetch };
}
