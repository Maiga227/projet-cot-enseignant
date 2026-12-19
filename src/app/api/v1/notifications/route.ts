import { enseignantConnecte } from "@/features/encadrement/server/auth-route";
import {
  getTeacherNotificationTotals,
  listTeacherNotifications,
} from "@/features/encadrement/server/notifications";
import { json, reponseErreur } from "@/features/encadrement/server/http";

export const dynamic = "force-dynamic";

/** Notifications de l'enseignant connecté (cloche). */
export async function GET() {
  try {
    const teacher = await enseignantConnecte();
    const [donnees, totaux] = await Promise.all([
      listTeacherNotifications(teacher.id),
      getTeacherNotificationTotals(teacher.id),
    ]);
    return json({
      donnees,
      pagination: { total: totaux.total, non_lues: totaux.unread },
    });
  } catch (error) {
    return reponseErreur(error);
  }
}
