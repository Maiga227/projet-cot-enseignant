"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { db } from "@/lib/db";
import { SESSION_COOKIE } from "@/lib/session";
import { verifyPassword } from "@/lib/password";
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

  await db.notification.create({
    data: {
      studentId,
      title: auto ? "Document prêt" : "Demande enregistrée",
      body: auto
        ? "Votre document est disponible au téléchargement."
        : "Votre demande a été transmise à la scolarité.",
    },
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

export async function justifyAbsenceAction(formData: FormData) {
  const studentId = String(formData.get("studentId") ?? "");
  const absenceId = String(formData.get("absenceId") ?? "");
  const motif = String(formData.get("motif") ?? "").trim();
  const comment = String(formData.get("comment") ?? "").trim();
  if (!studentId || !absenceId) {
    return { success: false, error: "Absence introuvable." };
  }
  const absence = await db.absence.findUnique({ where: { id: absenceId } });
  if (!absence || absence.studentId !== studentId) {
    return { success: false, error: "Absence introuvable." };
  }
  await db.absence.update({
    where: { id: absenceId },
    data: {
      pending: true,
      justified: false,
      reason: motif ? (comment ? `${motif} — ${comment}` : motif) : comment || absence.reason,
    },
  });
  await db.notification.create({
    data: {
      studentId,
      title: "Justificatif déposé",
      body: `Votre justificatif pour l'absence du ${absence.date.toLocaleDateString("fr-FR")} a été transmis à la scolarité.`,
    },
  });
  revalidatePath("/absences");
  revalidatePath("/notifications");
  return { success: true };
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
