import Link from "next/link";
import { notFound } from "next/navigation";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherAdapter } from "@/lib/teacher-adapter";
import { TableScroller } from "@/components/table-scroller";
import { TeacherAppShell } from "../../teacher-app-shell";

export const dynamic = "force-dynamic";

type PageProps = { params: Promise<{ assignmentId: string }> };

export default async function TeacherAssignmentGroupPage({ params }: PageProps) {
  const teacher = await requireTeacher();
  const { assignmentId } = await params;
  const adapter = getTeacherAdapter();
  const result = await adapter.getStudentsForAssignment(teacher.id, assignmentId);
  if (!result) notFound();
  const { assignment, students } = result;

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-4 sm:px-6">
          <Link href="/enseignant/enseignements" className="text-xs font-semibold text-[var(--brand)] underline underline-offset-2">← Mes enseignements</Link>
          <p className="eyebrow mt-3">Groupe pédagogique affecté</p>
          <h1 className="page-title mt-1 text-xl font-bold">{assignment.course.title}</h1>
          <p className="muted mt-1 text-sm">{assignment.course.code} · {assignment.groupCode} · {assignment.modality} · {assignment.academicYear} / {assignment.semester}</p>
        </header>
        <div className="page-scroll flex flex-col">
          <TableScroller
            cols={["22%", "38%", "25%", "15%"]}
            className="flex-1"
            ariaLabel="Étudiants du groupe affecté"
            tableClassName="notes-table"
            tableStyle={{ width: "100%", tableLayout: "fixed" }}
            head={<tr><th>Matricule</th><th>Nom et prénom</th><th>Formation</th><th>Niveau</th></tr>}
          >
            {students.length === 0 ? (
              <tr><td colSpan={4} style={{textAlign:"left",whiteSpace:"normal",padding:"16px"}}>Aucun étudiant inscrit dans ce groupe de démonstration.</td></tr>
            ) : students.map((student) => (
              <tr key={student.id}>
                <td className="num" style={{whiteSpace:"normal",overflowWrap:"anywhere"}}>{student.studentNumber}</td>
                <td className="col-module" style={{whiteSpace:"normal",overflowWrap:"break-word"}}>{student.lastName} {student.firstName}</td>
                <td className="col-module" style={{whiteSpace:"normal",overflowWrap:"break-word"}}>{student.program}</td>
                <td className="col-module" style={{whiteSpace:"normal",overflowWrap:"break-word"}}>{student.level}</td>
              </tr>
            ))}
          </TableScroller>
        </div>
        <footer className="page-foot flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 sm:px-6">
          <p className="foot-note text-xs text-[#6b7b8c]">Liste filtrée côté serveur selon votre session, l’affectation et la permission STUDENT_LIST_READ.</p>
          <p className="text-xs font-semibold tabular-nums text-[#536579]">{students.length} étudiant(s)</p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
