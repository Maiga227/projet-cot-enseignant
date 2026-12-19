import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { ajouterCommentaire, getDocumentDetail } from "@/features/encadrement/server/documents-service";
import { json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    const doc = await getDocumentDetail(teacher.id, docId);
    return json({ donnees: doc.commentaires });
  } catch (error) {
    return reponseErreur(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    const body = await lireCorps(request);
    const doc = await ajouterCommentaire(teacher.id, docId, texte(body.texte));
    return json(doc, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
