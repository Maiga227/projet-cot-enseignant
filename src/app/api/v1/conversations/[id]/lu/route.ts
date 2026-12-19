import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { markConversationRead } from "@/features/encadrement/server/messaging-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Marque la conversation comme lue jusqu'au dernier message. */
export async function POST(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const res = await markConversationRead(acteur, id);
    return json(res);
  } catch (error) {
    return reponseErreur(error);
  }
}
