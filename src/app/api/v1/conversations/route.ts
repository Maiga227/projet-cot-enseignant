import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { createOrGetConversation, listConversations } from "@/features/encadrement/server/messaging-service";
import { ErreurApi, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Liste des conversations (filtre=tous|non_lus|encadres|administration, q). */
export async function GET(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const p = new URL(request.url).searchParams;
    const data = await listConversations(acteur, { filtre: p.get("filtre"), q: p.get("q") });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Crée ou retrouve une conversation : { type: "encadre"|"administration", interlocuteur_id }. */
export async function POST(request: Request) {
  try {
    const acteur = await acteurConnecte();
    if (acteur.role !== "enseignant") {
      throw new ErreurApi(403, "ACCES_REFUSE", "Vous n'avez pas accès à cet espace.");
    }
    const body = await lireCorps(request);
    const conversation = await createOrGetConversation(acteur, body);
    return json(conversation, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
