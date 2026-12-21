import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { repondreInvitationEnseignant, updateReunion } from "@/features/encadrement/server/encadrement-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Déplace ou annule une réunion ({ statut: "annulee", motif }). */
export async function PATCH(request: Request, { params }: { params: Promise<{ reunionId: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { reunionId } = await params;
    const body = await lireCorps(request);
    if (body.reponse === "confirmee" || body.reponse === "refusee") {
      const reunion = await repondreInvitationEnseignant(teacher.id, reunionId, body.reponse);
      return json(reunion);
    }
    const reunion = await updateReunion(teacher.id, reunionId, body);
    return json(reunion);
  } catch (error) {
    return reponseErreur(error);
  }
}
