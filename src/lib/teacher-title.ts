const TITRES: Record<string, string> = {
  PROFESSEUR_TITULAIRE: "Pr.",
  PROFESSEUR_AGREGE: "Pr.",
  PROFESSEUR: "Pr.",
  MAITRE_DE_CONFERENCES: "Dr.",
  DOCTEUR_MAITRE_DE_CONFERENCES: "Dr.",
  MAITRE_ASSISTANT: "Dr.",
  DOCTEUR: "Dr.",
  ASSISTANT: "Dr.",
  CHARGE_DE_COURS: "Dr.",
};

/** Titre d'usage de l'enseignant selon son grade (Pr. ou Dr.). */
export function titreEnseignant(gradeCode?: string | null): string {
  const code = (gradeCode ?? "").trim().toUpperCase();
  return TITRES[code] ?? "Dr.";
}
