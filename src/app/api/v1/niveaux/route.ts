import { getNiveauxReferentiel } from "@/features/encadrement/server/encadrement-service";
import { json } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Référentiel des niveaux : libellés, libellé du sujet, jalons types. */
export async function GET() {
  return json({ donnees: getNiveauxReferentiel() });
}
