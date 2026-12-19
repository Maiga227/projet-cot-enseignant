import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { getDocumentDetail, modifierStatutDocument } from "@/features/encadrement/server/documents-service";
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

/** Change le statut de relecture : a_relire | commente | valide. */
export async function PATCH(request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    const body = await lireCorps(request);
    return json(await modifierStatutDocument(teacher.id, docId, texte(body.statut)));
  } catch (error) {
    return reponseErreur(error);
  }
}
