const pad = (n: number) => String(n).padStart(2, "0");

/** « 12/12/2026 à 14:32 » — heure du serveur (UTC, fuseau de l'établissement). */
export function formatDateHeure(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()} à ${pad(d.getUTCHours())}:${pad(d.getUTCMinutes())}`;
}

/** « 20/12/2026 » */
export function formatJour(iso: string | null): string {
  if (!iso) return "—";
  const d = new Date(iso);
  return `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}/${d.getUTCFullYear()}`;
}

/** « Du 01/12 au 20/12/2026 à 23:59 » */
export function formatPeriode(ouvertureLe: string, clotureLe: string): string {
  const d = new Date(ouvertureLe);
  const debut = `${pad(d.getUTCDate())}/${pad(d.getUTCMonth() + 1)}`;
  return `Du ${debut} au ${formatDateHeure(clotureLe)}`;
}

export function formatRang(indexZeroBased: number): string {
  const n = indexZeroBased + 1;
  if (n === 1) return "1er";
  return `${n}e`;
}

export type Reste = { texte: string; couleur: string };

/** Compteur de la date de campagne : gris, ambre (≤ 3 j) ou rouge (≤ 1 j). */
export function resteCampagne(clotureLe: string, maintenant: Date, valide: boolean): Reste {
  const ms = Date.parse(clotureLe) - maintenant.getTime();
  if (ms <= 0) return { texte: "clôturée", couleur: "#B91C1C" };
  const jours = Math.ceil(ms / (1000 * 60 * 60 * 24));
  if (ms < 24 * 60 * 60 * 1000) return { texte: "dernières heures", couleur: "#B91C1C" };
  const texte = valide
    ? `clôture dans ${jours} jour${jours > 1 ? "s" : ""}`
    : `${jours} jour${jours > 1 ? "s" : ""} restant${jours > 1 ? "s" : ""}`;
  return { texte, couleur: jours <= 3 ? "#92400E" : "#4B5563" };
}
