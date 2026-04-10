import { useState, useEffect, useCallback } from 'react';
import { supabase } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';
import type { Project } from '../types/database.types';

// TODO: Replace supabase calls with chantiersService from ../services/chantiersService
// import { chantiersService } from '../services/chantiersService';

interface UseChangitiersReturn {
  chantiers: Project[];
  loading: boolean;
  error: string | null;
  refetch: () => void;
}

export function useChantiers(): UseChangitiersReturn {
  const { profile } = useAuth();
  const [chantiers, setChantiers] = useState<Project[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const fetch = useCallback(async () => {
    if (!profile?.company_id) return;
    setLoading(true);
    setError(null);
    try {
      const { data, error } = await supabase
        .from('projects')
        .select('*, clients(name, type)')
        .eq('company_id', profile.company_id)
        .order('created_at', { ascending: false });
      if (error) throw error;
      setChantiers(data || []);
    } catch (err: any) {
      setError(err.message || 'Erreur lors du chargement des chantiers');
    } finally {
      setLoading(false);
    }
  }, [profile?.company_id]);

  useEffect(() => { fetch(); }, [fetch]);

  return { chantiers, loading, error, refetch: fetch };
}
