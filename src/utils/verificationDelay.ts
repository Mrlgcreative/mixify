/** Le lien de l'e-mail vit 30 minutes : on surveille de près au début, puis on espace. */
export function verificationDelay(elapsedMs: number): number {
  return elapsedMs < 10 * 60_000 ? 3_000 : 15_000;
}
