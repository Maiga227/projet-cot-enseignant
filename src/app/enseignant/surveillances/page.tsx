import { requireTeacher } from "@/lib/teacher-session";
import { getSurveillancesEnseignant } from "@/features/surveillances/server/surveillances";
import { SurveillancesListeView } from "@/features/surveillances/components/surveillances-ui";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherSurveillancesPage() {
  const teacher = await requireTeacher();
  const liste = await getSurveillancesEnseignant(teacher.id);
  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <SurveillancesListeView
          basePath="/enseignant/surveillances"
          titre="Surveillances"
          sousTitre={`${liste.length} session${liste.length > 1 ? "s" : ""} affectée${liste.length > 1 ? "s" : ""}`}
          liste={liste}
          texteVide="Aucune surveillance affectée."
        />
      </section>
    </TeacherAppShell>
  );
}
