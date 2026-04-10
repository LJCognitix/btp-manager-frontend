import { api } from './api';
import type { Client, CreateClientPayload } from '../types';

export const clientsService = {
  getAll(): Promise<Client[]> {
    return api.get<Client[]>('/clients');
  },

  getById(id: string): Promise<Client> {
    return api.get<Client>(`/clients/${id}`);
  },

  create(payload: CreateClientPayload): Promise<Client> {
    return api.post<Client>('/clients', payload);
  },

  update(id: string, payload: Partial<CreateClientPayload>): Promise<Client> {
    return api.put<Client>(`/clients/${id}`, payload);
  },

  delete(id: string): Promise<void> {
    return api.delete<void>(`/clients/${id}`);
  },
};
