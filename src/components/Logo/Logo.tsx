import { theme } from '../../theme/theme';

interface LogoProps {
  size?: number;
  /** Affiche le nom de la marque à côté du symbole. */
  withWordmark?: boolean;
  /** Texte personnalisé (par défaut : celui du thème). */
  wordmark?: string;
}

/**
 * Symbole Mixify : trois barres d'égaliseur centrées sur un même axe.
 * Les barres suivent `--primary` : changer la couleur d'accent re-teinte
 * la marque, sans rebuild. Même géométrie que l'icône et le mobile.
 */
export function Logo({ size = 30, withWordmark = true, wordmark }: LogoProps) {
  return (
    <div className="flex items-center gap-2.5 select-none">
      <svg
        width={size}
        height={size}
        viewBox="0 0 256 256"
        role="img"
        aria-label="Mixify"
        className="shrink-0"
      >
        <g fill="rgb(var(--primary))">
          <rect x="24" y="72" width="48" height="112" rx="24" />
          <rect x="104" y="40" width="48" height="176" rx="24" />
          <rect x="184" y="60" width="48" height="136" rx="24" />
        </g>
      </svg>
      {withWordmark && (
        <span className="text-lg font-bold tracking-tight text-white">{wordmark ?? theme.logo.wordmark}</span>
      )}
    </div>
  );
}
