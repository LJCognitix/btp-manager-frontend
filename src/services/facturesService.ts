import { api } from './api';
import type { Facture, CreateFacturePayload, PaiementPayload } from '../types';

export const facturesService = {
  getAll(): Promise<Facture[]> {
    return api.get<Facture[]>('/factures');
  },

  getById(id: string): Promise<Facture> {
    return api.get<Facture>(`/factures/${id}`);
  },

  create(payload: CreateFacturePayload): Promise<Facture> {
    return api.post<Facture>('/factures', payload);
  },

  update(id: string, payload: Partial<CreateFacturePayload>): Promise<Facture> {
    return api.put<Facture>(`/factures/${id}`, payload);
  },

  enregistrerPaiement(id: string, payload: PaiementPayload): Promise<Facture> {
    return api.patch<Facture>(`/factures/${id}/paiement`, payload);
  },

  delete(id: string): Promise<void> {
    return api.delete<void>(`/factures/${id}`);
  },
};
