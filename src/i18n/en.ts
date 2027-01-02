import { authEn } from './en/auth';
import { chromeEn } from './en/chrome';
import { developerEn } from './en/developer';
import { homeEn } from './en/home';
import { profileEn } from './en/profile';
import { storiesEn } from './en/stories';
import { studioEn } from './en/studio';

/**
 * Catalogue anglais, clé = chaîne française d'origine.
 * Une entrée absente n'est pas une erreur : l'UI retombe sur le français.
 */
export const en: Record<string, string> = {
  ...chromeEn,
  ...developerEn,
  ...homeEn,
  ...authEn,
  ...profileEn,
  ...studioEn,
  ...storiesEn,
};
