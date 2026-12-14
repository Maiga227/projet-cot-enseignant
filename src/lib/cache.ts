/**
 * Cache mémoire court, par instance de serveur.
 * Sert à éviter de refaire la même requête à chaque navigation en pic.
 */
type Entry<T> = { value: T; expires: number };

const store = new Map<string, Entry<unknown>>();
const MAX_ENTRIES = 5000;

export async function cached<T>(
  key: string,
  ttlMs: number,
  load: () => Promise<T>,
): Promise<T> {
  const now = Date.now();
  const hit = store.get(key) as Entry<T> | undefined;
  if (hit && hit.expires > now) return hit.value;

  const value = await load();
  if (store.size >= MAX_ENTRIES) {
    for (const [k, v] of store) {
      if (v.expires <= now) store.delete(k);
    }
    if (store.size >= MAX_ENTRIES) store.clear();
  }
  store.set(key, { value, expires: now + ttlMs });
  return value;
}

/** Invalide une clé précise (par exemple après une écriture). */
export function invalidate(key: string) {
  store.delete(key);
}
