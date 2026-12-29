import { useState } from 'react';

import { getLocaleMode, setLocaleMode, t, type LocaleMode } from '../../i18n';
import {
  accentPresets,
  getAccent,
  getSimpleMode,
  getThemeMode,
  setAccent,
  setSimpleMode,
  setThemeMode,
  type ThemeMode,
} from '../../theme/theme';
import { Chips, Select, SettingRow, Switch } from '../ui/ui';

const THEMES: Array<{ value: ThemeMode; label: string }> = [
  { value: 'system', label: 'Système' },
  { value: 'light', label: 'Clair' },
  { value: 'dark', label: 'Sombre' },
];

/** Thème, couleur, mode simple et langue. */
export function AppearanceSettings() {
  const [mode, setMode] = useState(getThemeMode);
  const [accent, setAccentState] = useState(getAccent);
  const [simple, setSimple] = useState(getSimpleMode);
  const [locale, setLocale] = useState(getLocaleMode);

  return (
    <>
      <SettingRow label={t('Thème')}>
        <Chips
          label={t('Thème')}
          options={THEMES}
          value={mode}
          onChange={(next) => {
            setThemeMode(next);
            setMode(next);
          }}
        />
      </SettingRow>
      <SettingRow label={t('Couleur')}>
        <div role="group" aria-label={t('Couleur')} className="flex gap-2.5 py-1">
          {accentPresets.map((preset) => (
            <button
              key={preset.value}
              type="button"
              title={preset.name}
              aria-label={preset.name}
              aria-pressed={accent === preset.value}
              onClick={() => {
                setAccent(preset.value);
                setAccentState(preset.value);
              }}
              style={{ backgroundColor: preset.value }}
              className={`h-7 w-7 rounded-full ring-offset-[3px] ring-offset-bg transition hover:brightness-110 md:ring-offset-panel ${
                accent === preset.value ? 'ring-2 ring-text' : ''
              }`}
            />
          ))}
        </div>
      </SettingRow>
      <SettingRow label={t('Mode simple')} hint={t('Sans animation, pour les petits appareils')}>
        <Switch
          label={t('Mode simple')}
          checked={simple}
          onChange={(next) => {
            setSimpleMode(next);
            setSimple(next);
          }}
        />
      </SettingRow>
      <SettingRow label={t('Langue')}>
        <Select
          compact
          label={t('Langue')}
          value={locale}
          onChange={(event) => {
            const next = event.target.value as LocaleMode;
            setLocaleMode(next);
            setLocale(next);
          }}
        >
          <option value="system">{t('Comme l’appareil')}</option>
          <option value="fr">Français</option>
          <option value="en">English</option>
        </Select>
      </SettingRow>
    </>
  );
}
