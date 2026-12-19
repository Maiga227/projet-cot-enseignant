import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { updateReunion } from "@/features/encadrement/server/encadrement-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Déplace ou annule une réunion ({ statut: "annulee", motif }). */
export async function PATCH(request: Request, { params }: { params: Promise<{ reunionId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { reunionId } = await params;
    const body = await lireCorps(request);
    const reunion = await updateReunion(teacher.id, reunionId, body);
    return json(reunion);
  } catch (error) {
    return reponseErreur(error);
  }
}
