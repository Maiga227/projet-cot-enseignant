import { getCurrentStudent } from "@/lib/session";
import { renommerDossierEtudiant, supprimerDossierEtudiant } from "@/features/encadrement/server/documents-service";
import { ErreurApi, json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Renomme un dossier créé par le doctorant connecté. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ dossierId: string }> },
) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const { dossierId } = await params;
    const body = await lireCorps(request);
    const dossier = await renommerDossierEtudiant(student.id, dossierId, texte(body.nom));
    return json(dossier);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Supprime un dossier créé par le doctorant connecté. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ dossierId: string }> },
) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const { dossierId } = await params;
    return json(await supprimerDossierEtudiant(student.id, dossierId));
  } catch (error) {
    return reponseErreur(error);
  }
}
