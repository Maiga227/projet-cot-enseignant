import { getCurrentTeacher } from "@/lib/teacher-session";
import { getActeur, type Acteur } from "./actor";
import { ErreurApi } from "./http";

export async function enseignantConnecte() {
  const teacher = await getCurrentTeacher();
  if (!teacher) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
  return teacher;
}

export async function acteurConnecte(): Promise<Acteur> {
  const acteur = await getActeur();
  if (!acteur) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
  return acteur;
}
