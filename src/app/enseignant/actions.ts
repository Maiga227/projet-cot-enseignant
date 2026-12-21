"use server";

import { redirect } from "next/navigation";
import { revokeCurrentTeacherSession } from "@/lib/teacher-session";

// La connexion enseignant passe désormais par le portail unique /connexion.
export async function logoutTeacherAction() {
  await revokeCurrentTeacherSession();
  redirect("/connexion");
}
