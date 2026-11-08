import { useEffect, useRef, useState, type FormEvent } from 'react';
import {
  BadgeCheck,
  Check,
  Crown,
  Loader2,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';

import { useToast } from '../components/common/Toast';
import { useRealtime } from '../components/Realtime/useRealtime';
import { useSubscriptionStore } from '../store/subscriptionStore';
import type { SubscriptionPlanId } from '../types/subscription';

function formatPrice(price: string): string {
  const value = Number(price);
  if (!Number.isFinite(value)) return `${price} $`;
  return `${value.toLocaleString('fr-FR', { minimumFractionDigits: 2 })} $`;
}

function formatDate(value: string | null): string {
  if (!value) return '—';
  const date = new Date(value);
  return Number.isFinite(date.getTime())
    ? new Intl.DateTimeFormat('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }).format(date)
    : '—';
}

function daysLeft(expiresAt: string | null): number {
  if (!expiresAt) return 0;
  return Math.max(0, Math.ceil((Date.parse(expiresAt) - Date.now()) / 86_400_000));
}

/** Abonnement : passes mobile money, statut du pass et renouvellement manuel. */
export function Subscription() {
  const catalog = useSubscriptionStore((s) => s.catalog);
  const entitlement = useSubscriptionStore((s) => s.entitlement);
  const pending = useSubscriptionStore((s) => s.pending);
  const loaded = useSubscriptionStore((s) => s.loaded);
  const loading = useSubscriptionStore((s) => s.loading);
  const busy = useSubscriptionStore((s) => s.busy);
  const trialAvailable = useSubscriptionStore((s) => s.trialAvailable);
  const error = useSubscriptionStore((s) => s.error);
  const load = useSubscriptionStore((s) => s.load);
  const checkout = useSubscriptionStore((s) => s.checkout);
  const claimTrial = useSubscriptionStore((s) => s.claimTrial);
  const poll = useSubscriptionStore((s) => s.poll);
  const clearPending = useSubscriptionStore((s) => s.clearPending);
  const toast = useToast();

  const [planId, setPlanId] = useState<SubscriptionPlanId>('monthly');
  const [provider, setProvider] = useState('');
  const [phone, setPhone] = useState('');
  const wasActive = useRef(entitlement.active);

  useEffect(() => {
    void load();
  }, [load]);

  // Pendant un dépôt, le statut arrive en temps réel (à la validation).
  const pendingId = pending?.id;
  useRealtime(['subscription'], () => {
    if (pendingId) void poll(pendingId);
  }, { orderId: pendingId ?? '', enabled: Boolean(pendingId) });

  useEffect(() => {
    if (!wasActive.current && entitlement.active) {
      toast.success('Pass activé. Profite de Mixify sans pub, hors ligne et en haute qualité.');
    }
    wasActive.current = entitlement.active;
  }, [entitlement.active, toast]);

  const plans = catalog?.plans ?? [];
  const providers = catalog?.providers ?? [];
  const plan = plans.find((item) => item.id === planId) ?? plans[0];
  const selectedProvider = provider || providers[0]?.id || '';
  const paymentsEnabled = catalog?.paymentsEnabled ?? false;
  const activePlan = plans.find((item) => item.id === entitlement.plan);
  const activeLabel =
    activePlan?.label ?? (entitlement.plan === 'trial' ? 'Essai gratuit' : 'Pass Premium');

  const claim = async () => {
    const warning = await claimTrial();
    if (warning) toast.error(warning);
    else toast.success('Ton mois offert est activé.');
  };

  const submit = async (event: FormEvent) => {
    event.preventDefault();
    if (!plan || !selectedProvider) return;
    if (phone.replace(/\D/g, '').length < 9) {
      toast.error('Entre un numéro mobile money valide (ex. 081 234 5678).');
      return;
    }
    const warning = await checkout({ plan: plan.id, provider: selectedProvider, phone });
    if (warning) toast.info(warning);
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-6 md:px-6">
      <section className="overflow-hidden rounded-panel bg-gradient-to-br from-primary/30 via-elevated to-panel p-5 md:p-7">
        <div className="flex flex-wrap items-center gap-3">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary text-primary-contrast">
            <Crown size={24} />
          </span>
          <div className="min-w-0 flex-1">
            <h2 className="text-2xl font-extrabold tracking-tight text-white md:text-3xl">
              Mixify Premium
            </h2>
            <p className="text-sm text-subtle">
              Sans publicité, écoute hors ligne et meilleure qualité audio.
            </p>
          </div>
          <span
            className={`rounded-full px-3 py-1 text-xs font-bold uppercase tracking-wide ${
              entitlement.active
                ? 'bg-primary text-primary-contrast'
                : 'bg-black/30 text-subtle'
            }`}
          >
            {entitlement.active ? 'Actif' : 'Gratuit'}
          </span>
        </div>

        <ul className="mt-5 grid gap-2 text-sm text-subtle sm:grid-cols-3">
          {['Aucune pub', 'Écoute hors ligne', 'Qualité haute'].map((item) => (
            <li key={item} className="flex items-center gap-2">
              <Check size={16} className="shrink-0 text-primary" /> {item}
            </li>
          ))}
        </ul>
      </section>

      {entitlement.active && (
        <section className="mt-4 flex flex-wrap items-center gap-4 rounded-panel border border-primary/40 bg-primary/10 p-4">
          <BadgeCheck size={28} className="shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">
              {activeLabel} actif
              {entitlement.expiresAt && ` · encore ${daysLeft(entitlement.expiresAt)} jour(s)`}
            </p>
            <p className="text-xs text-subtle">
              Valable jusqu’au {formatDate(entitlement.expiresAt)}. Aucun prélèvement automatique.
            </p>
          </div>
        </section>
      )}

      {pending && (
        <section className="mt-4 rounded-panel border border-line bg-card p-5" aria-live="polite">
          <div className="flex items-center gap-3">
            <Loader2 size={20} className="shrink-0 animate-spin text-primary" />
            <div className="min-w-0 flex-1">
              <p className="text-sm font-bold text-white">En attente de confirmation</p>
              <p className="text-xs text-subtle">
                Valide le paiement sur ton téléphone ({pending.phone.replace(/.(?=.{3})/g, '•')}).
                Cette page se met à jour automatiquement.
              </p>
            </div>
            <span className="shrink-0 text-sm font-bold text-white">
              {formatPrice(pending.amount)}
            </span>
          </div>
          <button
            type="button"
            onClick={clearPending}
            className="mt-3 text-xs font-semibold text-muted underline-offset-2 transition hover:text-white hover:underline"
          >
            Le paiement n’est pas arrivé ? Recommencer
          </button>
        </section>
      )}

      {trialAvailable && !entitlement.active && (
        <section className="mt-4 flex flex-wrap items-center gap-4 rounded-panel border border-primary/40 bg-primary/10 p-4">
          <Crown size={28} className="shrink-0 text-primary" />
          <div className="min-w-0 flex-1">
            <p className="text-sm font-bold text-white">Essai gratuit — 1 mois offert</p>
            <p className="text-xs text-subtle">
              Premium complet pendant 30 jours, sans carte bancaire. Une seule fois par compte.
            </p>
          </div>
          <button
            type="button"
            disabled={busy}
            onClick={() => void claim()}
            className="flex shrink-0 items-center gap-2 rounded-full bg-primary px-4 py-2 text-sm font-bold text-black transition enabled:hover:scale-[1.02] disabled:opacity-40"
          >
            {busy ? <Loader2 size={15} className="animate-spin" /> : <Check size={15} />}
            Activer l’essai
          </button>
        </section>
      )}

      {error && (
        <div role="alert" className="mt-4 flex flex-wrap items-center gap-3 rounded-card border border-danger/40 bg-danger/10 px-4 py-3 text-sm text-white">
          <span className="min-w-0 flex-1">{error}</span>
          {!catalog && (
            <button
              type="button"
              onClick={() => void load({ force: true })}
              className="shrink-0 rounded-full border border-white/30 px-3 py-1 text-xs font-semibold"
            >
              Réessayer
            </button>
          )}
        </div>
      )}

      {!loaded && loading ? (
        <p className="mt-6 flex items-center gap-2 text-sm text-muted">
          <Loader2 size={16} className="animate-spin" /> Chargement des offres…
        </p>
      ) : !pending ? (
        <form onSubmit={submit} className="mt-6 space-y-5">
          <div>
            <h3 className="text-lg font-bold text-white">Choisis ton pass</h3>
            <p className="text-sm text-muted">
              Paiement unique, aucun prélèvement automatique. À l’expiration, tu rachètes si tu veux.
            </p>
            <div className="mt-3 grid gap-3 sm:grid-cols-3">
              {plans.map((item) => {
                const active = item.id === (plan?.id ?? planId);
                return (
                  <button
                    key={item.id}
                    type="button"
                    aria-pressed={active}
                    onClick={() => setPlanId(item.id)}
                    className={`rounded-panel border p-4 text-left transition ${
                      active
                        ? 'border-primary bg-primary/10'
                        : 'border-line bg-card hover:border-subtle'
                    }`}
                  >
                    <p className="text-xs font-semibold uppercase tracking-wide text-muted">
                      {item.label}
                    </p>
                    <p className="mt-1 text-2xl font-extrabold text-white">
                      {formatPrice(item.price)}
                    </p>
                    <p className="mt-1 text-xs text-subtle">{item.note}</p>
                  </button>
                );
              })}
            </div>
          </div>

          <div className="rounded-panel border border-line bg-card p-4">
            <h3 className="flex items-center gap-2 text-sm font-bold text-white">
              <Smartphone size={16} className="text-primary" /> Mobile money
            </h3>
            {!paymentsEnabled ? (
              <p className="mt-2 rounded-card bg-elevated px-3 py-2 text-sm text-subtle">
                Le paiement mobile money n’est pas encore activé. Reviens bientôt.
              </p>
            ) : (
              <>
                <div className="mt-3 grid gap-2 sm:grid-cols-3" role="radiogroup" aria-label="Opérateur">
                  {providers.map((item) => {
                    const active = item.id === selectedProvider;
                    return (
                      <button
                        key={item.id}
                        type="button"
                        role="radio"
                        aria-checked={active}
                        onClick={() => setProvider(item.id)}
                        className={`rounded-card border px-3 py-2 text-left text-sm transition ${
                          active
                            ? 'border-primary bg-primary/10 text-white'
                            : 'border-line text-subtle hover:text-white'
                        }`}
                      >
                        <span className="block font-semibold">{item.label}</span>
                        <span className="block text-[11px] text-muted">{item.hint}</span>
                      </button>
                    );
                  })}
                </div>

                <label className="mt-3 block">
                  <span className="mb-1 block text-sm font-semibold text-white">Numéro mobile money</span>
                  <input
                    type="tel"
                    inputMode="tel"
                    autoComplete="tel"
                    required
                    value={phone}
                    onChange={(event) => setPhone(event.target.value)}
                    placeholder="081 234 5678"
                    className="w-full rounded-card border border-line bg-elevated px-3 py-2 text-sm text-white placeholder:text-muted focus:border-primary focus:outline-none"
                  />
                </label>

                <button
                  type="submit"
                  disabled={busy || !plan}
                  className="mt-4 flex w-full items-center justify-center gap-2 rounded-full bg-primary px-5 py-3 text-sm font-bold text-primary-contrast transition enabled:hover:brightness-110 disabled:opacity-40"
                >
                  {busy && <Loader2 size={16} className="animate-spin" />}
                  {busy ? 'Envoi de la demande…' : `Payer ${plan ? formatPrice(plan.price) : ''}`}
                </button>
                <p className="mt-2 flex items-center justify-center gap-1.5 text-center text-[11px] text-muted">
                  <ShieldCheck size={13} /> Tu recevras une demande de validation sur ton téléphone.
                </p>
              </>
            )}
          </div>
        </form>
      ) : null}
    </div>
  );
}
