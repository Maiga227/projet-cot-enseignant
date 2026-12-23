import { getCurrentStudent } from "@/lib/session";
import { creerDossierEtudiant } from "@/features/encadrement/server/documents-service";
import { ErreurApi, json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Crée un dossier dans l'espace documents de la thèse du doctorant connecté. */
export async function POST(request: Request) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const body = await lireCorps(request);
    const dossier = await creerDossierEtudiant(student.id, texte(body.nom));
    return json(dossier, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
