import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { markAllReadAction } from "@/app/actions";
import { formatDate } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function NotificationsPage() {
  const student = await requireStudent();
  const notifications = await db.notification.findMany({
    where: { studentId: student.id },
    orderBy: { createdAt: "desc" },
  });
  const unread = notifications.filter((n) => !n.readAt).length;

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-semibold">Notifications</h1>
          <p className="mt-1 text-sm text-slate-600">
            {unread > 0 ? `${unread} non lue(s)` : "Tout est lu"}
          </p>
        </div>
        {unread > 0 && (
          <form action={markAllReadAction}>
            <input type="hidden" name="studentId" value={student.id} />
            <button className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50">
              Tout marquer comme lu
            </button>
          </form>
        )}
      </div>

      <ul className="space-y-3">
        {notifications.length === 0 && (
          <li className="rounded-2xl border border-slate-200 bg-white p-6 text-sm text-slate-500">
            Aucune notification.
          </li>
        )}
        {notifications.map((n) => (
          <li
            key={n.id}
            className={`rounded-2xl border bg-white p-5 ${
              n.readAt ? "border-slate-200" : "border-border-[#cfe0f0]"
            }`}
          >
            <div className="flex items-start justify-between gap-3">
              <p className="text-sm font-medium text-slate-900">{n.title}</p>
              {!n.readAt && (
                <span className="mt-1 h-2 w-2 shrink-0 rounded-full bg-[var(--brand)]" />
              )}
            </div>
            <p className="mt-1 text-sm text-slate-600">{n.body}</p>
            <p className="mt-2 text-[11px] text-slate-400">{formatDate(n.createdAt)}</p>
          </li>
        ))}
      </ul>
    </div>
  );
}
