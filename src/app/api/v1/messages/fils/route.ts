import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { listThreads } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Liste des fils : dossier, libelle, filtre=non_lus, q, encadrement, curseur, limite. */
export async function GET(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const p = new URL(request.url).searchParams;
    const limite = Number(p.get("limite") ?? "30");
    const data = await listThreads(acteur, {
      dossier: p.get("dossier"),
      libelle: p.get("libelle"),
      filtre: p.get("filtre"),
      q: p.get("q"),
      encadrement: p.get("encadrement"),
      correspondant: p.get("correspondant"),
      curseur: p.get("curseur"),
      limite: Number.isFinite(limite) ? limite : 30,
    });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
