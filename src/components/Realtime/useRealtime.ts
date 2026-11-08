import { useEffect, useRef } from 'react';

import { realtimeWaitRequest, type RealtimeChannels } from '../../api/musicApi';

export interface RealtimeEvent {
  changed: string[];
  data: Record<string, unknown>;
}

const RETRY_MS = 1500;

/**
 * Canal temps réel : enchaîne les long-polls (le serveur attend le changement)
 * au lieu d'interroger toutes les 2-3 s. `onChange` reçoit les canaux modifiés.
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

    const loop = async () => {
      if (stopped) return;
      try {
        const event = await realtimeWaitRequest(
          channels,
          pollToken ? { pollToken } : undefined,
          orderId ? { orderId } : undefined,
        );
        if (stopped) return;
        if (event.changed.length > 0) handler.current(event);
        void loop();
      } catch {
        if (stopped) return;
        retry = window.setTimeout(() => void loop(), RETRY_MS);
      }
    };
    void loop();

    return () => {
      stopped = true;
      if (retry !== null) window.clearTimeout(retry);
    };
  }, [channelsKey, pollToken, orderId, enabled]);
}
