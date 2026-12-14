import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { db } from "./db";

export const SESSION_COOKIE = "schoolapp_student";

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
