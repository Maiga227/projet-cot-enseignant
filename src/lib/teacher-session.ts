import { createHash, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "@/lib/db";
import { isSecureRequest } from "@/lib/session";

export const TEACHER_SESSION_COOKIE = "uconnect_teacher_session";
const DEFAULT_SESSION_SECONDS = 60 * 60 * 8;
const REMEMBER_SESSION_SECONDS = 60 * 60 * 24 * 30;

function hashToken(token: string): string {
  return createHash("sha256").update(token).digest("hex");
}

/**
 * Session opaque de développement : le navigateur ne reçoit qu'un jeton
 * aléatoire HttpOnly ; seule son empreinte SHA-256 est stockée en base.
 * Le flux sera remplacé par l'authentification centrale/JWT documentée.
 */
export async function createTeacherSession(teacherId: string, remember: boolean) {
  const token = randomBytes(32).toString("base64url");
  const maxAge = remember ? REMEMBER_SESSION_SECONDS : DEFAULT_SESSION_SECONDS;
  const expiresAt = new Date(Date.now() + maxAge * 1000);

  await db.teacherSession.create({
    data: { teacherId, tokenHash: hashToken(token), expiresAt },
  });

  const store = await cookies();
  store.set(TEACHER_SESSION_COOKIE, token, {
    httpOnly: true,
    sameSite: "lax",
    secure: await isSecureRequest(),
    path: "/",
    maxAge,
  });
}

export async function getCurrentTeacher() {
  const store = await cookies();
  const token = store.get(TEACHER_SESSION_COOKIE)?.value;
  if (!token) return null;

  const session = await db.teacherSession.findUnique({
    where: { tokenHash: hashToken(token) },
    select: {
      expiresAt: true,
      revokedAt: true,
      teacher: {
        select: {
          id: true,
          teacherNumber: true,
          firstName: true,
          lastName: true,
          email: true,
          roleCode: true,
          gradeCode: true,
          accountStatus: true,
          profileDonnees: true,
          etablissement: true,
          faculte: true,
          departement: true,
          periode: true,
        },
      },
    },
  });

  if (!session || session.revokedAt || session.expiresAt.getTime() <= Date.now()) {
    return null;
  }
  if (session.teacher.accountStatus !== "ACTIF" || session.teacher.roleCode !== "ENSEIGNANT") {
    return null;
  }

  return session.teacher;
}

export async function requireTeacher() {
  const teacher = await getCurrentTeacher();
  if (!teacher) redirect("/connexion");
  return teacher;
}

export async function revokeCurrentTeacherSession() {
  const store = await cookies();
  const token = store.get(TEACHER_SESSION_COOKIE)?.value;
  if (token) {
    await db.teacherSession.updateMany({
      where: { tokenHash: hashToken(token), revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }
  store.delete(TEACHER_SESSION_COOKIE);
}
