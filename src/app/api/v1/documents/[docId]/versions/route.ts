import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { getDocumentDetail } from "@/features/encadrement/server/documents-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ docId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { docId } = await params;
    const doc = await getDocumentDetail(teacher.id, docId);
    return json({ donnees: doc.versions });
  } catch (error) {
    return reponseErreur(error);
  }
}
