import { requireStudent } from "@/lib/session";
import { getNotificationTotals, getNotificationsPage } from "@/lib/notifications";
import { NotificationsView } from "./notifications-view";

export const dynamic = "force-dynamic";

/**
 * Écran Notifications (étape 4) : en-tête fixe, liste native, bas fixe.
 * La première page (30) part dans le rendu ; la suite arrive par curseur
 * au défilement. Les totaux du sous-titre et de la barre du bas viennent
 * de la base (toutes les notifications), pas de la seule page chargée.
 */
export default async function NotificationsPage() {
  const student = await requireStudent();
  const [page, totals] = await Promise.all([
    getNotificationsPage(student.id),
    getNotificationTotals(student.id),
  ]);
  return (
    <NotificationsView
      initial={page.items}
      initialNextCursor={page.nextCursor}
      initialTotal={totals.total}
      initialUnreadTotal={totals.unread}
    />
  );
}
