import { create } from 'zustand';

import {
  subscriptionCatalogRequest,
  subscriptionCheckoutRequest,
  subscriptionOverviewRequest,
  subscriptionStatusRequest,
  subscriptionTrialRequest,
} from '../api/musicApi';
import type {
  CheckoutInput,
  Entitlement,
  Subscription,
  SubscriptionCatalog,
} from '../types/subscription';

const EMPTY_ENTITLEMENT: Entitlement = {
  active: false,
  plan: null,
  startedAt: null,
  expiresAt: null,
  subscriptionId: null,
};

interface SubscriptionStore {
  catalog: SubscriptionCatalog | null;
  entitlement: Entitlement;
  /** Dernier dépôt en attente : sa confirmation débloque le pass. */
  pending: Subscription | null;
  /** L'essai gratuit (1 mois, une fois par compte) est encore réclamable. */
  trialAvailable: boolean;
  /** Catalogue + statut chargés au moins une fois (évite une pub avant la réponse). */
  loaded: boolean;
  loading: boolean;
  busy: boolean;
  error: string | null;
  load: (options?: { force?: boolean }) => Promise<void>;
  /** Renvoie un message d'erreur, ou null si le dépôt a été lancé. */
  checkout: (input: CheckoutInput) => Promise<string | null>;
  /** Réclame l'essai gratuit : renvoie un message d'erreur, ou null si activé. */
  claimTrial: () => Promise<string | null>;
  /** Relit un dépôt en attente et active le pass dès que PawaPay confirme. */
  poll: (id: string) => Promise<void>;
  /** Abandonne l'attente locale (dépôt perdu) pour permettre un nouvel essai. */
  clearPending: () => void;
  reset: () => void;
}

export const useSubscriptionStore = create<SubscriptionStore>((set, get) => ({
  catalog: null,
  entitlement: EMPTY_ENTITLEMENT,
  pending: null,
  trialAvailable: false,
  loaded: false,
  loading: false,
  busy: false,
  error: null,

  async load(options) {
    if (get().loading || (get().loaded && !options?.force)) return;
    set({ loading: true, error: null });
    try {
      const [catalog, overview] = await Promise.all([
        subscriptionCatalogRequest(),
        subscriptionOverviewRequest(),
      ]);
      set({
        catalog,
        entitlement: overview.entitlement,
        pending: overview.pending,
        trialAvailable: overview.trialAvailable ?? false,
        loaded: true,
        loading: false,
      });
    } catch (error) {
      set({
        loading: false,
        loaded: true,
        error: error instanceof Error ? error.message : 'Abonnement indisponible.',
      });
    }
  },

  async checkout(input) {
    if (get().busy) return null;
    set({ busy: true, error: null });
    try {
      const result = await subscriptionCheckoutRequest(input);
      set({ pending: result.subscription, busy: false });
      return result.warning ?? null;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'Le paiement n’a pas pu démarrer.';
      set({ busy: false, error: message });
      return message;
    }
  },

  async claimTrial() {
    if (get().busy) return null;
    set({ busy: true, error: null });
    try {
      await subscriptionTrialRequest();
      await get().load({ force: true });
      set({ busy: false });
      return null;
    } catch (error) {
      const message =
        error instanceof Error ? error.message : 'L’essai n’a pas pu être activé.';
      set({ busy: false, error: message });
      return message;
    }
  },

  async poll(id) {
    try {
      const result = await subscriptionStatusRequest(id);
      if (get().pending?.id !== id) return;

      if (result.subscription.status === 'pending') {
        set({ pending: result.subscription });
        return;
      }

      set({
        pending: null,
        entitlement: result.entitlement,
        error:
          result.subscription.status === 'failed'
            ? (result.subscription.failureMessage ?? 'Paiement refusé.')
            : null,
      });
    } catch {
      // Panne passagère : on réessaiera au prochain tick.
    }
  },

  clearPending() {
    set({ pending: null, error: null });
  },

  reset() {
    set({
      catalog: null,
      entitlement: EMPTY_ENTITLEMENT,
      pending: null,
      trialAvailable: false,
      loaded: false,
      loading: false,
      busy: false,
      error: null,
    });
  },
}));
