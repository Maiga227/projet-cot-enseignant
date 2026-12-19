/**
 * Bus d'événements temps réel (SSE) du module encadrement / messagerie.
 * En mémoire (processus unique Next) : suffisant pour la démonstration.
 * Événements : message.cree, message.lu, conversation.mise_a_jour,
 * compteur.non_lus. Un anneau d'historique par canal permet la reprise
 * depuis le dernier identifiant reçu (Last-Event-ID).
 */

export type BusEvent = {
  id: number;
  event: string;
  data: string;
};

type Listener = (msg: BusEvent) => void;

type ChannelState = {
  listeners: Set<Listener>;
  history: BusEvent[];
};

type BusState = {
  seq: number;
  channels: Map<string, ChannelState>;
};

const globalForBus = globalThis as unknown as { __uconnectEncadrementBus?: BusState };

function state(): BusState {
  if (!globalForBus.__uconnectEncadrementBus) {
    globalForBus.__uconnectEncadrementBus = { seq: 0, channels: new Map() };
  }
  return globalForBus.__uconnectEncadrementBus;
}

function channel(key: string): ChannelState {
  const s = state();
  let ch = s.channels.get(key);
  if (!ch) {
    ch = { listeners: new Set(), history: [] };
    s.channels.set(key, ch);
  }
  return ch;
}

const HISTORY_MAX = 200;
const EMPTY_CHANNEL_TTL = 60_000;

export function publish(channels: string[], event: string, data: unknown): void {
  const s = state();
  const msg: BusEvent = { id: ++s.seq, event, data: JSON.stringify(data) };
  const seen = new Set<string>();
  for (const key of channels) {
    if (seen.has(key)) continue;
    seen.add(key);
    const ch = channel(key);
    ch.history.push(msg);
    if (ch.history.length > HISTORY_MAX) ch.history.splice(0, ch.history.length - HISTORY_MAX);
    for (const listener of ch.listeners) {
      try {
        listener(msg);
      } catch {
        // Un abonné déconnecté ne bloque pas les autres.
      }
    }
  }
}

/**
 * Abonne un flux SSE à plusieurs canaux. Si lastEventId est fourni, rejoue
 * les événements manqués (dédupliqués par identifiant global).
 */
export function subscribe(
  channels: string[],
  listener: Listener,
  lastEventId?: number | null,
): () => void {
  const keys = [...new Set(channels)];
  const seen = new Set<number>();
  if (lastEventId && Number.isFinite(lastEventId)) {
    const replay: BusEvent[] = [];
    for (const key of keys) {
      const ch = state().channels.get(key);
      if (!ch) continue;
      for (const msg of ch.history) {
        if (msg.id > lastEventId && !seen.has(msg.id)) {
          seen.add(msg.id);
          replay.push(msg);
        }
      }
    }
    replay.sort((a, b) => a.id - b.id);
    for (const msg of replay) {
      try {
        listener(msg);
      } catch {
        // Flux déjà fermé.
      }
    }
  }
  for (const key of keys) channel(key).listeners.add(listener);

  let active = true;
  return () => {
    if (!active) return;
    active = false;
    for (const key of keys) {
      const ch = state().channels.get(key);
      if (!ch) continue;
      ch.listeners.delete(listener);
      if (ch.listeners.size === 0) {
        setTimeout(() => {
          const current = state().channels.get(key);
          if (current && current.listeners.size === 0) state().channels.delete(key);
        }, EMPTY_CHANNEL_TTL).unref?.();
      }
    }
  };
}
