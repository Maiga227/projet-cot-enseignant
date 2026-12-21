import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const SESSION_COOKIE = "schoolapp_student";

/**
 * Détermine si le cookie de session doit être marqué « Secure ».
 * En HTTP (réseau local, téléphone), un cookie Secure n'est jamais renvoyé
 * par le navigateur : la session serait perdue à chaque navigation.
 * On se base sur le protocole de la requête (ou sur COOKIE_SECURE).
 */
export async function isSecureRequest(): Promise<boolean> {
  if (process.env.COOKIE_SECURE === "false") return false;
  if (process.env.COOKIE_SECURE === "true") return true;
  let host = "";
  let proto = "";
  try {
    const h = await headers();
    host = h.get("host") ?? "";
    proto = (h.get("x-forwarded-proto") ?? "").toLowerCase();
  } catch {
    // headers() indisponible hors contexte de requête
  }
  if (proto === "https") return true;
  if (proto === "http") return false;
  const hostname = host.split(":")[0].toLowerCase();
  const isLocal =
    hostname === "localhost" ||
    hostname === "127.0.0.1" ||
    hostname.startsWith("192.168.") ||
    hostname.startsWith("10.") ||
    /^172\.(1[6-9]|2\d|3[01])\./.test(hostname);
  if (isLocal) return false;
  return process.env.NODE_ENV === "production";
}

export async function getStudentId(): Promise<string | null> {
  const store = await cookies();
  return store.get(SESSION_COOKIE)?.value ?? null;
}

export async function getCurrentStudent() {
  const id = await getStudentId();
  if (!id) return null;
  return db.student.findUnique({ where: { id } });
}

export async function requireStudent() {
  const student = await getCurrentStudent();
  if (!student) redirect("/connexion");
  return student;
}
