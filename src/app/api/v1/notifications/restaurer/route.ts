import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import { restoreTeacherNotificationsRead } from "@/features/encadrement/server/notifications";
import { json, lireCorps, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Annule un « tout marquer comme lu » : remet non lues les notifications données. */
export async function POST(request: Request) {
  try {
    const teacher = await enseignantConnecte();
    const body = await lireCorps(request);
    const ids = Array.isArray(body.ids) ? body.ids.filter((x): x is string => typeof x === "string") : [];
    const unread = await restoreTeacherNotificationsRead(teacher.id, ids);
    return json({ unread });
  } catch (error) {
    return reponseErreur(error);
  }
}
