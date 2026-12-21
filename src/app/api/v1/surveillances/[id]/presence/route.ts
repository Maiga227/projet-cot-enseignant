import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { enregistrerPresencesSurveillance, getPresencesSurveillance } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const student = await doctorantConnecteApi();
    const { id } = await params;
    return json(await getPresencesSurveillance(student, id));
  } catch (error) {
    return reponseErreur(error);
  }
}

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const student = await doctorantConnecteApi();
    const { id } = await params;
    const body = await lireCorps(request);
    const brut = body.presences;
    const presences: Record<string, "PRESENT" | "ABSENT"> = {};
    if (brut && typeof brut === "object" && !Array.isArray(brut)) {
      for (const [k, v] of Object.entries(brut as Record<string, unknown>)) {
        presences[k] = v === "ABSENT" ? "ABSENT" : "PRESENT";
      }
    }
    return json({ presences: await enregistrerPresencesSurveillance(student, id, presences) });
  } catch (error) {
    return reponseErreur(error);
  }
}
