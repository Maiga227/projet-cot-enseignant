import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { annuaireInterlocuteurs } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Annuaire « À / Cc / Cci » : interlocuteurs autorisés de l'acteur connecté. */
export async function GET(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const q = new URL(request.url).searchParams.get("q");
    return json(await annuaireInterlocuteurs(acteur, q));
  } catch (error) {
    return reponseErreur(error);
  }
}
