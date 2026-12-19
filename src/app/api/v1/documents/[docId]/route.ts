import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import {
  getDocumentDetail,
  modifierStatutDocument,
  renommerDocument,
  supprimerDocument,
} from "@/features/encadrement/server/documents-service";
import { json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    return json(await getDocumentDetail(teacher.id, docId));
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Renomme le document (nom) ou change son statut de relecture (statut). */
export async function PATCH(request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    const body = await lireCorps(request);
    if (body.nom !== undefined) {
      return json(await renommerDocument(teacher.id, docId, texte(body.nom)));
    }
    return json(await modifierStatutDocument(teacher.id, docId, texte(body.statut)));
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Supprime un document et ses versions. */
export async function DELETE(_request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    return json(await supprimerDocument(teacher.id, docId));
  } catch (error) {
    return reponseErreur(error);
  }
}
