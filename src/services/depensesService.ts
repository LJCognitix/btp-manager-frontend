import { api } from './api';
import type { Depense, CreateDepensePayload } from '../types';

export const depensesService = {
  getAll(): Promise<Depense[]> {
    return api.get<Depense[]>('/depenses');
  },

  getById(id: string): Promise<Depense> {
    return api.get<Depense>(`/depenses/${id}`);
  },

  create(payload: CreateDepensePayload, file?: File): Promise<Depense> {
    if (file) {
      const form = new FormData();
      form.append('pdf', file);
      form.append('description', payload.description);
      form.append('montant', String(payload.montant));
      form.append('dateDepense', payload.dateDepense);
      form.append('categorie', payload.categorie);
      if (payload.fournisseur) form.append('fournisseur', payload.fournisseur);
      if (payload.notes) form.append('notes', payload.notes);
      if (payload.allocations) form.append('allocations', JSON.stringify(payload.allocations));
      return api.postForm<Depense>('/depenses', form);
    }
    return api.post<Depense>('/depenses', payload);
  },

  valider(id: string): Promise<Depense> {
    return api.patch<Depense>(`/depenses/${id}/valider`);
  },

  delete(id: string): Promise<void> {
    return api.delete<void>(`/depenses/${id}`);
  },
};
