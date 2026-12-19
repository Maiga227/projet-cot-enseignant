import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { repondreReunion } from "@/features/encadrement/server/encadrement-service";
import { json, lireCorps, reponseErreur, texte } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Réponse de l'encadré : { reponse: "confirmee" | "refusee" } (API partagée). */
export async function POST(request: Request, { params }: { params: Promise<{ reunionId: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { reunionId } = await params;
    const body = await lireCorps(request);
    const reunion = await repondreReunion(acteur.id, reunionId, texte(body.reponse));
    return json(reunion);
  } catch (error) {
    return reponseErreur(error);
  }
}
