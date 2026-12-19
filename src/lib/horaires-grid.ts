/**
 * Grille horaire centralisée — types partagés et calculs d'affichage
 * (utilisables côté client et côté serveur).
 *
 * Aucune heure, aucun libellé de pause ni aucun nombre de créneaux n'est
 * écrit en dur : tout vient de la réponse de /api/v1/horaires/grille.
 */

/** Hauteur d'un bloc « creneau » en pixels (constante de design). */
export const CRENEAU_HEIGHT = 120;
/** Hauteur d'une pause en pixels : identique pour toutes les pauses. */
export const PAUSE_HEIGHT = 24;
/** Largeur de la colonne des heures en pixels. */
export const HOURS_COLUMN_WIDTH = 70;

export type GrilleElementType = "creneau" | "pause";

export type GrilleElement = {
  id: string;
  type: GrilleElementType;
  ordre: number;
  libelle: string;
  debut: string;
  fin: string;
};

export type GrillePortee = {
  etablissement: string | null;
  faculte: string | null;
  departement: string | null;
  periode: string | null;
};

export type GrilleResponse = {
  version: string;
  fuseau: string;
  portee: GrillePortee;
  valide_du: string;
  valide_au: string;
  jours: number[];
  elements: GrilleElement[];
  /** Date à laquelle la grille change au milieu de la semaine affichée. */
  changement_au?: string;
};

export type SeanceStatut = "normale" | "salle_changee" | "annulee" | "reportee";

export type SeanceResponse = {
  id: string;
  date: string;
  creneau_id: string;
  matiere_code: string;
  matiere_nom: string;
  type: string;
  groupe: string | null;
  salle: string;
  statut: SeanceStatut;
  ancienne_salle?: string;
  motif?: string;
  origine?: "enseignant" | "administration";
  rattrapage?: { prevu: boolean };
  /** Heure exacte, fournie uniquement pour une séance hors grille. */
  horaire?: { debut: string; fin: string };
  /** Lien de détail explicite (ex. réunion d'encadrement confirmée). */
  lien?: string;
};

export type SemaineResponse = {
  semaine: string;
  du: string;
  au: string;
  grille_version: string;
  seances: SeanceResponse[];
};

export type GrilleLayoutItem = GrilleElement & {
  top: number;
  height: number;
};

export type GrilleLayout = {
  items: GrilleLayoutItem[];
  byId: Map<string, GrilleLayoutItem>;
  creneaux: GrilleLayoutItem[];
  pauses: GrilleLayoutItem[];
  totalHeight: number;
};

/**
 * Trie les éléments par ordre, calcule leur position verticale (somme des
 * hauteurs précédentes) et vérifie qu'ils ne se chevauchent pas.
 */
export function layoutGrille(elements: GrilleElement[]): GrilleLayout {
  const sorted = elements.slice().sort((a, b) => a.ordre - b.ordre);
  const items: GrilleLayoutItem[] = [];
  let top = 0;

  sorted.forEach((element, index) => {
    const height = element.type === "pause" ? PAUSE_HEIGHT : CRENEAU_HEIGHT;
    items.push({ ...element, top, height });
    top += height;
    const next = sorted[index + 1];
    if (next && element.fin > next.debut) {
      console.warn(
        `[grille] Chevauchement ou éléments non triés : « ${element.id} » (${element.debut}–${element.fin}) puis « ${next.id} » (${next.debut}–${next.fin}).`,
      );
    }
  });

  const byId = new Map(items.map((item) => [item.id, item]));
  return {
    items,
    byId,
    creneaux: items.filter((item) => item.type === "creneau"),
    pauses: items.filter((item) => item.type === "pause"),
    totalHeight: top,
  };
}

/** Convertit une date « YYYY-MM-DD » en Date locale à midi. */
export function parseIsoDate(value: string): Date {
  const [y, m, d] = value.split("-").map(Number);
  return new Date(y, (m || 1) - 1, d || 1, 12, 0, 0);
}

/** Formate une Date en « YYYY-MM-DD ». */
export function toIsoDate(date: Date): string {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, "0");
  const d = String(date.getDate()).padStart(2, "0");
  return `${y}-${m}-${d}`;
}

/** Jour de la semaine (1 = lundi … 7 = dimanche) d'une date « YYYY-MM-DD ». */
export function isoDayOfDate(value: string): number {
  const date = parseIsoDate(value);
  const day = date.getDay();
  return day === 0 ? 7 : day;
}

/**
 * Numéro de semaine ISO et année ISO d'une date : « 2026-W51 ».
 */
export function isoWeekKey(date: Date): string {
  const d = new Date(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()));
  const dayNum = d.getUTCDay() || 7;
  d.setUTCDate(d.getUTCDate() + 4 - dayNum);
  const yearStart = new Date(Date.UTC(d.getUTCFullYear(), 0, 1));
  const week = Math.ceil(((d.getTime() - yearStart.getTime()) / 86400000 + 1) / 7);
  return `${d.getUTCFullYear()}-W${String(week).padStart(2, "0")}`;
}

/** Lundi (à midi) d'une semaine ISO « AAAA-Www ». Retourne null si invalide. */
export function mondayOfIsoWeek(semaine: string): Date | null {
  const match = /^(\d{4})-W(\d{2})$/.exec(semaine);
  if (!match) return null;
  const year = Number(match[1]);
  const week = Number(match[2]);
  if (week < 1 || week > 53) return null;
  // 4 janvier : toujours dans la semaine 1 ISO.
  const jan4 = new Date(year, 0, 4, 12, 0, 0);
  const jan4Day = jan4.getDay() === 0 ? 7 : jan4.getDay();
  const monday = new Date(jan4);
  monday.setDate(jan4.getDate() - (jan4Day - 1) + (week - 1) * 7);
  // Vérifie que la semaine demandée existe bien dans cette année ISO.
  if (Number(isoWeekKey(monday).slice(0, 4)) !== year) return null;
  return monday;
}

export function addDays(date: Date, days: number): Date {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}
