"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { getCurrentStudent, SESSION_COOKIE } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
import { adapter, type CourseStats } from "@/lib/adapter";
import { cached } from "@/lib/cache";
import {
  getStudentAnnouncements,
  markAllAnnouncementsRead,
  markAnnouncementRead,
} from "@/lib/announcements";
import type { LoginState } from "@/lib/login-state";

/** Limitation simple des tentatives : 5 essais, puis 60 s d'attente. */
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;

export async function loginAction(
  _prev: LoginState,
  formData: FormData,
): Promise<LoginState> {
  const identifiant = String(formData.get("identifiant") ?? "").trim();
  const motDePasse = String(formData.get("motDePasse") ?? "");
  const remember = formData.get("remember") === "on";

  if (!identifiant) {
    return { error: "Saisissez votre email institutionnel ou votre code Apogée.", field: "identifiant" };
  }
  if (!motDePasse) {
    return { error: "Saisissez votre mot de passe.", field: "motDePasse" };
  }
  const key = identifiant.toLowerCase();
  const now = Date.now();
  const record = attempts.get(key);
  if (record && record.until > now) {
    const seconds = Math.ceil((record.until - now) / 1000);
    return {
      error: `Trop de tentatives. Réessayez dans ${seconds} seconde${seconds > 1 ? "s" : ""}.`,
      field: null,
    };
  }

  const student = await db.student.findFirst({
    where: {
      OR: [{ email: key }, { studentNumber: identifiant }],
    },
  });

  const valid = student ? verifyPassword(motDePasse, student.passwordHash) : false;

  if (!student || !valid) {
    const count = (record && record.until <= now ? 0 : record?.count ?? 0) + 1;
    attempts.set(key, {
      count,
      until: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0,
    });
    return { error: "Identifiant ou mot de passe incorrect.", field: null };
  }

  if (student.enrollmentStatus !== "INSCRIT") {
    return {
      error: "Votre compte est en attente de validation par la scolarité. Contactez le service des inscriptions.",
      field: null,
    };
  }

  attempts.delete(key);

  const store = await cookies();
  store.set(SESSION_COOKIE, student.id, {
    httpOnly: true,
    sameSite: "lax",
    secure: process.env.NODE_ENV === "production",
    path: "/",
    maxAge: remember ? 60 * 60 * 24 * 30 : 60 * 60 * 8,
  });
  redirect("/tableau-de-bord");
}

export async function logoutAction() {
  const store = await cookies();
  store.delete(SESSION_COOKIE);
  redirect("/connexion");
}

export async function requestDocumentAction(
  formData: FormData
): Promise<{
  success: boolean;
  request?: {
    id: string;
    reference: string | null;
    type: string;
    period: string;
    status: string;
    serialNumber: string | null;
    createdAt: string;
  };
  error?: string;
}> {
  const studentId = String(formData.get("studentId") ?? "");
  const type = String(formData.get("type") ?? "");
  const period = String(formData.get("period") ?? "");

  const allowed = [
    "RELEVE_NOTES",
    "ATTESTATION_INSCRIPTION",
    "ATTESTATION_SCOLARITE",
    "CONVENTION_STAGE",
  ];
  if (!studentId || !allowed.includes(type) || !period) {
    return { success: false, error: "La demande est incomplète. Vérifiez le type et la période." };
  }

  const student = await db.student.findUnique({ where: { id: studentId } });
  if (!student) return { success: false, error: "Session expirée. Reconnectez-vous." };

  // Eviter les doublons : si une demande identique est deja en attente,
  // on n'en cree pas une nouvelle.
  const existing = await db.documentRequest.findFirst({
    where: { studentId, type, period, status: "EN_ATTENTE" },
  });
  if (existing) {
    return {
      success: false,
      error: "Une demande est déjà en attente pour ce document et cette période.",
    };
  }

  // Une attestation d'inscription est generee automatiquement
  // pour un etudiant inscrit. Les autres demandes passent par la scolarite.
  const auto = type === "ATTESTATION_INSCRIPTION" && student.enrollmentStatus === "INSCRIT";
  const serial = `SA-${new Date().getFullYear()}-${Math.floor(100000 + Math.random() * 900000)}`;

  // Reference unique de type DOC-xxx.
  let reference = `DOC-${100 + Math.floor(Math.random() * 900)}`;
  for (let i = 0; i < 5; i++) {
    const clash = await db.documentRequest.findUnique({ where: { reference } });
    if (!clash) break;
    reference = `DOC-${100 + Math.floor(Math.random() * 900)}`;
  }

  const created = await db.documentRequest.create({
    data: {
      reference,
      studentId,
      type,
      period,
      status: auto ? "DISPONIBLE" : "EN_ATTENTE",
      serialNumber: auto ? serial : null,
      processedAt: auto ? new Date() : null,
    },
  });

  await createNotification({
    studentId,
    type: "DOCUMENT",
    title: auto ? "Document prêt" : "Demande enregistrée",
    body: auto
      ? "Votre document est disponible au téléchargement."
      : "Votre demande a été transmise à la scolarité.",
    link: "/documents",
  });

  revalidatePath("/documents");
  revalidatePath("/notifications");

  return {
    success: true,
    request: {
      id: created.id,
      reference: created.reference,
      type: created.type,
      period: created.period,
      status: created.status,
      serialNumber: created.serialNumber,
      createdAt: created.createdAt.toISOString(),
    },
  };
}

/**
 * Statistiques de promotion : calculées une fois par (année, semestre, matière)
 * et chargées seulement au tap sur une cellule.
 */
export async function courseStatsAction(
  year: string,
  semester: string,
  courseCode: string,
): Promise<{ success: boolean; stats?: CourseStats }> {
  const student = await getCurrentStudent();
  if (!student) return { success: false };
  if (!/^[\w/\-]{1,12}$/.test(year) || !/^S\d{1,2}$/.test(semester) || !/^[A-Za-z0-9\-]{1,16}$/.test(courseCode)) {
    return { success: false };
  }
  const stats = await cached(`stats:${student.id}:${year}:${semester}:${courseCode}`, 5 * 60_000, () =>
    adapter.getCourseStats(student.id, year, semester, courseCode),
  );
  return { success: true, stats };
}

/** Clés d'idempotence déjà traitées (par instance de serveur). */
const justifieSent = new Set<string>();

export async function justifyAbsenceAction(formData: FormData) {
  const studentId = String(formData.get("studentId") ?? "");
  const absenceId = String(formData.get("absenceId") ?? "");
  const motif = String(formData.get("motif") ?? "").trim();
  const comment = String(formData.get("comment") ?? "").trim();
  const session = await getCurrentStudent();
  if (!studentId || !absenceId || !session || session.id !== studentId) {
    return { success: false, error: "Absence introuvable." };
  }
  const absence = await db.absence.findUnique({ where: { id: absenceId } });
  if (!absence || absence.studentId !== studentId) {
    return { success: false, error: "Absence introuvable." };
  }
  // Pièces jointes : liste blanche de formats, 10 Mo max, 5 fichiers max.
  const ALLOWED_EXT = ["png", "jpg", "jpeg", "webp", "heic", "heif", "pdf", "doc", "docx", "odt"];
  const MAX_FILES = 5;
  const MAX_BYTES = 10 * 1024 * 1024;
  const entries = formData.getAll("files").filter((f): f is File => f instanceof File && f.size > 0);
  if (entries.length > MAX_FILES) {
    return { success: false, error: `Maximum ${MAX_FILES} fichiers.` };
  }
  for (const f of entries) {
    const ext = f.name.toLowerCase().split(".").pop() ?? "";
    if (!ALLOWED_EXT.includes(ext)) {
      return { success: false, error: `Format non accepté : ${f.name}` };
    }
    if (f.size > MAX_BYTES) {
      return { success: false, error: `Fichier trop lourd : ${f.name}` };
    }
  }

  // Idempotence : une même demande envoyée deux fois ne crée qu'un envoi.
  const idempotencyKey = String(formData.get("idempotencyKey") ?? "");
  const guardKey = idempotencyKey ? `justifie:${studentId}:${idempotencyKey}` : null;
  if (guardKey && justifieSent.has(guardKey)) {
    return { success: true, files: entries.length };
  }

  await db.absence.update({
    where: { id: absenceId },
    data: {
      pending: true,
      justified: false,
      reason: motif ? (comment ? `${motif} — ${comment}` : motif) : comment || absence.reason,
    },
  });
  await createNotification({
    studentId,
    type: "ABSENCE",
    title: "Justificatif déposé",
    body: `Votre justificatif pour l'absence du ${absence.date.toLocaleDateString("fr-FR")} a été transmis à la scolarité.${
      entries.length > 0
        ? ` Pièces jointes : ${entries.map((f) => f.name).join(", ")}.`
        : ""
    }`,
    link: "/absences",
  });
  if (guardKey) justifieSent.add(guardKey);
  revalidatePath("/absences");
  revalidatePath("/notifications");
  return { success: true, files: entries.length };
}

export async function markAllReadAction(formData: FormData) {
  const studentId = String(formData.get("studentId") ?? "");
  if (!studentId) redirect("/connexion");
  await db.notification.updateMany({
    where: { studentId, readAt: null },
    data: { readAt: new Date() },
  });
  revalidatePath("/notifications");
  revalidatePath("/tableau-de-bord");
}

// ---------------------------------------------------------------------------
// Notifications (étape 4) : actions de l'écran « Notifications ».
// Le compteur dénormalisé est tenu par src/lib/notifications.ts.
// ---------------------------------------------------------------------------

import {
  createNotification,
  markAllNotificationsRead,
  markNotificationRead,
  restoreNotificationsRead,
  type NotificationType,
} from "@/lib/notifications";

/** Charge la page suivante de notifications (curseur), pour le défilement. */
export async function loadNotificationsPageAction(cursorId: string | null) {
  const student = await getCurrentStudent();
  if (!student) return { success: false as const, items: [], nextCursor: null as string | null };
  const { getNotificationsPage } = await import("@/lib/notifications");
  const page = await getNotificationsPage(student.id, cursorId);
  return { success: true as const, items: page.items, nextCursor: page.nextCursor };
}

/** Marque UNE notification comme lue (tap sur une ligne). Idempotent. */
export async function markNotificationReadAction(notificationId: string) {
  const student = await getCurrentStudent();
  if (!student) return { success: false, unread: 0 };
  const unread = await markNotificationRead(student.id, notificationId);
  revalidatePath("/notifications");
  return { success: true, unread };
}

/**
 * « Tout marquer comme lu » (bas de page). Retourne les ids touchés pour que
 * le toast puisse annuler pendant 6 s.
 */
export async function markAllNotificationsReadAction() {
  const student = await getCurrentStudent();
  if (!student) return { success: false, ids: [] as string[], unread: 0 };
  const res = await markAllNotificationsRead(student.id);
  revalidatePath("/notifications");
  revalidatePath("/tableau-de-bord");
  return { success: true, ids: res.ids, unread: res.unread };
}

/** Annulation du toast : remet non lues les notifications du lot. */
export async function undoMarkAllReadAction(ids: string[]) {
  const student = await getCurrentStudent();
  if (!student) return { success: false, unread: 0 };
  const unread = await restoreNotificationsRead(student.id, ids);
  revalidatePath("/notifications");
  revalidatePath("/tableau-de-bord");
  return { success: true, unread };
}

/**
 * Crée une notification typée (événements 4.6). Idempotent par dedupeKey.
 * Le lien profond est validé dans createNotification (liste blanche).
 */
export async function createNotificationAction(input: {
  type: NotificationType;
  title: string;
  body: string;
  link?: string | null;
  targetWeek?: string | null;
  targetSemester?: string | null;
  important?: boolean;
  dedupeKey?: string | null;
}) {
  const student = await getCurrentStudent();
  if (!student) return { success: false };
  const created = await createNotification({ ...input, studentId: student.id });
  if (created) revalidatePath("/notifications");
  return { success: true, created };
}

/** Marque une annonce comme lue (ouverture) : écriture légère, idempotente. */
export async function markAnnouncementReadAction(announcementId: string) {
  const student = await getCurrentStudent();
  if (!student) return { success: false };
  const ok = await markAnnouncementRead(student, announcementId);
  if (ok) revalidatePath("/annonces");
  return { success: ok };
}

/** Marque toutes les annonces ciblées de l'étudiant comme lues. */
export async function markAllAnnouncementsReadAction() {
  const student = await getCurrentStudent();
  if (!student) return { success: false };
  await markAllAnnouncementsRead(student);
  revalidatePath("/annonces");
  const items = await getStudentAnnouncements(student);
  return { success: true, unread: items.filter((a) => !a.read).length };
}
