import { getCurrentStudent } from "@/lib/session";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { ErreurApi } from "@/features/encadrement/server/http";
import { estDoctorant } from "./moi";

export async function etudiantConnecteApi() {
  const student = await getCurrentStudent();
  if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
  return student;
}

export async function doctorantConnecteApi() {
  const student = await etudiantConnecteApi();
  if (!estDoctorant(student)) {
    throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès à cette page.");
  }
  return student;
}

export async function acteurConnecteApi() {
  const teacher = await getCurrentTeacher();
  if (teacher) return { type: "enseignant" as const, teacher };
  const student = await getCurrentStudent();
  if (student) return { type: "etudiant" as const, student };
  throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
}
