import { useCallback, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';
import { Loader2, QrCode, X } from 'lucide-react';

import { pairingLoginPollRequest, pairingLoginStartRequest } from '../../api/musicApi';
import { useAuthStore } from '../../store/authStore';

const POLL_MS = 2000;

/** Connexion style Spotify : modal flouté, le QR est approuvé depuis l'app mobile connectée. */
export function QrLogin({ onClose }: { onClose: () => void }) {
  const applySession = useAuthStore((s) => s.applySession);
  const [started, setStarted] = useState<{ code: string; pollToken: string; qr: string; expiresAt: string | null } | null>(null);
  const [qrDataUrl, setQrDataUrl] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [expired, setExpired] = useState(false);
  const timerRef = useRef<number | null>(null);

  const generate = useCallback(async () => {
    setBusy(true);
    setError(null);
    setExpired(false);
    try {
      const created = await pairingLoginStartRequest();
      setStarted(created);
      setQrDataUrl(await QRCode.toDataURL(created.qr, { width: 220, margin: 1 }));
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Génération impossible.');
    } finally {
      setBusy(false);
    }
  }, []);

  useEffect(() => {
    void generate();
  }, [generate]);

  // Interrogation : dès que le téléphone approuve, la session arrive ici.
  useEffect(() => {
    if (!started || expired) return;
    const tick = async () => {
      try {
        const result = await pairingLoginPollRequest(started.pollToken);
        if (result.status === 'confirmed') {
          applySession(result.token, result.user);
        } else if (result.status === 'expired') {
          setExpired(true);
        }
      } catch (cause) {
        setError(cause instanceof Error ? cause.message : 'Vérification impossible.');
      }
    };
    void tick();
    timerRef.current = window.setInterval(() => void tick(), POLL_MS);
    return () => {
      if (timerRef.current !== null) window.clearInterval(timerRef.current);
    };
  }, [started, expired, applySession]);

  useEffect(() => {
    const onKey = (event: KeyboardEvent) => {
      if (event.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [onClose]);

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center bg-black/70 p-4 backdrop-blur-md"
      onClick={onClose}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label="Connexion avec mon téléphone"
        onClick={(event) => event.stopPropagation()}
        className="relative w-full max-w-sm rounded-panel border border-line bg-card p-6 shadow-card"
      >
        <button
          type="button"
          onClick={onClose}
          aria-label="Fermer"
          className="absolute top-3 right-3 rounded-full p-1.5 text-muted transition hover:bg-elevated hover:text-white"
        >
          <X size={18} />
        </button>

        <div className="flex flex-col items-center gap-4 text-center">
          <h2 className="text-xl font-bold text-white">Se connecter avec mon téléphone</h2>
          <p className="max-w-sm text-sm leading-snug text-muted">
            Ouvre l'app Mixify sur ton téléphone, scanne ce QR pour approuver : ce navigateur se
            connectera tout seul. Code à usage unique, valide 10 minutes.
          </p>

          <div className="flex h-44 w-44 items-center justify-center rounded-panel border border-line bg-white p-2">
            {qrDataUrl && !expired ? (
              <img src={qrDataUrl} alt="QR de connexion Mixify" className="h-full w-full" />
            ) : (
              <QrCode size={56} className="text-muted" />
            )}
          </div>

          <p className="text-xs font-semibold uppercase tracking-wider text-muted">
            Code : <span className="text-base font-extrabold tracking-[0.3em] text-white">{started?.code ?? '······'}</span>
          </p>

          {expired ? (
            <p className="text-sm text-muted">Ce QR est expiré — régénère-en un.</p>
          ) : (
            <p className="flex items-center gap-2 text-xs text-muted">
              <Loader2 size={13} className="animate-spin" /> En attente de ton approbation…
            </p>
          )}

          {error && (
            <p role="alert" className="text-xs leading-snug text-danger">
              {error}
            </p>
          )}

          <button
            type="button"
            disabled={busy}
            onClick={() => void generate()}
            className="flex items-center gap-2 rounded-full bg-primary px-5 py-2.5 text-sm font-bold text-black transition enabled:hover:scale-[1.02] disabled:opacity-40"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <QrCode size={15} />}
            {started ? 'Régénérer un QR' : 'Générer un QR'}
          </button>
        </div>
      </div>
    </div>
  );
}
