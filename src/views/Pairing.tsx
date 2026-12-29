import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Laptop, Loader2, QrCode, Smartphone, Tablet } from 'lucide-react';

import { pairingListRequest, pairingRevokeRequest, pairingStartRequest } from '../api/musicApi';
import { useConfirm } from '../components/common/ConfirmDialog';
import { useToast } from '../components/common/Toast';
import { Button, SectionTitle } from '../components/ui/ui';
import { t } from '../i18n';
import { formatDate } from '../utils/format';

interface Device {
  id: string;
  device: string;
  linkedAt: string | null;
}

function deviceIcon(name: string) {
  if (/tablet|ipad/i.test(name)) return Tablet;
  return /chrome|firefox|safari|edge|linux|windows|mac|web/i.test(name) && !/android|iphone/i.test(name)
    ? Laptop
    : Smartphone;
}

/** Appareils liés au compte, et code pour en ajouter un. */
export function PairingView() {
  const toast = useToast();
  const ask = useConfirm();
  const [pairing, setPairing] = useState<{ code: string; image: string } | null>(null);
  const [busy, setBusy] = useState(false);
  const [devices, setDevices] = useState<Device[] | null>(null);

  const loadDevices = useCallback(async () => {
    try {
      setDevices((await pairingListRequest()).pairings);
    } catch {
      // La liste est un confort : on peut ajouter un appareil sans elle.
      setDevices((known) => known ?? []);
    }
  }, []);

  useEffect(() => {
    void loadDevices();
  }, [loadDevices]);

  // Le code sert une fois, pendant 10 minutes.
  useEffect(() => {
    if (!pairing) return;
    const timer = setTimeout(() => setPairing(null), 10 * 60_000);
    return () => clearTimeout(timer);
  }, [pairing]);

  const generate = async () => {
    setBusy(true);
    try {
      const { code, qr } = await pairingStartRequest();
      setPairing({ code, image: await QRCode.toDataURL(qr, { width: 380, margin: 1 }) });
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Génération impossible.'));
    } finally {
      setBusy(false);
    }
  };

  const revoke = async ({ id, device }: Device) => {
    const ok = await ask({
      title: t('Détacher « {device} » ?', { device }),
      description: t('Cet appareil perdra sa session Mixify immédiatement.'),
      confirmLabel: t('Détacher'),
      danger: true,
    });
    if (!ok) return;
    try {
      await pairingRevokeRequest(id);
      await loadDevices();
      toast.success(t('Appareil détaché.'));
    } catch (error) {
      toast.error(error instanceof Error ? error.message : t('Détachage impossible.'));
    }
  };

  return (
    <div className="grid items-start gap-x-14 gap-y-9 c-2xl:grid-cols-[460px_minmax(0,1fr)]">
      <section className="flex flex-col gap-6 rounded-[16px] bg-elevated p-5 c-md:flex-row md:p-[26px]">
        <div className="mx-auto flex h-[190px] w-[190px] shrink-0 items-center justify-center rounded-panel bg-white p-2 text-[#0a0a0b]">
          {pairing ? (
            <img src={pairing.image} alt={t('QR d’appariement Mixify')} className="h-full w-full" />
          ) : (
            <QrCode size={72} className="opacity-30" />
          )}
        </div>
        <div className="min-w-0 flex-1">
          <h2 className="text-[22px] font-black">{t('Ajouter un appareil')}</h2>
          <p className="mt-2 leading-relaxed text-subtle">
            {pairing
              ? t('Scanne avec l’appli, ou tape ce code.')
              : t('Un code relie ton téléphone à ce compte, sans mot de passe.')}
          </p>
          <div className="mt-4" aria-live="polite">
            {pairing && (
              <>
                <p className="text-[32px] font-black tracking-[0.08em]">{pairing.code}</p>
                <p className="mt-1 text-sm text-muted">{t('Valable 10 min')}</p>
              </>
            )}
          </div>
          <Button
            kind={pairing ? 'outline' : 'gold'}
            size={pairing ? 'sm' : 'md'}
            busy={busy}
            onClick={() => void generate()}
            className="mt-3"
          >
            {pairing ? t('Nouveau code') : t('Afficher un code')}
          </Button>
        </div>
      </section>

      <section>
        <SectionTitle>{t('Appareils liés')}</SectionTitle>
        {devices === null ? (
          <Loader2 className="mt-5 animate-spin text-muted" aria-label={t('Chargement')} />
        ) : devices.length === 0 ? (
          <p className="mt-3 text-muted">{t('Aucun appareil lié pour l’instant.')}</p>
        ) : (
          <ul className="mt-2">
            {devices.map((device) => {
              const Icon = deviceIcon(device.device);
              return (
                <li key={device.id} className="flex items-center gap-4 border-b border-line py-3.5">
                  <Icon size={26} className="shrink-0" />
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-bold">{device.device}</p>
                    <p className="text-sm text-muted">
                      {t('Lié le {date}', { date: formatDate(device.linkedAt) })}
                    </p>
                  </div>
                  <button
                    type="button"
                    onClick={() => void revoke(device)}
                    className="shrink-0 font-bold text-danger hover:underline"
                  >
                    {t('Détacher')}
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </section>
    </div>
  );
}
