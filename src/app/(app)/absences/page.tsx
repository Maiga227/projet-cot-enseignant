import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { AbsencesView } from "./absences-view";

export const dynamic = "force-dynamic";

export default async function AbsencesPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const absences = await adapter.getAbsences(student.id, year);
  const convocation = await adapter.getConvocation(student.id);

  return (
    <AbsencesView
      studentId={student.id}
      program={student.program}
      year={year}
      semester="S3"
      absences={absences}
      convocation={convocation}
    />
  );
}