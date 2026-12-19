import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { getSallesDisponibles } from "@/features/encadrement/server/encadrement-service";
import { erreurJson, json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const p = new URL(request.url).searchParams;
    const date = p.get("date") ?? "";
    const debut = p.get("debut") ?? "";
    const fin = p.get("fin") ?? "";
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date) || !/^\d{2}:\d{2}$/.test(debut) || !/^\d{2}:\d{2}$/.test(fin)) {
      return erreurJson(422, "VALIDATION", "Paramètres date, debut et fin requis.");
    }
    const data = await getSallesDisponibles(teacher.id, date, debut, fin);
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
