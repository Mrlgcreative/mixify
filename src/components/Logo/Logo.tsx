import { theme } from '../../theme/theme';

interface LogoProps {
  size?: number;
  /** Affiche le nom de la marque à côté du symbole. */
  withWordmark?: boolean;
  /** Texte personnalisé (par défaut : celui du thème). */
  wordmark?: string;
}

/** Symbole « La Mesure » : trois capsules sur une grille de 100. */
const CAPSULES = [
  { x: 0, y: 20, height: 60 },
  { x: 40, y: 0, height: 100 },
  { x: 80, y: 10, height: 80 },
] as const;

/** Symbole seul, à la couleur du texte courant. */
export function LogoMark({ size, className = '' }: { size?: number; className?: string }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 100 100"
      role="img"
      aria-label="Mixify"
      fill="currentColor"
      className={className}
    >
      {CAPSULES.map((capsule) => (
        <rect
          key={capsule.x}
          x={capsule.x}
          y={capsule.y}
          width="20"
          height={capsule.height}
          rx="10"
        />
      ))}
    </svg>
  );
}

/** Mot-symbole : le « x » est le seul or de la marque. */
function Wordmark({ text }: { text: string }) {
  const index = text.indexOf('x');
  if (index < 0) return <>{text}</>;
  return (
    <>
      {text.slice(0, index)}
      <span className="text-primary">{text[index]}</span>
      {text.slice(index + 1)}
    </>
  );
}

/**
 * Logo Mixify : la marque suit la couleur du texte (jamais l'accent), le
 * mot-symbole reste en minuscules avec son « x » en or.
 */
export function Logo({ size = 30, withWordmark = true, wordmark }: LogoProps) {
  return (
    <div className="flex select-none items-center" style={{ gap: size * 0.25 }}>
      <LogoMark size={size} className="shrink-0 text-text" />
      {withWordmark && (
        <span
          className="font-bold text-text"
          style={{
            fontSize: size,
            letterSpacing: '-0.045em',
            lineHeight: 0.9,
            whiteSpace: 'nowrap',
          }}
        >
          <Wordmark text={wordmark ?? theme.logo.wordmark} />
        </span>
      )}
    </div>
  );
}
