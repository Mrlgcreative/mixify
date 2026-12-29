import { useCallback, useEffect, useState } from 'react';
import QRCode from 'qrcode';
import { Loader2, QrCode, RotateCw } from 'lucide-react';

import { pairingLoginPollRequest, pairingLoginStartRequest } from '../../api/musicApi';
import { t } from '../../i18n';
import { useAuthStore } from '../../store/authStore';
import { useRealtime } from '../Realtime/useRealtime';
import { Button } from '../ui/ui';
import { AuthError, AuthLayout, AuthTitle, WIDE_BUTTON } from './AuthLayout';

/** Connexion sans mot de passe : le code est accepté depuis l'application déjà connectée. */
export function QrLogin({ onBack }: { onBack: () => void }) {
  const applySession = useAuthStore((s) => s.applySession);
  const [started, setStarted] = useState<{ code: string; pollToken: string; qr: string; expiresAt: string | null } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);

  const generate = useCallback(async () => {
    setBusy(true);
    setError(null);
    setExpired(false);
    try {
      const created = await pairingLoginStartRequest();
      setStarted(created);
      setQrDataUrl(await QRCode.toDataURL(created.qr, { width: 580, margin: 1 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : t('Génération impossible.'));
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void generate();
  }, [generate]);

  // Temps réel : le serveur retient la requête et rend la main à l'approbation.
  useRealtime(
    ['login'],
    (event) => {
      if (event.data.login === 'confirmed' && started) {
        void pairingLoginPollRequest(started.pollToken)
          .then((result) => {
            if (result.status === 'confirmed') applySession(result.token, result.user);
          })
          .catch(() => undefined);
      } else if (event.data.login === 'expired') {
        setExpired(true);
      }
    },
    { pollToken: started?.pollToken ?? '' },
  );

  const code = started?.code ?? '';

  return (
    <AuthLayout art="ville" onBack={onBack}>
      <AuthTitle>{t('Scanne avec ton téléphone')}</AuthTitle>
      <p className="mt-3.5 leading-relaxed text-subtle">
        {t('Ouvre Mixify sur ton téléphone, scanne ce code et accepte. Tu es connecté ici.')}
      </p>

      <div className="mx-auto mt-7 flex aspect-square w-full max-w-[290px] items-center justify-center overflow-hidden rounded-[14px] bg-white p-3">
        {qrDataUrl && !expired ? (
          <img src={qrDataUrl} alt={t('QR de connexion Mixify')} className="h-full w-full" />
        ) : busy ? (
          <Loader2 size={40} className="animate-spin text-[#8a8a8e]" />
        ) : (
          <QrCode size={64} className="text-[#8a8a8e]" />
        )}
      </div>

      {code && !expired && (
        <p className="mt-5 text-center text-[28px] font-black tracking-[0.14em]">
          <span className="sr-only">{t('Code :')} </span>
          {code}
        </p>
      )}
      <div role="status" className="mt-3 flex min-h-6 items-center justify-center gap-2.5 text-center text-muted">
        {expired ? (
          t('Ce code n’est plus valable.')
        ) : error ? null : (
          <>
            <Loader2 size={17} className="animate-spin text-accent-text" /> {t('En attente de ton accord…')}
          </>
        )}
      </div>
      <div className="text-center">
        <AuthError>{error}</AuthError>
      </div>

      <div className="mt-6 space-y-3">
        {(expired || error) && (
          <Button icon={RotateCw} busy={busy} onClick={() => void generate()} className={WIDE_BUTTON}>
            {t('Nouveau code')}
          </Button>
        )}
        <Button kind="soft" onClick={onBack} className={WIDE_BUTTON}>
          {t('Revenir à la connexion')}
        </Button>
      </div>
    </AuthLayout>
  );
}
