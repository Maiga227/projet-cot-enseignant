import { getCurrentStudent } from "@/lib/session";
import type { Etudiant } from "../domain/types";

export async function etudiantCourant(): Promise<Etudiant | null> {
  const s = await getCurrentStudent();
  if (!s) return null;
  return {
    id: s.id,
    niveau: s.level,
    initiales: `${s.firstName.charAt(0)}${s.lastName.charAt(0)}`.toUpperCase(),
  };
}