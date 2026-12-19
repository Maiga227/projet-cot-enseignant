import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { repondreFil } from "@/features/encadrement/server/mail-service";
import { cleIdempotence, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Répondre, répondre à tous ou transférer : { mode, a, cc, cci, corps_html, pieces_jointes }. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const fil = await repondreFil(acteur, id, body, cleIdempotence(request));
    return json(fil, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
