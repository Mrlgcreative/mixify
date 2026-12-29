import { LOGO, MARK } from './shapes';

/** Le « m » à trois jambes, seul, à la couleur du texte courant. */
export function LogoMark({ className = '' }: { className?: string }) {
  return (
    <svg
      viewBox={`${MARK.x} ${MARK.y} ${MARK.width} ${MARK.height}`}
      role="img"
      aria-label="Mixify"
      fill="currentColor"
      className={className}
    >
      <path d={MARK.path} />
    </svg>
  );
}

/**
 * Logo Mixify. Sur fond sombre, le « x » et son point prennent l'accent ; sur
 * fond clair, tout le logo est à l'encre (variable `--logo-dancer`).
 */
export function Logo({ height = 40, className = '' }: { height?: number; className?: string }) {
  return (
    <svg
      height={height}
      width={(height * LOGO.width) / LOGO.height}
      viewBox={`${LOGO.x} ${LOGO.y} ${LOGO.width} ${LOGO.height}`}
      role="img"
      aria-label="Mixify"
      className={`block shrink-0 select-none text-text ${className}`}
    >
      <path d={LOGO.letters} fill="currentColor" />
      <g fill="rgb(var(--logo-dancer))">
        <path d={LOGO.dancer} />
        <circle {...LOGO.dot} />
      </g>
    </svg>
  );
}
