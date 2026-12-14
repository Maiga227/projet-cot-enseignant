import type { Campagne, Classement, EtatChoix, Etudiant, Filiere } from "./types";

export function estConcerne(e: Etudiant, c: Campagne | null): c is Campagne {
  return c !== null && c.niveauxConcernes.includes(e.niveau);
}

export function estOuverte(c: Campagne, maintenant: Date): boolean {
  const t = maintenant.getTime();
  return t >= Date.parse(c.ouvertureLe) && t <= Date.parse(c.clotureLe);
}

export function estPermutationValide(ids: string[], filieres: Filiere[]): boolean {
  return (
    ids.length === filieres.length &&
    new Set(ids).size === ids.length &&
    filieres.every((f) => ids.includes(f.id))
  );
}

export function deplacer<T>(liste: T[], index: number, sens: -1 | 1): T[] {
  const cible = index + sens;
  if (index < 0 || index >= liste.length || cible < 0 || cible >= liste.length) return liste;
  const copie = [...liste];
  [copie[index], copie[cible]] = [copie[cible], copie[index]];
  return copie;
}

export function construireEtat(
  etudiant: Etudiant,
  campagne: Campagne | null,
  classement: Classement | null,
  maintenant: Date,
): EtatChoix {
  if (!estConcerne(etudiant, campagne)) return { statut: "non-concerne" };
  const filieres = classement
    ? classement.filiereIds.map((id) => campagne.filieres.find((f) => f.id === id)!)
    : campagne.filieres;
  return {
    statut: estOuverte(campagne, maintenant) ? "ouvert" : "ferme",
    campagneId: campagne.id,
    clotureLe: campagne.clotureLe,
    filieres,
    valideLe: classement?.valideLe ?? null,
    version: classement?.version ?? 0,
  };
}