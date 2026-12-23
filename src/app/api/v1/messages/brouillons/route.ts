import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { listerBrouillons, scopeBrouillon } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Liste des brouillons actifs avec le drapeau `vide` et les compteurs. */
export async function GET() {
  try {
    const acteur = await acteurConnecte();
    return json(await listerBrouillons(scopeBrouillon(acteur)));
  } catch (error) {
    return reponseErreur(error);
  }
}
