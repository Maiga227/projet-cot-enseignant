import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { listJalons } from "@/features/encadrement/server/encadrement-service";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const teacher = await enseignantConnecte();
    const { id } = await params;
    const jalons = await listJalons(teacher.id, id);
    return json({ donnees: jalons });
  } catch (error) {
    return reponseErreur(error);
  }
}
