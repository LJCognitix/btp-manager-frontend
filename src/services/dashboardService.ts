import { api } from './api';
import type { DashboardStats } from '../types';

export const dashboardService = {
  getStats(): Promise<DashboardStats> {
    return api.get<DashboardStats>('/dashboard');
  },
};
