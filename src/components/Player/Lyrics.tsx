import { Languages } from "lucide-react";
import { useEffect, useRef, useState } from "react";

import {
  useCurrentLine,
  useLyrics,
  useTranslation,
  type Translation,
} from "../../hooks/useLyrics";
import { languageLabel, t } from "../../i18n";
import { isGuest, useGuest } from "../../store/guestStore";
import { usePlayer } from "../../store/playerStore";
import type { Track } from "../../types/music";
import { lineKey } from "../../utils/lyricsLanguage";
import { Skeleton } from "../common/Skeleton";
import { Button } from "../ui/ui";

/** Aperçu des paroles : quatre lignes autour de celle qui est chantée. */
export function LyricsCard({
  track,
  onOpen,
}: {
  track: Track;
  onOpen: () => void;
}) {
  const { lines, plain, loading } = useLyrics(track);
  const current = useCurrentLine(lines);
  const seek = usePlayer((s) => s.seek);

  if (loading)
    return <Skeleton className="mt-[18px] h-[180px] !rounded-panel" />;
  if (lines.length === 0 && !plain) return null;

  const from = Math.max(0, Math.min(current - 1, lines.length - 4));
  const shown = lines.length
    ? lines
        .slice(from, from + 4)
        .map((line, index) => ({ ...line, index: from + index }))
    : [];

  return (
    <section
      className="mt-[18px] rounded-panel p-4 text-[#0a0a0b]"
      style={{ background: "var(--tint-light)" }}
    >
      <button
        type="button"
        onClick={onOpen}
        className="mb-1.5 block text-[13px] font-bold"
      >
        {t("Paroles")}
      </button>
      {shown.length > 0 ? (
        shown.map((line) => (
          <button
            key={line.index}
            type="button"
            onClick={() => seek(line.at)}
            className={`block w-full break-words py-0.5 text-left text-[21px] font-black leading-[1.28] transition-opacity ${
              line.index === current ? "" : "opacity-50"
            }`}
          >
            {line.text || "♪"}
          </button>
        ))
      ) : (
        <button
          type="button"
          onClick={onOpen}
          className="line-clamp-4 whitespace-pre-line text-left text-[19px] font-black leading-[1.35]"
        >
          {plain}
        </button>
      )}
    </section>
  );
}

/** Paroles entières ; la ligne chantée reste au tiers haut de la zone. */
export function LyricsView({
  track,
  className = "",
}: {
  track: Track;
  className?: string;
}) {
  const lyrics = useLyrics(track);
  const { lines, plain, loading, failed, retry } = lyrics;
  // Le choix vaut pour la chanson en cours : la suivante repart sans traduction.
  const [translated, setTranslated] = useState<string | null>(null);
  const translating = translated === track.id;
  const translation = useTranslation(track, lyrics, translating);
  const current = useCurrentLine(lines);
  const seek = usePlayer((s) => s.seek);
  const box = useRef<HTMLDivElement>(null);
  // Un défilement à la main suspend le suivi pendant quelques secondes.
  const touchedAt = useRef(0);

  useEffect(() => {
    const line = box.current?.querySelector<HTMLElement>(
      `[data-line="${current}"]`
    );
    if (!box.current || !line || Date.now() - touchedAt.current < 4000) return;
    box.current.scrollTo({
      top: line.offsetTop - box.current.clientHeight * 0.3,
      behavior: "smooth",
    });
  }, [current]);

  const touched = () => {
    touchedAt.current = Date.now();
  };

  if (loading) {
    return (
      <div
        className={`space-y-5 ${className}`}
        aria-label={t("Chargement des paroles...")}
      >
        {[80, 62, 74, 55, 68].map((width) => (
          <div
            key={width}
            className="h-9 animate-pulse rounded-lg bg-white/10"
            style={{ width: `${width}%` }}
          />
        ))}
      </div>
    );
  }
  if (failed) {
    return (
      <div
        className={`flex flex-col items-start justify-center gap-5 ${className}`}
      >
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t("Les paroles sont momentanément indisponibles.")}
        </p>
        <Button kind="light" onClick={retry}>
          {t("Réessayer")}
        </Button>
      </div>
    );
  }
  if (lines.length === 0 && !plain && isGuest()) {
    return (
      <div
        className={`flex flex-col items-start justify-center gap-5 ${className}`}
      >
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t("Les paroles s’affichent avec un compte gratuit.")}
        </p>
        <Button
          kind="light"
          onClick={() => useGuest.getState().openAuth("register")}
        >
          {t("Créer un compte")}
        </Button>
      </div>
    );
  }
  if (lines.length === 0 && !plain) {
    return (
      <div className={`flex items-center ${className}`}>
        <p className="max-w-sm text-3xl font-black leading-tight text-white/45">
          {t("Pas encore de paroles pour cette chanson.")}
        </p>
      </div>
    );
  }
  const size = "text-[27px] leading-[1.36] lg:text-[34px] xl:text-[42px]";
  return (
    <div className={`flex flex-col ${className}`}>
      <div
        ref={box}
        onWheel={touched}
        onTouchMove={touched}
        className="no-scrollbar relative min-h-0 flex-1 overflow-y-auto [mask-image:linear-gradient(transparent,#000_7%,#000_86%,transparent)]"
      >
        <div className="py-8">
          {lines.length > 0 ? (
            lines.map((line, index) => (
              <button
                key={`${line.at}-${index}`}
                type="button"
                data-line={index}
                onClick={() => {
                  touchedAt.current = 0;
                  seek(line.at);
                }}
                className={`block w-full text-left font-black transition-colors duration-300 hover:text-white/80 ${size} ${
                  index === current ? "text-[#f5f1e8]" : "text-white/35"
                }`}
              >
                {line.text || "♪"}
                <TranslatedLine
                  text={translation.lines?.get(lineKey(line.text))}
                />
              </button>
            ))
          ) : (
            <div className="text-[24px] font-black leading-[1.5] text-[#f5f1e8]/90 xl:text-[30px]">
              {plain.split("\n").map((line, index) => (
                <p key={index} className="min-h-[1.5em]">
                  {line}
                  <TranslatedLine
                    text={translation.lines?.get(lineKey(line))}
                  />
                </p>
              ))}
            </div>
          )}
        </div>
      </div>
      {translation.offered && (
        <TranslateButton
          translation={translation}
          on={translating}
          onToggle={() => setTranslated(translating ? null : track.id)}
        />
      )}
    </div>
  );
}

/** Traduction posée sous la phrase chantée. */
function TranslatedLine({ text }: { text: string | undefined }) {
  if (!text) return null;
  return (
    <span className="mb-2 mt-0.5 block text-[17px] font-medium leading-[1.35] lg:text-[20px]">
      {text}
    </span>
  );
}

/** Traduit dans la langue de l'appareil ; absent si la chanson est déjà dans cette langue. */
function TranslateButton({
  translation: { language, lines, loading, error, retry },
  on,
  onToggle,
}: {
  translation: Translation;
  on: boolean;
  onToggle: () => void;
}) {
  const name = languageLabel(language);
  const shown = on && !error;
  const label = error
    ? t("Réessayer la traduction")
    : loading
    ? t("Traduction en cours…")
    : on
    ? t("Traduction · {language}", {
        language: name[0].toUpperCase() + name.slice(1),
      })
    : t("Traduire en {language}", { language: name });
  const note = error
    ? t(error)
    : lines
    ? t(
        lines.size > 0
          ? "Traduction automatique"
          : "Ces paroles sont déjà dans ta langue."
      )
    : null;
  return (
    <div className="flex shrink-0 flex-wrap items-center gap-x-4 gap-y-1.5 pt-3">
      <button
        type="button"
        aria-pressed={shown}
        aria-busy={loading}
        onClick={error ? retry : onToggle}
        className={`flex h-11 items-center gap-2 rounded-full border px-[18px] text-[14px] font-bold transition-colors ${
          shown
            ? "border-[#f5f1e8] bg-[#f5f1e8] text-[#0a0a0b]"
            : "border-white/35 text-[#f5f1e8] hover:border-white/70"
        }`}
      >
        <Languages
          size={18}
          aria-hidden
          className={loading ? "animate-pulse" : ""}
        />
        {label}
      </button>
      <p role="status" className="text-[13px] text-white/60">
        {note}
      </p>
    </div>
  );
}
