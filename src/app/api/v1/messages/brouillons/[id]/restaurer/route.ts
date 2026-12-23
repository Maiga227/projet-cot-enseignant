import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { restaurerBrouillon, scopeBrouillon } from "@/features/encadrement/server/mail-service";
import { reponseErreur, reponseVide } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

type Params = { params: Promise<{ id: string }> };

/** Annule la suppression d'un brouillon dans les 10 secondes (410 ensuite). */
export async function POST(_request: Request, { params }: Params) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    await restaurerBrouillon(scopeBrouillon(acteur), id);
    return reponseVide();
  } catch (error) {
    return reponseErreur(error);
  }
}
