import { useState } from 'react';
import { Check, Link as LinkIcon, Plus, TrendingDown, TrendingUp } from 'lucide-react';

import { Cover } from '../../components/common/Cover';
import { useToast } from '../../components/common/Toast';
import { Spark, StatTile, TILES } from '../../components/ui/charts';
import { Button, SectionTitle, Select } from '../../components/ui/ui';
import { tintStyle, useCoverPalette } from '../../hooks/useCoverPalette';
import { intlLocale, t } from '../../i18n';
import type { ArtistDashboard, ArtistStats } from '../../types/music';
import { isUpcoming, metricView, PERIOD_DAYS, type Metric, type Period } from '../../utils/artistStudio';
import { formatDate, formatListening, formatNumber } from '../../utils/format';
import { artistShareUrl, copyText } from '../../utils/share';
import { coverOf } from '../../utils/track';
import { trackLabel } from '../../utils/trackLabel';

const METRICS: Array<{ metric: Metric; label: string }> = [
  { metric: 'plays', label: 'Écoutes' },
  { metric: 'listeners', label: 'Auditeurs' },
  { metric: 'listeningMs', label: 'Temps' },
  { metric: 'favorites', label: 'Favoris' },
];

const plural = (n: number) =>
  n > 1 ? t('{n} écoutes', { n: formatNumber(n) }) : t('{n} écoute', { n });

/** Dernière sortie, en grand sur la couleur de sa pochette. */
function LastRelease({
  data,
  stats,
  onPublish,
}: {
  data: ArtistDashboard;
  stats: ArtistStats | null;
  onPublish: () => void;
}) {
  const track = data.tracks.find((item) => !isUpcoming(item.releaseAt)) ?? data.tracks[0];
  const palette = useCoverPalette(coverOf(track));
  const publish = (
    <Button icon={Plus} onClick={onPublish}>
      {t('Publier un titre')}
    </Button>
  );
  if (!track) {
    return (
      <section className="on-dark flex flex-wrap items-center justify-between gap-5 bg-[#7a5a12] px-4 py-8 md:px-7">
        <h1 className="max-w-xl text-[32px] font-black leading-tight c-lg:text-[40px]">
          {t('{name}, ta première chanson t’attend', { name: data.artist.name })}
        </h1>
        {publish}
      </section>
    );
  }
  const upcoming = isUpcoming(track.releaseAt);
  const plays = stats?.tracks.find((item) => item.id === track.id)?.plays ?? track.plays;
  return (
    <section
      style={{ ...tintStyle(palette), background: palette.base }}
      className="on-dark flex flex-wrap items-center gap-x-6 gap-y-5 px-4 py-[26px] md:px-7"
    >
      <Cover imageUrl={coverOf(track)} className="h-[92px] w-[92px] c-lg:h-[126px] c-lg:w-[126px]" />
      <div className="min-w-0 flex-1 basis-[200px]">
        <p className="truncate font-medium opacity-90">
          {upcoming ? t('Prochaine sortie') : t('Dernière sortie')} · {trackLabel(track).title}
        </p>
        <h1
          className="mt-1.5 text-[30px] font-black leading-[1.08] c-lg:text-[42px]"
          style={{ color: palette.light }}
        >
          {upcoming ? (
            t('Sortie le {date}', { date: formatDate(track.releaseAt) })
          ) : (
            <>
              {plays === undefined ? '…' : plural(plays)}
              <br />
              {t('depuis la sortie')}
            </>
          )}
        </h1>
      </div>
      {publish}
    </section>
  );
}

function Invite({ data }: { data: ArtistDashboard }) {
  const toast = useToast();
  const [copied, setCopied] = useState(false);
  const { referral, artist } = data;
  if (!referral?.code) return null;
  const link = artistShareUrl(artist);
  const missing = Math.max(0, referral.required - referral.count);
  return (
    <section className="mt-6 rounded-[14px] bg-elevated p-[18px]">
      <h2 className="text-xl font-black">{t('Ton lien')}</h2>
      <a href={link} target="_blank" rel="noopener noreferrer" className="mt-2 block break-all font-bold text-accent-text hover:underline">
        {link.replace(/^https?:\/\//, '')}
      </a>
      <p className="mt-2 leading-relaxed text-subtle">
        {t('Mets-le dans ta bio TikTok, Facebook et WhatsApp : on t’y écoute sans compte.')}{' '}
        {artist.verified
          ? null
          : missing > 1
            ? t('Encore {n} personnes et ton compte est certifié.', { n: missing })
            : missing === 1
              ? t('Encore une personne et ton compte est certifié.')
              : t('Ta certification arrive.')}
      </p>
      {!artist.verified && (
        <div className="mt-3.5 h-[9px] overflow-hidden rounded-full bg-line">
          <div
            className="h-full rounded-full bg-primary"
            style={{ width: `${Math.min(100, (referral.count / Math.max(1, referral.required)) * 100)}%` }}
          />
        </div>
      )}
      <div className="mt-4 flex flex-wrap items-center gap-3">
        <span className="flex-1 font-bold">
          {!artist.verified && t('{n} sur {total}', { n: referral.count, total: referral.required })}
        </span>
        <Button
          size="sm"
          icon={copied ? Check : LinkIcon}
          onClick={async () => {
            if (await copyText(link)) {
              setCopied(true);
              toast.success(t('Lien copié'));
            } else toast.error(t('Copie impossible dans ce navigateur'));
          }}
        >
          {t('Copier mon lien')}
        </Button>
      </div>
    </section>
  );
}

/** Chiffres de l'artiste, meilleurs titres et invitations. */
export function Overview({
  data,
  stats,
  onPublish,
  onTracks,
}: {
  data: ArtistDashboard;
  stats: ArtistStats | null;
  onPublish: () => void;
  onTracks: () => void;
}) {
  const [period, setPeriod] = useState<Period>('month');
  const plays = stats && metricView(stats, 'plays', period);
  const best = (stats?.tracks ?? []).filter((item) => item.plays > 0).slice(0, 5);
  const dayBefore = (days: number) =>
    new Date(Date.now() - days * 86_400_000).toLocaleDateString(intlLocale(), {
      day: 'numeric',
      month: 'short',
    });

  return (
    <>
      <LastRelease data={data} stats={stats} onPublish={onPublish} />
      <div className="grid gap-x-12 gap-y-9 px-4 pt-6 md:px-7 c-2xl:grid-cols-[minmax(0,2.2fr)_minmax(0,1fr)]">
        <section className="min-w-0">
          <div className="mb-3.5 flex items-center justify-between gap-4">
            <SectionTitle>{t('Tes chiffres')}</SectionTitle>
            <Select
              compact
              label={t('Période')}
              value={period}
              onChange={(event) => setPeriod(event.target.value as Period)}
            >
              <option value="month">{t('30 derniers jours')}</option>
              <option value="week">{t('7 derniers jours')}</option>
            </Select>
          </div>
          {stats && plays ? (
            <>
              <div className={TILES}>
                {METRICS.map(({ metric, label }) => {
                  const view = metricView(stats, metric, period);
                  // Sans détail du serveur : le total depuis le début, et on le dit.
                  const total = {
                    plays: stats.totals.plays,
                    listeners: stats.totals.uniqueListeners,
                    listeningMs: stats.totals.listeningMs,
                    favorites: stats.totals.favorites,
                  }[metric];
                  const value = view?.value ?? total;
                  const Icon = (view?.change ?? 0) < 0 ? TrendingDown : TrendingUp;
                  return (
                    <StatTile
                      key={metric}
                      gold={metric === 'plays'}
                      label={t(label)}
                      value={metric === 'listeningMs' ? formatListening(value) : value}
                      detail={
                        !view ? (
                          t('depuis le début')
                        ) : view.change !== null ? (
                          <span
                            className={`flex items-center gap-1.5 font-bold ${
                              metric === 'plays' ? '' : view.change < 0 ? 'text-danger' : 'text-success'
                            }`}
                          >
                            <Icon size={15} />
                            {Math.abs(view.change)} %
                          </span>
                        ) : undefined
                      }
                    />
                  );
                })}
              </div>
              <div className="mt-6">
                <Spark
                  values={plays.series}
                  label={t('Écoutes par jour, {n} au total', { n: plays.value })}
                />
                <div className="mt-2 flex justify-between text-sm text-muted">
                  <span>{dayBefore(PERIOD_DAYS[period] - 1)}</span>
                  <span>{t("Aujourd'hui")}</span>
                </div>
              </div>
            </>
          ) : (
            <p className="py-6 text-muted">{t('Calcul de tes chiffres…')}</p>
          )}
        </section>
        <div className="min-w-0">
          {best.length > 0 && (
            <section>
              <SectionTitle action={t('Tout voir')} onAction={onTracks}>
                {t('Tes meilleurs titres')}
              </SectionTitle>
              <ol className="mt-2">
                {best.map((item, index) => {
                  const track = data.tracks.find(({ id }) => id === item.id);
                  const label = trackLabel(track ?? { title: item.title, artist: data.artist });
                  return (
                    <li key={item.id} className="flex h-[58px] items-center gap-3.5">
                      <span className="w-4 text-center font-bold text-muted">{index + 1}</span>
                      <Cover imageUrl={coverOf(track)} className="h-[42px] w-[42px] !rounded-[5px]" />
                      <span className="min-w-0 flex-1">
                        <span className="block truncate text-[15px] font-bold">{label.title}</span>
                        <span className="block truncate text-sm text-muted">{label.artist}</span>
                      </span>
                      <span className="font-bold tabular-nums">{formatNumber(item.plays)}</span>
                    </li>
                  );
                })}
              </ol>
            </section>
          )}
          <Invite data={data} />
        </div>
      </div>
    </>
  );
}
