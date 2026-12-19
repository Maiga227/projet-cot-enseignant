import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { agirSurFil } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Marque le fil comme lu / non lu. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    return json(await agirSurFil(acteur, id, "non_lu"));
  } catch (error) {
    return reponseErreur(error);
  }
}
