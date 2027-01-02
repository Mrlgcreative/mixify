import type { AuthUser } from '../types/auth';
import { request } from './musicApi';

/** Client des routes `/api/developer/*` et de l'accord OAuth. */

export interface DeveloperApp {
  id: string;
  user_id: string;
  name: string;
  description: string | null;
  client_id: string;
  redirect_uri: string | null;
  status: 'active' | 'suspended' | 'revoked';
  created_at: string | null;
}

export interface AppInput {
  name: string;
  description: string;
  redirect_uri: string;
}

export interface DayCount {
  date: string;
  count: number;
}

export interface DeveloperStats {
  apps: { total: number; active: number };
  connections: number;
  people: number;
  days: DayCount[];
  byApp: Record<string, { connections: number; last_at: string | null }>;
  /** Null si les compteurs ne sont pas lisibles pour le moment. */
  previews: {
    total: number;
    days: DayCount[];
    byApp: Record<string, { previews: number; requests: number }>;
  } | null;
}

export interface DeveloperLog {
  id: string;
  timestamp: string;
  action: string;
  name: string | null;
  status: string | null;
}

export interface ServiceStatus {
  id: 'database' | 'backup' | 'storage' | 'email';
  state: 'up' | 'down' | 'off';
  ms: number | null;
}

/** Demande d'accord d'une application, lue dans l'adresse du site. */
export interface ConsentRequest {
  client_id: string;
  redirect_uri: string;
  state?: string;
}

const json = (method: string, body: unknown): RequestInit => ({ method, body: JSON.stringify(body) });

export const developerApi = {
  requestAccess: async (project: { app_name: string; purpose: string }) =>
    (await request<{ user: AuthUser }>('/api/developer/access', json('POST', project))).user,

  apps: async () => (await request<{ apps: DeveloperApp[] }>('/api/developer/apps')).apps,

  createApp: (input: AppInput) =>
    request<{ app: DeveloperApp; client_secret: string }>('/api/developer/apps', json('POST', input)),

  updateApp: async (id: string, input: AppInput) =>
    (await request<{ app: DeveloperApp }>(`/api/developer/apps/${encodeURIComponent(id)}`, json('PATCH', input))).app,

  deleteApp: (id: string) =>
    request(`/api/developer/apps?id=${encodeURIComponent(id)}`, { method: 'DELETE' }),

  regenerate: async (id: string) =>
    (
      await request<{ client_secret: string }>(
        `/api/developer/apps/${encodeURIComponent(id)}/regenerate`,
        { method: 'POST' },
      )
    ).client_secret,

  stats: async () => (await request<{ stats: DeveloperStats }>('/api/developer/stats')).stats,

  logs: async (page: number) => {
    const { logs, pagination } = await request<{
      logs: DeveloperLog[];
      pagination: { total: number; page: number; limit: number; hasMore: boolean };
    }>(`/api/developer/logs?page=${page}&limit=30`);
    return { items: logs, ...pagination };
  },

  status: () =>
    request<{ services: ServiceStatus[]; checked_at: string }>('/api/developer/status'),

  consentApp: async ({ client_id, redirect_uri }: ConsentRequest) =>
    (
      await request<{ app: { name: string; description: string | null; host: string } }>(
        `/api/oauth/application?${new URLSearchParams({ client_id, redirect_uri })}`,
      )
    ).app,

  answerConsent: async (consent: ConsentRequest, approve: boolean) =>
    (await request<{ redirect: string }>('/api/oauth/authorize', json('POST', { ...consent, approve }))).redirect,
};
