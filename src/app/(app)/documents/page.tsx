import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { toDocumentRow } from "@/lib/documents";
import { DocumentsView } from "./documents-view";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const grades = await adapter.getGrades(student.id, year);
  const semesters = [...new Set(grades.map((g) => g.semester))].sort();
  const semester = semesters[0] ?? "S3";

  // Une seule requête (pas de N+1), tri par demande la plus récente.
  const requests = await db.documentRequest.findMany({
    where: { studentId: student.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DocumentsView
      program={student.program}
      year={year}
      semester={semester}
      years={years}
      semesters={semesters}
      initialRows={requests.map(toDocumentRow)}
    />
  );
}
