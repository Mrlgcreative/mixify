import type { AuthUser } from '../types/auth';

export interface DeveloperAccess {
  status: 'pending' | 'approved' | 'rejected';
  app_name: string;
  requested_at: string | null;
}

/** Demande d'accès gardée sur le compte (texte JSON écrit par le serveur). */
export function developerAccess(user: AuthUser): DeveloperAccess | null {
  if (!user.developer_access) return null;
  try {
    return JSON.parse(user.developer_access) as DeveloperAccess | null;
  } catch {
    return null;
  }
}

/** Comptes qui ouvrent l'espace développeur ; le serveur le vérifie aussi. */
export const isDeveloper = (user: AuthUser): boolean =>
  user.role === 'developper' || user.role === 'admin' || developerAccess(user)?.status === 'approved';
