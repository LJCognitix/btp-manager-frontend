import { api } from './api';
import type { Chantier, ChantierStats, CreateChantierPayload } from '../types';

export const chantiersService = {
  getAll(): Promise<Chantier[]> {
    return api.get<Chantier[]>('/chantiers');
  },

  getById(id: string): Promise<Chantier> {
    return api.get<Chantier>(`/chantiers/${id}`);
  },

  getStats(id: string): Promise<ChantierStats> {
    return api.get<ChantierStats>(`/chantiers/${id}/stats`);
  },

  create(payload: CreateChantierPayload): Promise<Chantier> {
    return api.post<Chantier>('/chantiers', payload);
  },

  update(id: string, payload: Partial<CreateChantierPayload>): Promise<Chantier> {
    return api.put<Chantier>(`/chantiers/${id}`, payload);
  },

  delete(id: string): Promise<void> {
    return api.delete<void>(`/chantiers/${id}`);
  },
};
