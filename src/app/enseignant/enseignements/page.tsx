import Link from "next/link";
import { requireTeacher } from "@/lib/teacher-session";
import { getTeacherAdapter } from "@/lib/teacher-adapter";
import { TableScroller } from "@/components/table-scroller";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherAssignmentsPage() {
  const teacher = await requireTeacher();
  const adapter = getTeacherAdapter();
  const assignments = await adapter.getMyAssignments(teacher.id);

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-4 sm:px-6">
          <p className="eyebrow">Espace enseignant</p>
          <h1 className="page-title mt-1 text-xl font-bold">Mes enseignements</h1>
          <p className="muted mt-1 text-sm">Affectations actives attribuées à votre compte.</p>
        </header>
        <div className="page-scroll flex flex-col">
          <TableScroller
            cols={["14%", "34%", "20%", "12%", "20%"]}
            className="flex-1"
            ariaLabel="Liste de mes affectations pédagogiques"
            tableClassName="notes-table"
            tableStyle={{ width: "100%", tableLayout: "fixed" }}
            head={<tr><th>Modalité</th><th style={{textAlign:"left"}}>Matière</th><th>Groupe</th><th>Étud.</th><th>Action</th></tr>}
          >
            {assignments.length === 0 ? (
              <tr><td colSpan={5} style={{textAlign:"left",whiteSpace:"normal",padding:"16px"}}>Aucune affectation active n’est disponible pour votre compte dans cet environnement.</td></tr>
            ) : assignments.map((item) => (
              <tr key={item.id}>
                <td><span className="badge badge-grey">{item.modality}</span></td>
                <td className="col-module" style={{textAlign:"left",whiteSpace:"normal",overflowWrap:"break-word"}}><span className="block font-semibold">{item.course.title}</span><span className="mt-1 block text-xs text-[#68798b]">{item.course.code} · {item.responsibility.replaceAll("_", " ")}</span></td>
                <td style={{whiteSpace:"normal",overflowWrap:"break-word"}}>{item.groupCode}</td>
                <td className="num">{item.studentCount}</td>
                <td><Link href={`/enseignant/enseignements/${item.id}`} className="inline-flex min-h-9 items-center justify-center rounded-md px-2 text-xs font-semibold text-[var(--brand)] underline underline-offset-2">Ouvrir</Link></td>
              </tr>
            ))}
          </TableScroller>
        </div>
        <footer className="page-foot flex flex-wrap items-center justify-between gap-2 border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 sm:px-6">
          <p className="foot-note text-xs text-[#6b7b8c]">Données fictives de développement · Périmètre issu des affectations.</p>
          <p className="text-xs font-semibold tabular-nums text-[#536579]">{assignments.length} affectation(s)</p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
