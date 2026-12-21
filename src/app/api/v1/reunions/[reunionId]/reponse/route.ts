import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { repondreReunion } from "@/features/encadrement/server/encadrement-service";
import { json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";
import { repondreReunion as repondreReunionDoctorant } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/**
 * Réponse de l'encadré : { reponse: "confirmee" | "refusee" } (API partagée)
 * ou { decision: "confirmer" | "refuser", motif } (Espace doctorant).
 */
export async function POST(request: Request, { params }: { params: Promise<{ reunionId: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { reunionId } = await params;
    const body = await lireCorps(request);
    const decision =
      body.decision === "confirmer" || body.decision === "refuser" ? body.decision : null;
    if (decision) {
      if (acteur.role !== "etudiant") {
        return json({ erreur: { code: "ACCES_REFUSE", message: "Action réservée à l'encadré." } }, 403);
      }
      const res = await repondreReunionDoctorant(
        { id: acteur.id, level: "Doctorat" },
        reunionId,
        decision,
        texte(body.motif),
      );
      return json({ id: res.id, reponse: res.statut, statut_label: res.statut_label });
    }
    const reunion = await repondreReunion(acteur.id, reunionId, texte(body.reponse));
    return json(reunion);
  } catch (error) {
    return reponseErreur(error);
  }
}
