import { requireTeacher } from "@/lib/teacher-session";
import { EmploiDuTempsView } from "@/components/emploi-du-temps/emploi-du-temps-view";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";
export default async function TeacherSchedulePage() {
  const teacher = await requireTeacher();

  return (
    <TeacherAppShell teacher={teacher}>
      <EmploiDuTempsView
        variant="enseignant"
        apiBase="/api/v1/enseignant/emploi-du-temps"
        baseHref="/enseignant/emploi-du-temps"
        loginHref="/enseignant/connexion"
        footerText="U-Connect · Espace professionnel enseignant"
      />
    </TeacherAppShell>
  );
}
