import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { markAllTeacherNotificationsRead } from "@/features/encadrement/server/notifications";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Tout marquer comme lu ; retourne les ids touchés (pour l'annulation). */
export async function POST() {
  try {
    const teacher = await enseignantConnecte();
    const res = await markAllTeacherNotificationsRead(teacher.id);
    return json(res);
  } catch (error) {
    return reponseErreur(error);
  }
}
