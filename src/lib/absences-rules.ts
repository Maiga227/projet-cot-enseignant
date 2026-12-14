// Configuration unique des regles d'absences et du conseil de discipline.
// Les nombres sont des EXEMPLES : a remplacer par les valeurs du reglement
// interieur apres verification avec la scolarite.
export const ABSENCES_RULES = {
  countsTowardDiscipline: ["NON_JUSTIFIEE"] as const,
  pendingCounts: false,
  levels: { yellow: 2, orange: 3, red: 5 },
  disciplineThreshold: 5,
  moduleThreshold: 3,
} as const;

export type AbsenceLevel = "green" | "yellow" | "orange" | "red";

export function absenceLevel(n: number): AbsenceLevel {
  const { yellow, orange, red } = ABSENCES_RULES.levels;
  if (n >= red) return "red";
  if (n >= orange) return "orange";
  if (n >= yellow) return "yellow";
  return "green";
}