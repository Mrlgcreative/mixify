import { useEffect, useRef } from 'react';

import { getToken, realtimeWaitRequest, type RealtimeChannels } from '../../api/musicApi';

export interface RealtimeEvent {
  changed: string[];
  data: Record<string, unknown>;
}

const RETRY_MS = 1500;
const WS_RETRY_MS = 15_000;
// Pas de VITE_REALTIME_URL explicite : long-poll Vercel uniquement.
// (Le Fly expose IPv6 seulement : injoignable, on ne tente plus le WS.)
const REALTIME_URL = import.meta.env.VITE_REALTIME_URL ?? "";

/**
 * Canal temps réel : WebSocket (Fly) en principal, long-poll en plan B.
 * Les deux transportent les mêmes événements `{ changed, data }`.
 */
export function useRealtime(
  channels: RealtimeChannels,
  onChange: (event: RealtimeEvent) => void,
  extra: { pollToken?: string; orderId?: string; enabled?: boolean } = {},
) {
  const handler = useRef(onChange);
  handler.current = onChange;
  const channelsKey = channels.join(',');
  const { pollToken, orderId, enabled = true } = extra;

  useEffect(() => {
    if (!enabled) return;
    if (channels.includes('login') && !pollToken) return;
    let stopped = false;
    let retry: number | null = null;
    let socket: WebSocket | null = null;
    let wsOpen = false;
    let wsFailures = 0;
    let noMoreWs = false;

    const fallbackLoop = async () => {
      if (stopped || wsOpen) return;
      try {
        const event = await realtimeWaitRequest(
          channels,
          pollToken ? { pollToken } : undefined,
          orderId ? { orderId } : undefined,
        );
        if (stopped) return;
        if (event.changed.length > 0) handler.current(event);
        void fallbackLoop();
      } catch {
        if (stopped) return;
        retry = window.setTimeout(() => void fallbackLoop(), RETRY_MS);
      }
    };

    const connect = () => {
      if (stopped || noMoreWs) return;
      if (!REALTIME_URL) {
        void fallbackLoop();
        return;
      }
      const url = new URL(REALTIME_URL);
      const token = getToken();
      if (token) url.searchParams.set('token', token);
      if (pollToken) url.searchParams.set('pollToken', pollToken);
      try {
        socket = new WebSocket(url.toString());
      } catch {
        void fallbackLoop();
        return;
      }
      socket.onopen = () => {
        wsOpen = true;
        socket?.send(
          JSON.stringify({
            type: 'subscribe',
            channels: channels.includes('login') ? [] : channels,
          }),
        );
        if (pollToken) {
          socket?.send(JSON.stringify({ type: 'login_watch', pollToken }));
        }
        if (orderId) {
          socket?.send(JSON.stringify({ type: 'subscription_watch', orderId }));
        }
        if (channels.includes('subscription') && orderId) {
          socket?.send(JSON.stringify({ type: 'subscription_watch', orderId }));
        }
      };
      socket.onmessage = (event) => {
        try {
          const message = JSON.parse(event.data as string) as {
            changed?: string[];
            data?: Record<string, unknown>;
            type?: string;
          };
          if (message.type === 'pong') return;
          if (Array.isArray(message.changed) && message.data) {
            handler.current({ changed: message.changed, data: message.data });
          }
        } catch {
          /* message illisible : on attend le suivant */
        }
      };
      socket.onclose = socket.onerror = () => {
        wsOpen = false;
        if (stopped) return;
        wsFailures += 1;
        if (wsFailures >= 3) noMoreWs = true; // réseau/DNS ne passe pas : long-poll seulement
        // Le serveur Fly reboot ou ne répond pas : repli long-poll.
        void fallbackLoop();
        retry = window.setTimeout(connect, wsFailures >= 3 ? WS_RETRY_MS : RETRY_MS);
      };
    };

    connect();

    return () => {
      stopped = true;
      if (retry !== null) window.clearTimeout(retry);
      socket?.close();
    };
  }, [channelsKey, pollToken, orderId, enabled]);
}
