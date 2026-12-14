import { requireStudent } from "@/lib/session";
import { getAllNotifications, getNotificationsPage } from "@/lib/notifications";
import { NotificationsView } from "./notifications-view";

export const dynamic = "force-dynamic";

/**
 * Écran Notifications (étape 4) : en-tête fixe, liste native, bas fixe.
 * La première page (30) part dans le rendu ; la suite arrive par curseur
 * au défilement. Les compteurs viennent de la liste chargée.
 */
export default async function NotificationsPage() {
  const student = await requireStudent();
  const [page, all] = await Promise.all([
    getNotificationsPage(student.id),
    getAllNotifications(student.id),
  ]);
  return <NotificationsView initial={all} initialNextCursor={page.nextCursor} />;
}
