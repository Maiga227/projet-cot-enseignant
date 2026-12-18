import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { TeacherAppShell } from "../../teacher-app-shell";
import { DEMO_EVALUATIONS } from "../demo-data";
import { TeacherNoteSheet } from "../teacher-note-sheet";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ evaluationId: string }> };

export default async function TeacherNoteSheetPage({ params }: PageProps) {
  const teacher = await requireTeacher();
  const { evaluationId } = await params;
  const evaluation = DEMO_EVALUATIONS.find((e) => e.id === evaluationId);
  if (!evaluation) notFound();

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <TeacherNoteSheet evaluation={evaluation} />
      </section>
    </TeacherAppShell>
  );
}