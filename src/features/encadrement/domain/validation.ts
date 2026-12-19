import { aujourdhuiIso } from "./format";

export const ORDRE_DU_JOUR_MAX = 1000;
export const MESSAGE_TEXTE_MAX = 5000;
export const MESSAGE_FICHIER_MAX_BYTES = 10 * 1024 * 1024;
export const MESSAGE_FICHIERS_MAX = 5;
export const MESSAGE_PAR_MINUTE = 30;

export const FORMATS_FICHIERS_ACCEPTES = [
  ".pdf",
  ".doc",
  ".docx",
  ".odt",
  ".xls",
  ".xlsx",
  ".ods",
  ".ppt",
  ".pptx",
  ".odp",
  ".txt",
  ".csv",
  ".png",
  ".jpg",
  ".jpeg",
  ".webp",
  ".zip",
];

export type ReunionChamps = {
  date: string;
  debut: string;
  fin: string;
  lieu: string;
  ordreDuJour: string;
};

export type ReunionValidation =
  | {
      ok: true;
      value: {
        date: string;
        debut: string;
        fin: string;
        lieuType: "salle" | "visio";
        lieuLibelle: string;
        ordreDuJour: string;
      };
    }
  | { ok: false; erreurs: Partial<Record<keyof ReunionChamps, string>> };

const HEURE_RE = /^([01]\d|2[0-3]):[0-5]\d$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

export function estHeureValide(v: string): boolean {
  return HEURE_RE.test(v);
}

/** Minutes depuis minuit pour une heure « HH:mm » ; null si invalide. */
export function minutesDeHeure(v: string): number | null {
  if (!HEURE_RE.test(v)) return null;
  const [h, m] = v.split(":").map(Number);
  return h * 60 + m;
}

export function intervallesSeChevauchent(debutA: string, finA: string, debutB: string, finB: string): boolean {
  const a1 = minutesDeHeure(debutA);
  const a2 = minutesDeHeure(finA);
  const b1 = minutesDeHeure(debutB);
  const b2 = minutesDeHeure(finB);
  if (a1 === null || a2 === null || b1 === null || b2 === null) return false;
  return a1 < b2 && b1 < a2;
}

/**
 * Validation du formulaire « Planifier une réunion » (S3).
 * Règles : date obligatoire et non passée, fin > début, lieu obligatoire,
 * ordre du jour ≤ 1 000 caractères.
 */
export function validateReunion(champs: ReunionChamps, now: Date = new Date()): ReunionValidation {
  const erreurs: Partial<Record<keyof ReunionChamps, string>> = {};
  const date = champs.date.trim();
  const debut = champs.debut.trim();
  const fin = champs.fin.trim();
  const lieu = champs.lieu.trim();
  const ordreDuJour = champs.ordreDuJour.trim();

  if (!date) {
    erreurs.date = "La date est obligatoire.";
  } else if (!DATE_RE.test(date)) {
    erreurs.date = "La date est invalide.";
  } else if (date < aujourdhuiIso(now)) {
    erreurs.date = "La date ne peut pas être dans le passé.";
  }

  if (!debut) {
    erreurs.debut = "L'heure de début est obligatoire.";
  } else if (!estHeureValide(debut)) {
    erreurs.debut = "L'heure de début est invalide.";
  }

  if (!fin) {
    erreurs.fin = "L'heure de fin est obligatoire.";
  } else if (!estHeureValide(fin)) {
    erreurs.fin = "L'heure de fin est invalide.";
  } else if (estHeureValide(debut) && fin <= debut) {
    erreurs.fin = "L'heure de fin doit être après l'heure de début.";
  }

  if (!lieu) {
    erreurs.lieu = "Le lieu est obligatoire (salle ou visioconférence).";
  } else if (lieu.length > 120) {
    erreurs.lieu = "Le lieu ne doit pas dépasser 120 caractères.";
  }

  if (ordreDuJour.length > ORDRE_DU_JOUR_MAX) {
    erreurs.ordreDuJour = `L'ordre du jour ne doit pas dépasser ${ORDRE_DU_JOUR_MAX} caractères.`;
  }

  if (Object.keys(erreurs).length > 0) return { ok: false, erreurs };

  const lieuType: "salle" | "visio" = /visio|lien|en ligne|teams|zoom|meet/i.test(lieu) ? "visio" : "salle";
  return { ok: true, value: { date, debut, fin, lieuType, lieuLibelle: lieu, ordreDuJour } };
}

/** Version d'une pièce jointe lue dans le nom (« Chapitre2_v3.pdf » → « v3 »). */
export function versionDepuisNom(nom: string): string | null {
  const m = /[_-]v(\d{1,2})(?=\.[^.]+$|$)/i.exec(nom.trim());
  return m ? `v${m[1]}` : null;
}

export function extensionDe(nom: string): string {
  const i = nom.lastIndexOf(".");
  return i >= 0 ? nom.slice(i).toLowerCase() : "";
}

export function fichierAccepte(nom: string): boolean {
  const ext = extensionDe(nom);
  return ext !== "" && FORMATS_FICHIERS_ACCEPTES.includes(ext);
}
