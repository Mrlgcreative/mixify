/** Mise en page texte de la carte de partage, sans canvas (testable en Node). */

/** Coupe un texte à la largeur donnée en terminant par « … ». */
export function ellipsizeText(
  measure: (text: string) => number,
  text: string,
  maxWidth: number,
): string {
  if (measure(text) <= maxWidth) return text;
  let trimmed = text;
  while (trimmed.length > 0 && measure(`${trimmed}…`) > maxWidth) {
    trimmed = trimmed.slice(0, -1);
  }
  return `${trimmed}…`;
}

/** Découpe un texte en lignes de mots entiers tenant dans maxWidth. */
export function wrapTextLines(
  measure: (text: string) => number,
  text: string,
  maxWidth: number,
): string[] {
  const words = text.split(/\s+/).filter(Boolean);
  const lines: string[] = [];
  let line = '';
  for (const word of words) {
    const candidate = line ? `${line} ${word}` : word;
    if (!line || measure(candidate) <= maxWidth) {
      line = candidate;
    } else {
      lines.push(line);
      line = word;
    }
  }
  if (line) lines.push(line);
  return lines;
}
