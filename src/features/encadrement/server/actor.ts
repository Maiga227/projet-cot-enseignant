import { getCurrentTeacher } from "@/lib/teacher-session";
import { getCurrentStudent } from "@/lib/session";

/**
 * Acteur authentifié de l'espace encadrement / messagerie.
 * L'identité vient toujours de la session (cookie HttpOnly), jamais de l'URL.
 */
export type Acteur =
  | { role: "enseignant"; id: string; prenom: string; nom: string }
  | { role: "etudiant"; id: string; prenom: string; nom: string };

export async function getActeur(): Promise<Acteur | null> {
  const teacher = await getCurrentTeacher();
  if (teacher) {
    return { role: "enseignant", id: teacher.id, prenom: teacher.firstName, nom: teacher.lastName };
  }
  const student = await getCurrentStudent();
  if (student) {
    return { role: "etudiant", id: student.id, prenom: student.firstName, nom: student.lastName };
  }
  return null;
}

/** Nom lisible d'un acteur côté enseignant : « M. Moussa Garba » si possible. */
export function nomActeur(acteur: Pick<Acteur, "prenom" | "nom">): string {
  return `${acteur.prenom} ${acteur.nom}`.trim();
}
