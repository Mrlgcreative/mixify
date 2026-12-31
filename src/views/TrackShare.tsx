import { useEffect, useRef, useState } from 'react';
import { Loader2, Share2 } from 'lucide-react';

import { request } from '../api/musicApi';
import { Logo } from '../components/Logo/Logo';
import { Cover } from '../components/common/Cover';
import { Button, PlayButton } from '../components/ui/ui';
import { tintStyle, useCoverPalette } from '../hooks/useCoverPalette';
import { t } from '../i18n';
import { formatTime } from '../utils/format';
import { copyText } from '../utils/share';

/** Données publiques renvoyées par `GET /api/tracks/:id`. */
interface ShareTrack {
  title: string;
  artiste: string | null;
  album: string | null;
  cover_url: string | null;
  /** Extrait de 30 secondes : la chanson entière demande un compte. */
  preview_url?: string | null;
}

const PREVIEW_SECONDS = 30;

const LIGHT = '!bg-[#f5f1e8] !text-[#0a0a0b]';

function Listen({ src }: { src: string }) {
  const audio = useRef<HTMLAudioElement>(null);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const ratio = duration > 0 ? (time / duration) * 100 : 0;
  return (
    <div className="flex w-full items-center gap-5">
      <PlayButton
        size={76}
        playing={playing}
        onClick={() => {
          if (playing) audio.current?.pause();
          else void audio.current?.play().catch(() => setPlaying(false));
        }}
      />
      <span className="text-sm font-bold tabular-nums">{formatTime(time)}</span>
      <div className="relative h-5 min-w-0 flex-1 rounded-full focus-within:ring-2 focus-within:ring-[#f5f1e8]">
        <span className="absolute inset-x-0 top-1/2 h-[5px] -translate-y-1/2 overflow-hidden rounded-full bg-white/25">
          <span className="block h-full rounded-full bg-[#f5f1e8]" style={{ width: `${ratio}%` }} />
        </span>
        <input
          type="range"
          min={0}
          max={duration || 1}
          step="any"
          value={time}
          aria-label={t('Position dans le morceau')}
          aria-valuetext={formatTime(time)}
          onChange={(event) => {
            if (audio.current) audio.current.currentTime = Number(event.target.value);
          }}
          className="absolute inset-0 w-full cursor-pointer opacity-0"
        />
      </div>
      <span className="text-sm font-bold tabular-nums">{duration > 0 ? formatTime(duration) : '–:––'}</span>
      <audio
        ref={audio}
        src={src}
        preload="metadata"
        onPlay={() => setPlaying(true)}
        onPause={() => setPlaying(false)}
        onEnded={() => setPlaying(false)}
        onError={() => setPlaying(false)}
        onTimeUpdate={(event) => setTime(Math.min(event.currentTarget.currentTime, PREVIEW_SECONDS))}
        onLoadedMetadata={(event) => {
          const { duration: length } = event.currentTarget;
          // L'en-tête du fichier peut annoncer la chanson entière.
          setDuration(Number.isFinite(length) ? Math.min(length, PREVIEW_SECONDS) : PREVIEW_SECONDS);
        }}
      />
    </div>
  );
}

/** Page publique d'un morceau partagé (`/track/:id`), lisible sans compte. */
export function TrackShareView({ id }: { id: string }) {
  const [track, setTrack] = useState<ShareTrack | null>(null);
  const [missing, setMissing] = useState(false);
  const [copied, setCopied] = useState(false);
  const palette = useCoverPalette(track?.cover_url ?? undefined);

  useEffect(() => {
    let alive = true;
    request<{ track: ShareTrack }>(`/api/tracks/${encodeURIComponent(id)}`)
      .then((res) => alive && setTrack(res.track))
      .catch(() => alive && setMissing(true));
    return () => {
      alive = false;
    };
  }, [id]);

  const share = async () => {
    const url = window.location.href;
    if (navigator.share) {
      await navigator.share({ title: track?.title, url }).catch(() => undefined);
    } else {
      setCopied(await copyText(url));
    }
  };
  const open = () => window.location.assign('/');
  const listen = () => window.location.assign(`/?ecouter=${encodeURIComponent(id)}`);

  return (
    <main className="tint-stage on-dark flex min-h-dvh flex-col" style={tintStyle(palette)}>
      <header className="flex items-center justify-between px-5 pt-6 md:px-14 md:pt-9">
        <Logo height={42} />
        <Button kind="outline" onClick={open} className="!border-white/40">
          {t('Ouvrir Mixify')}
        </Button>
      </header>
      {!track ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-6 p-6 text-center">
          {missing ? (
            <>
              <h1 className="text-3xl font-black">{t('Ce morceau n’est plus disponible.')}</h1>
              <Button size="lg" onClick={open} className={LIGHT}>
                {t('Ouvrir Mixify')}
              </Button>
            </>
          ) : (
            <Loader2 size={26} className="animate-spin" aria-label={t('Chargement')} />
          )}
        </div>
      ) : (
        <article className="mx-auto flex w-full max-w-[1240px] flex-1 flex-col items-center justify-center gap-8 px-5 py-10 lg:flex-row lg:gap-20 lg:px-8">
          <Cover
            imageUrl={track.cover_url ?? undefined}
            className="aspect-square w-full max-w-[340px] !rounded-[16px] lg:max-w-[min(520px,42vw)]"
          />
          <div className="w-full min-w-0 max-w-[580px]">
            <p className="text-lg font-medium">{t('Une chanson pour toi')}</p>
            <h1 className="mt-2 break-words text-[clamp(40px,6.4vw,92px)] font-black leading-[1]">{track.title}</h1>
            <p className="mt-4 text-[22px] font-medium">{track.artiste ?? t('Artiste Mixify')}</p>
            <div className="mt-8 lg:mt-10">
              {track.preview_url ? (
                <>
                  <Listen src={track.preview_url} />
                  <p className="mt-4 text-sm font-medium opacity-80">
                    {t('Extrait de 30 secondes. La chanson entière s’écoute sur Mixify.')}
                  </p>
                </>
              ) : (
                <p>{t('Aucun fichier audio disponible.')}</p>
              )}
            </div>
            <div className="mt-9 flex flex-wrap gap-3 lg:mt-11">
              <Button size="lg" onClick={listen} className={LIGHT}>
                {t('Écouter sur Mixify')}
              </Button>
              <Button size="lg" kind="outline" icon={Share2} onClick={() => void share()} className="!border-white/40">
                {copied ? t('Lien copié') : t('Partager')}
              </Button>
            </div>
          </div>
        </article>
      )}
    </main>
  );
}
