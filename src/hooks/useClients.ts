import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Client } from '../types/database.types';

// TODO: Replace supabase calls with clientsService from ../services/clientsService
// import { clientsService } from '../services/clientsService';

interface UseClientsReturn {
  clients: Client[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useClients(): UseClientsReturn {
  const { profile } = useAuth();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('clients')
        .select('*')
        .eq('company_id', profile.company_id)
        .order('name', { ascending: true });
      if (error) throw error;
      setClients(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des clients');
    } finally {
      setLoading(false);
    }
  }, [profile?.company_id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { clients, loading, error, refetch: fetch };
}
