import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { renommerDossier, supprimerDossier } from "@/features/encadrement/server/documents-service";
import { json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Renomme un dossier de l'encadrement. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string; dossierId: string }> },
) {
  try {
    const teacher = await enseignantConnecte();
    const { id, dossierId } = await params;
    const body = await lireCorps(request);
    const dossier = await renommerDossier(teacher.id, id, dossierId, texte(body.nom));
    return json(dossier);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Supprime un dossier et ses documents. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string; dossierId: string }> },
) {
  try {
    const teacher = await enseignantConnecte();
    const { id, dossierId } = await params;
    return json(await supprimerDossier(teacher.id, id, dossierId));
  } catch (error) {
    return reponseErreur(error);
  }
}
