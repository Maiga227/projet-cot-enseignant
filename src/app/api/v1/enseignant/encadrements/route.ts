import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { listEncadrements } from "@/features/encadrement/server/encadrement-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** S1 — Liste des encadrés de l'enseignant connecté (filtres niveau, q, statut, pagination). */
export async function GET(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const p = new URL(request.url).searchParams;
    const page = Number(p.get("page") ?? "1");
    const taille = Number(p.get("taille") ?? "20");
    const data = await listEncadrements(teacher.id, {
      niveau: p.get("niveau"),
      q: p.get("q"),
      statut: p.get("statut"),
      role: p.get("role"),
      page: Number.isFinite(page) ? page : 1,
      taille: Number.isFinite(taille) ? taille : 20,
    });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
