import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/session";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { estDoctorant } from "@/features/doctorant/server/moi";

export default async function Home() {
  const teacher = await getCurrentTeacher();
  if (teacher) redirect("/enseignant");
  const student = await getCurrentStudent();
  if (!student) redirect("/connexion");
  if (estDoctorant(student)) redirect("/doctorant");
  redirect("/tableau-de-bord");
}
