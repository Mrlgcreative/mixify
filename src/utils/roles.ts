import type { AuthUser } from '../types/auth';

/** Comptes qui ont un espace artiste. */
export const canPublish = (user: AuthUser | null): boolean =>
  user?.role === 'artiste' || user?.role === 'developper' || user?.role === 'admin';

/** Comptes qui ouvrent l'espace développeur : le rôle est donné par un admin. */
export const isDeveloper = (user: AuthUser | null): boolean =>
  user?.role === 'developper' || user?.role === 'admin';

export const isAdmin = (user: AuthUser | null): boolean => user?.role === 'admin';
