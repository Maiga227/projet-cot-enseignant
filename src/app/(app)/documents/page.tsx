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

  // Années et semestres de l'étudiant en une seule requête (formulaire).
  const gradeRows = await db.grade.findMany({
    where: { studentId: student.id },
    select: { year: true, semester: true },
    distinct: ["year", "semester"],
  });
  const byYear = new Map<string, string[]>();
  for (const row of gradeRows) {
    const list = byYear.get(row.year) ?? [];
    if (!list.includes(row.semester)) list.push(row.semester);
    byYear.set(row.year, list);
  }
  const periods = [...byYear.entries()]
    .sort((a, b) => b[0].localeCompare(a[0]))
    .map(([y, sems]) => ({
      year: y,
      semesters: sems.sort(),
      finished: y !== year,
    }));

  const semesters = (byYear.get(year) ?? []).slice().sort();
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
      periods={periods}
      initialRows={requests.map(toDocumentRow)}
    />
  );
}
