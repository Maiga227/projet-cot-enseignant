import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { agirSurFil } from "@/features/encadrement/server/mail-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Mettre à la corbeille (défaut) ou restaurer : { restaurer: boolean }. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const action = body.restaurer === true ? "restaurer" : "corbeille";
    return json(await agirSurFil(acteur, id, action));
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Suppression définitive (uniquement depuis la corbeille). */
export async function DELETE(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    return json(await agirSurFil(acteur, id, "supprimer"));
  } catch (error) {
    return reponseErreur(error);
  }
}
