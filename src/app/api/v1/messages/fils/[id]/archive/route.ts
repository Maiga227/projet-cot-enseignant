import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { agirSurFil } from "@/features/encadrement/server/mail-service";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Archiver (défaut) ou désarchiver : { archive: boolean }. */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const action = body.archive === false ? "desarchiver" : "archive";
    return json(await agirSurFil(acteur, id, action));
  } catch (error) {
    return reponseErreur(error);
  }
}
