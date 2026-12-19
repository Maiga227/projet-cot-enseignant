import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { getConversation, sendMessage } from "@/features/encadrement/server/messaging-service";
import { cleIdempotence, json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Historique paginé, du plus récent vers le plus ancien (?avant=&limite=30). */
export async function GET(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const p = new URL(request.url).searchParams;
    const limite = Number(p.get("limite") ?? "30");
    const detail = await getConversation(acteur, id, {
      avant: p.get("avant"),
      limite: Number.isFinite(limite) ? limite : 30,
    });
    return json({ donnees: detail.messages.slice().reverse(), pagination: detail.pagination });
  } catch (error) {
    return reponseErreur(error);
  }
}

/** Envoie un message ({ texte, pieces_jointes }, en-tête Idempotency-Key). */
export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const acteur = await acteurConnecte();
    const { id } = await params;
    const body = await lireCorps(request);
    const message = await sendMessage(acteur, id, body, cleIdempotence(request));
    return json(message, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
