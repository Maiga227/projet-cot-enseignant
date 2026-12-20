import { acteurConnecte } from "@/features/encadrement/server/auth-route";
import { listCorrespondants } from "@/features/encadrement/server/mail-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Correspondants d'un dossier, regroupés avec dernier objet et non-lus (écran S6). */
export async function GET(request: Request) {
  try {
    const acteur = await acteurConnecte();
    const p = new URL(request.url).searchParams;
    const limite = Number(p.get("limite") ?? "100");
    const data = await listCorrespondants(acteur, {
      dossier: p.get("dossier"),
      libelle: p.get("libelle"),
      filtre: p.get("filtre"),
      q: p.get("q"),
      encadrement: p.get("encadrement"),
      curseur: p.get("curseur"),
      limite: Number.isFinite(limite) ? limite : 100,
    });
    return json(data);
  } catch (error) {
    return reponseErreur(error);
  }
}
