import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { getEncadrementDetail } from "@/features/encadrement/server/encadrement-service";
import { erreurJson, json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const detail = await getEncadrementDetail(teacher.id, id);
    if (!detail) return erreurJson(404, "ENCADREMENT_INTROUVABLE", "Cet encadré n'existe plus.");
    return json(detail);
  } catch (error) {
    return reponseErreur(error);
  }
}
