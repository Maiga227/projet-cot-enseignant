import { json, reponseErreur } from "@/features/encadrement/server/http";
import { doctorantConnecteApi } from "@/features/doctorant/server/auth-route";
import { getSurveillancesMoi } from "@/features/doctorant/server/moi";

export const dynamic = "force-dynamic";

/** [CENTRAL] Surveillances affectées. */
export async function GET(request: Request) {
  try {
    const student = await doctorantConnecteApi();
    const p = new URL(request.url).searchParams;
    const du = p.get("du");
    const au = p.get("au");
    let donnees = await getSurveillancesMoi(student);
    if (du) donnees = donnees.filter((s) => s.date >= du);
    if (au) donnees = donnees.filter((s) => s.date <= au);
    return json({ donnees, pagination: { total: donnees.length, suivant: null } });
  } catch (error) {
    return reponseErreur(error);
  }
}
