import { api } from './api';
import type { Devis, CreateDevisPayload } from '../types';

export const devisService = {
  getAll(): Promise<Devis[]> {
    return api.get<Devis[]>('/devis');
  },

  getById(id: string): Promise<Devis> {
    return api.get<Devis>(`/devis/${id}`);
  },

  create(payload: CreateDevisPayload): Promise<Devis> {
    return api.post<Devis>('/devis', payload);
  },

  update(id: string, payload: Partial<CreateDevisPayload>): Promise<Devis> {
    return api.put<Devis>(`/devis/${id}`, payload);
  },

  updateStatut(id: string, statut: Devis['statut']): Promise<Devis> {
    return api.patch<Devis>(`/devis/${id}/statut`, { statut });
  },

  delete(id: string): Promise<void> {
    return api.delete<void>(`/devis/${id}`);
  },
};
