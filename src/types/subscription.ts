/** Abonnement Mixify — miroir des réponses `/api/subscriptions/*`. */

export type SubscriptionPlanId = 'daily' | 'weekly' | 'monthly' | 'trial';
export type SubscriptionStatus = 'pending' | 'active' | 'failed';

export interface SubscriptionPlan {
  id: SubscriptionPlanId;
  label: string;
  /** Montant à payer, en dollars (toujours 2 décimales). */
  price: string;
  days: number;
  note: string;
}

export interface SubscriptionProvider {
  id: string;
  label: string;
  hint: string;
}

export interface SubscriptionCatalog {
  plans: SubscriptionPlan[];
  providers: SubscriptionProvider[];
  currency: string;
  /** Faux tant que les clés PawaPay ne sont pas configurées côté serveur. */
  paymentsEnabled: boolean;
}

export interface Subscription {
  id: string;
  plan: SubscriptionPlanId;
  status: SubscriptionStatus;
  amount: string;
  currency: string;
  provider: string;
  phone: string;
  startsAt: string | null;
  expiresAt: string | null;
  createdAt: string | null;
  failureMessage: string | null;
}

export interface Entitlement {
  active: boolean;
  plan: SubscriptionPlanId | null;
  startedAt: string | null;
  expiresAt: string | null;
  subscriptionId: string | null;
}

export interface SubscriptionOverview {
  entitlement: Entitlement;
  pending: Subscription | null;
  trialAvailable?: boolean;
  trialUsed?: boolean;
  trialDays?: number;
}

export interface CheckoutInput {
  plan: SubscriptionPlanId;
  provider: string;
  phone: string;
}

export interface CheckoutResult {
  subscription: Subscription;
  /** Présent quand PawaPay n'a pas confirmé la création tout de suite. */
  warning?: string;
}

export interface SubscriptionStatusResult {
  subscription: Subscription;
  entitlement: Entitlement;
}
