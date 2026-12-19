import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { createDossier, getDocumentsView } from "@/features/encadrement/server/documents-service";
import { erreurJson, json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const view = await getDocumentsView(teacher.id, id, null);
    if (!view) return erreurJson(404, "ENCADREMENT_INTROUVABLE", "Cet encadré n'existe plus.");
    return json(view);
  } catch (error) {
    return reponseErreur(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const dossier = await createDossier(teacher.id, id, texte(body.nom));
    return json(dossier, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
