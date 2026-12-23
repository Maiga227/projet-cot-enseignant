import { getCurrentStudent } from "@/lib/session";
import { renommerDocumentEtudiant, supprimerDocumentEtudiant } from "@/features/encadrement/server/documents-service";
import { ErreurApi, json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Renomme un document créé par le doctorant connecté. */
export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ docId: string }> },
) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const { docId } = await params;
    const body = await lireCorps(request);
    const doc = await renommerDocumentEtudiant(student.id, docId, texte(body.nom));
    return json(doc);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Supprime un document créé par le doctorant connecté. */
export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ docId: string }> },
) {
  try {
    const student = await getCurrentStudent();
    if (!student) throw new ErreurApi(401, "NON_AUTHENTIFIE", "Session expirée. Reconnectez-vous.");
    const { docId } = await params;
    return json(await supprimerDocumentEtudiant(student.id, docId));
  } catch (error) {
    return reponseErreur(error);
  }
}
