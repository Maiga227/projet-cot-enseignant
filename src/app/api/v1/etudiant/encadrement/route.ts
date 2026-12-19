import { getCurrentStudent } from "@/lib/session";
import { getEncadrementEtudiant } from "@/features/encadrement/server/encadrement-service";
import { erreurJson, json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** « Mon encadrement » côté étudiant (API partagée, chantier étudiant à venir). */
export async function GET() {
  try {
    const student = await getCurrentStudent();
    if (!student) return erreurJson(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const encadrement = await getEncadrementEtudiant(student.id);
    if (!encadrement) return erreurJson(404, "ENCADREMENT_INTROUVABLE", "Aucun encadrement pour le moment.");
    return json(encadrement);
  } catch (error) {
    return reponseErreur(error);
  }
}
