/** Langue des paroles et de l'appareil, pour proposer la traduction au bon moment. */

/** Petits mots très courants : ils trahissent la langue d'une chanson. */
const COMMON_WORDS: Record<string, Set<string>> = {
  fr: new Set(
    'je tu il elle on nous vous ils elles le la les un une des du de et est suis es sont ai as a ont dans pour pas que qui quoi sur avec mon ma mes ton ta tes son sa ses ce cette ça c j l d t m s n qu y en au aux mais ou où si tout tous plus moi toi lui me te se ne comme quand fait faut sans jamais rien'.split(' '),
  ),
  en: new Set(
    'i you he she it we they the a an and is are am was were be been in on to of for not that this what who with my your his her our me him them so but if all no do don t s m re ll ve can just like when got get know up down out at from have has had will never cause gonna wanna now'.split(' '),
  ),
  es: new Set(
    'yo tú tu él ella nosotros el la los las un una unos de del y es soy eres son en para por no que quien con mi mis su sus me te se lo le si como cuando más pero todo toda nada ya está estoy muy al sin porque'.split(' '),
  ),
  pt: new Set(
    'eu você tu ele ela nós o a os as um uma de do da dos das e é sou são em no na para pra por não que quem com meu minha seu sua me te se lhe como quando mais mas tudo nada já está estou muito ao sem porque'.split(' '),
  ),
};

/** Au-delà, la chanson est surtout dans cette langue ; un mélange reste en dessous. */
const MAIN_LANGUAGE_SHARE = 0.34;

/** Langue d'une étiquette système (« en_GB », « fr-FR ») ; les vieux codes d'Android sont corrigés. */
export function shortLanguage(locale: string | null | undefined): string {
  const code = locale?.trim().toLowerCase().split(/[-_]/)[0] ?? '';
  const renamed: Record<string, string> = { iw: 'he', in: 'id', ji: 'yi' };
  return /^[a-z]{2,3}$/.test(code) ? (renamed[code] ?? code) : 'fr';
}

/** Vrai si les paroles sont déjà surtout dans cette langue. Dans le doute, faux : on propose de traduire. */
export function isMostlyIn(text: string, language: string): boolean {
  const words = text.toLowerCase().match(/\p{L}+/gu) ?? [];
  const share = (code: string) =>
    words.length === 0 ? 0 : words.filter((word) => COMMON_WORDS[code]?.has(word)).length / words.length;
  const own = share(language);
  return own >= MAIN_LANGUAGE_SHARE && Object.keys(COMMON_WORDS).every((code) => share(code) <= own);
}

/** Les espaces peuvent différer entre le serveur et l'écran. */
export function lineKey(line: string): string {
  return line.replace(/\s+/g, ' ').trim();
}
