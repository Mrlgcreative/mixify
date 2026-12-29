import { useState } from 'react';

import { MAX_CROSSFADE_SECONDS, MIN_CROSSFADE_SECONDS } from '../../audio/crossfade';
import { clearDownloads, downloadsSupported } from '../../audio/offline';
import { t } from '../../i18n';
import { useDownloads } from '../../store/downloadStore';
import { usePlayer } from '../../store/playerStore';
import type { TransitionMode } from '../../types/music';
import {
  audioQualities,
  getAudioQuality,
  getWifiOnlyDownloads,
  setAudioQuality,
  setWifiOnlyDownloads,
  type AudioQuality,
} from '../../utils/dataSaver';
import { countTracks } from '../../utils/format';
import { useConfirm } from '../common/ConfirmDialog';
import { Button, Chips, Select, SettingRow, Switch } from '../ui/ui';

const TRANSITIONS: Array<{ value: TransitionMode; label: string }> = [
  { value: 'off', label: 'Aucun' },
  { value: 'automix', label: 'AutoMix' },
  { value: 'crossfade', label: 'Fondu' },
];

const HINTS: Record<TransitionMode, string> = {
  off: 'Les titres se suivent sans fondu',
  automix: 'AutoMix cale les rythmes tout seul',
  crossfade: 'Un fondu de durée fixe',
};

/** Passage entre les titres, qualité et écoute hors ligne. */
export function PlaybackSettings() {
  const style = usePlayer((s) => s.transitionStyle);
  const seconds = usePlayer((s) => s.crossfadeSeconds);
  const { setTransitionStyle, setCrossfadeSeconds } = usePlayer.getState();
  const downloads = useDownloads((s) => s.tracks);
  const [quality, setQuality] = useState(getAudioQuality);
  const [wifiOnly, setWifiOnly] = useState(getWifiOnlyDownloads);
  const ask = useConfirm();

  const clear = async () => {
    const ok = await ask({
      title: t('Supprimer les titres hors ligne ?'),
      description: t('Il faudra les télécharger à nouveau pour les écouter sans connexion.'),
      confirmLabel: t('Tout supprimer'),
      danger: true,
    });
    if (ok) await clearDownloads();
  };

  return (
    <>
      <SettingRow label={t('Passage entre les titres')} hint={t(HINTS[style])}>
        <Chips
          label={t('Passage entre les titres')}
          options={TRANSITIONS}
          value={style}
          onChange={setTransitionStyle}
        />
      </SettingRow>
      {style === 'crossfade' && (
        <SettingRow label={t('Durée du fondu')} hint={t('{n} secondes', { n: seconds })}>
          <input
            type="range"
            min={MIN_CROSSFADE_SECONDS}
            max={MAX_CROSSFADE_SECONDS}
            step={1}
            value={seconds}
            onChange={(event) => setCrossfadeSeconds(Number(event.target.value))}
            aria-label={t('Durée du fondu en secondes')}
            className="w-[200px] accent-primary"
          />
        </SettingRow>
      )}
      <SettingRow
        label={t('Qualité du son')}
        hint={t(audioQualities.find((item) => item.value === quality)?.detail ?? '')}
      >
        <Select
          compact
          label={t('Qualité du son')}
          value={quality}
          onChange={(event) => {
            const next = event.target.value as AudioQuality;
            setAudioQuality(next);
            setQuality(next);
          }}
        >
          {audioQualities.map((item) => (
            <option key={item.value} value={item.value}>
              {t(item.label)}
            </option>
          ))}
        </Select>
      </SettingRow>
      <SettingRow label={t('Télécharger en Wi-Fi seulement')}>
        <Switch
          label={t('Télécharger en Wi-Fi seulement')}
          checked={wifiOnly}
          onChange={(next) => {
            setWifiOnlyDownloads(next);
            setWifiOnly(next);
          }}
        />
      </SettingRow>
      <SettingRow
        label={t('Titres hors ligne')}
        hint={
          downloadsSupported()
            ? t('{tracks} sur ce navigateur', { tracks: countTracks(downloads.length) })
            : t('Ce navigateur ne permet pas le téléchargement hors ligne.')
        }
      >
        {downloads.length > 0 && (
          <Button kind="danger" size="sm" onClick={() => void clear()}>
            {t('Tout supprimer')}
          </Button>
        )}
      </SettingRow>
    </>
  );
}
