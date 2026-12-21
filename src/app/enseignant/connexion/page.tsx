import { redirect } from "next/navigation";

// Ancienne route de connexion enseignant : redirige vers le portail unique.
export default function TeacherLoginPage() {
  redirect("/connexion");
}
