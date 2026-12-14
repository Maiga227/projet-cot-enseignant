import { redirect } from "next/navigation";
import { getStudentId } from "@/lib/session";

export default async function Home() {
  const id = await getStudentId();
  redirect(id ? "/tableau-de-bord" : "/connexion");
}
