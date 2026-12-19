import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { envoyerNouveau } from "@/features/encadrement/server/mail-service";
import { cleIdempotence, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Nouveau message (courrier) : { a, cc, cci, objet, corps_html, pieces_jointes }. */
export async function POST(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const body = await lireCorps(request);
    const fil = await envoyerNouveau(acteur, body, cleIdempotence(request));
    return json(fil, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
