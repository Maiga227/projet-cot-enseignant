import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { getConversation } from "@/features/encadrement/server/messaging-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Métadonnées + derniers messages (historique paginé par ?avant=&limite=). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const p = new URL(request.url).searchParams;
    const limite = Number(p.get("limite") ?? "30");
    const data = await getConversation(acteur, id, {
      avant: p.get("avant"),
      limite: Number.isFinite(limite) ? limite : 30,
    });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
