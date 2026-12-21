import { redirect } from "next/navigation";
import { getStudentId } from "@/lib/session";
import { getCurrentTeacher } from "@/lib/teacher-session";

export default async function Home() {
  const teacher = await getCurrentTeacher();
  if (teacher) redirect("/enseignant");
  const id = await getStudentId();
  redirect(id ? "/tableau-de-bord" : "/connexion");
}
