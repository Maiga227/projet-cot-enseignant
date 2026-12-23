import { db } from "@/lib/db";
import { cached } from "@/lib/cache";
import type { TeacherNotificationType, TeacherNotificationView } from "../domain/types";

/**
 * Notifications de l'espace enseignant (cloche) : même modèle que côté
 * étudiant (compteur dénormalisé sur Teacher.unreadNotifs, liste paginée,
 * liens profonds validés par liste blanche, déduplication par dedupeKey).
 */

const TYPES: TeacherNotificationType[] = [
  "MESSAGE",
  "REUNION",
  "DOCUMENT",
  "JALON",
  "ENCADREMENT",
  "GENERAL",
];

function asType(value: string | null | undefined): TeacherNotificationType {
  return value && (TYPES as string[]).includes(value) ? (value as TeacherNotificationType) : "GENERAL";
}

const ALLOWED_LINKS: RegExp[] = [
  /^\/enseignant\/encadres$/,
  /^\/enseignant\/encadres\/[A-Za-z0-9_-]+$/,
  /^\/enseignant\/encadres\/[A-Za-z0-9_-]+\/documents$/,
  /^\/enseignant\/encadres\/[A-Za-z0-9_-]+\/reunions\/nouvelle$/,
  /^\/enseignant\/messages$/,
  /^\/enseignant\/messages\/[A-Za-z0-9_-]+$/,
  /^\/enseignant\/messages\/fil\/[A-Za-z0-9_-]+$/,
  /^\/enseignant\/notifications$/,
];

export function validateTeacherHref(raw: string | null | undefined): string | null {
  if (!raw) return null;
  const link = raw.trim();
  if (!link.startsWith("/")) return null;
  if (link.includes("//") || link.includes("..")) return null;
  return ALLOWED_LINKS.some((re) => re.test(link)) ? link : null;
}

function toView(n: {
  id: string;
  type: string;
  title: string;
  body: string;
  link: string | null;
  important: boolean;
  readAt: Date | null;
  createdAt: Date;
}): TeacherNotificationView {
  return {
    id: n.id,
    type: asType(n.type),
    title: n.title,
    body: n.body,
    href: validateTeacherHref(n.link),
    important: n.important,
    read: n.readAt !== null,
    createdAt: n.createdAt.toISOString(),
  };
}

export type CreateTeacherNotificationInput = {
  teacherId: string;
  type: TeacherNotificationType;
  title: string;
  body: string;
  link?: string | null;
  important?: boolean;
  dedupeKey?: string | null;
};

/** Crée une notification et incrémente le compteur dénormalisé (idempotent par dedupeKey). */
export async function createTeacherNotification(input: CreateTeacherNotificationInput): Promise<boolean> {
  const link = validateTeacherHref(input.link ?? null);
  try {
    await db.teacherNotification.create({
      data: {
        teacherId: input.teacherId,
        type: input.type,
        title: input.title,
        body: input.body,
        link,
        important: input.important ?? false,
        dedupeKey: input.dedupeKey ?? null,
      },
    });
  } catch {
    return false;
  }
  await db.teacher.update({
    where: { id: input.teacherId },
    data: { unreadNotifs: { increment: 1 } },
  });
  return true;
}

export async function getTeacherUnreadCount(teacherId: string): Promise<number> {
  const teacher = await db.teacher.findUnique({
    where: { id: teacherId },
    select: { unreadNotifs: true },
  });
  if (!teacher) return 0;
  return Math.max(0, teacher.unreadNotifs);
}

export async function getTeacherUnreadCountCached(teacherId: string): Promise<number> {
  return cached(`teacher-notif-unread:${teacherId}`, 5_000, () => getTeacherUnreadCount(teacherId));
}

export async function reconcileTeacherUnread(teacherId: string): Promise<number> {
  const [real, teacher] = await Promise.all([
    db.teacherNotification.count({ where: { teacherId, readAt: null } }),
    db.teacher.findUnique({ where: { id: teacherId }, select: { unreadNotifs: true } }),
  ]);
  if (!teacher) return real;
  if (teacher.unreadNotifs !== real) {
    await db.teacher.update({ where: { id: teacherId }, data: { unreadNotifs: real } });
  }
  return real;
}

export async function listTeacherNotifications(
  teacherId: string,
  take = 100,
): Promise<TeacherNotificationView[]> {
  const rows = await db.teacherNotification.findMany({
    where: { teacherId },
    orderBy: [{ createdAt: "desc" }, { id: "desc" }],
    take,
  });
  return rows.map(toView);
}

export async function getTeacherNotificationTotals(
  teacherId: string,
): Promise<{ total: number; unread: number }> {
  const [total, unread] = await Promise.all([
    db.teacherNotification.count({ where: { teacherId } }),
    db.teacherNotification.count({ where: { teacherId, readAt: null } }),
  ]);
  return { total, unread };
}

export async function markTeacherNotificationRead(teacherId: string, notificationId: string): Promise<number> {
  const res = await db.teacherNotification.updateMany({
    where: { id: notificationId, teacherId, readAt: null },
    data: { readAt: new Date() },
  });
  if (res.count > 0) {
    await db.teacher.update({
      where: { id: teacherId },
      data: { unreadNotifs: { decrement: 1 } },
    });
  }
  return reconcileTeacherUnread(teacherId);
}

export async function markAllTeacherNotificationsRead(
  teacherId: string,
): Promise<{ ids: string[]; unread: number }> {
  const unread = await db.teacherNotification.findMany({
    where: { teacherId, readAt: null },
    select: { id: true },
  });
  const ids = unread.map((n) => n.id);
  if (ids.length === 0) return { ids, unread: 0 };
  await db.teacherNotification.updateMany({
    where: { id: { in: ids }, teacherId },
    data: { readAt: new Date() },
  });
  await db.teacher.update({
    where: { id: teacherId },
    data: { unreadNotifs: { decrement: ids.length } },
  });
  return { ids, unread: await reconcileTeacherUnread(teacherId) };
}

export async function restoreTeacherNotificationsRead(teacherId: string, ids: string[]): Promise<number> {
  if (ids.length === 0) return reconcileTeacherUnread(teacherId);
  const res = await db.teacherNotification.updateMany({
    where: { id: { in: ids }, teacherId, readAt: { not: null } },
    data: { readAt: null },
  });
  if (res.count > 0) {
    await db.teacher.update({
      where: { id: teacherId },
      data: { unreadNotifs: { increment: res.count } },
    });
  }
  return reconcileTeacherUnread(teacherId);
}
