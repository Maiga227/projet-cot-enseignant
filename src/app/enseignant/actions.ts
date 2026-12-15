"use server";

import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { verifyPassword } from "@/lib/password";
import { createTeacherSession, revokeCurrentTeacherSession } from "@/lib/teacher-session";

export type TeacherLoginState = {
  error?: string;
  field?: "identifiant" | "motDePasse" | null;
};

// Limitation de tentatives locale au processus : protection de test, à remplacer
// par la limitation centralisée de la plateforme en environnement partagé.
const attempts = new Map<string, { count: number; until: number }>();
const MAX_ATTEMPTS = 5;
const LOCK_MS = 60_000;

export async function loginTeacherAction(
  _previous: TeacherLoginState,
  formData: FormData,
): Promise<TeacherLoginState> {
  const identifiant = String(formData.get("identifiant") ?? "").trim();
  const motDePasse = String(formData.get("motDePasse") ?? "");
  const remember = formData.get("remember") === "on";

  if (!identifiant) return { error: "Saisissez votre matricule ou votre adresse professionnelle.", field: "identifiant" };
  if (!motDePasse) return { error: "Saisissez votre mot de passe.", field: "motDePasse" };
  if (identifiant.length > 160 || motDePasse.length > 256) {
    return { error: "Identifiants invalides.", field: null };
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

  const teacher = await db.teacher.findFirst({
    where: {
      OR: [{ email: key }, { teacherNumber: identifiant.toUpperCase() }],
      profileDonnees: "UNIVERSITE_LMD",
      roleCode: "ENSEIGNANT",
      accountStatus: "ACTIF",
    },
    select: { id: true, passwordHash: true },
  });
  const valid = teacher ? verifyPassword(motDePasse, teacher.passwordHash) : false;

  if (!teacher || !valid) {
    const count = (record && record.until <= now ? 0 : record?.count ?? 0) + 1;
    attempts.set(key, { count, until: count >= MAX_ATTEMPTS ? now + LOCK_MS : 0 });
    return { error: "Identifiant ou mot de passe incorrect.", field: null };
  }

  attempts.delete(key);
  await createTeacherSession(teacher.id, remember);
  redirect("/enseignant");
}

export async function logoutTeacherAction() {
  await revokeCurrentTeacherSession();
  redirect("/enseignant/connexion");
}
