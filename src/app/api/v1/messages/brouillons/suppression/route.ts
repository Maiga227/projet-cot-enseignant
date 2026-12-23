import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { scopeBrouillon, supprimerBrouillons } from "@/features/encadrement/server/mail-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Suppression groupée : { vides: true } ou { ids: [...] } → { supprimes }. */
export async function POST(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const body = await lireCorps(request);
    return json(await supprimerBrouillons(scopeBrouillon(acteur), body));
  } catch (error) {
    return reponseErreur(error);
  }
}
