import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { signalerIncident } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const student = await doctorantConnecteApi();
    const { id } = await params;
    const body = await lireCorps(request);
    const texte = typeof body.texte === "string" ? body.texte : "";
    const pieceJointeId = typeof body.piece_jointe_id === "string" && body.piece_jointe_id.trim() ? body.piece_jointe_id.trim() : null;
    const incident = await signalerIncident(student, id, texte, pieceJointeId);
    return json(incident, 201);
  } catch (error) {
    return reponseErreur(error);
  }
}
