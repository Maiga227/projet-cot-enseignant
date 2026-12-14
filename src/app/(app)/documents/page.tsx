import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { DocumentsView } from "./documents-view";

export const dynamic = "force-dynamic";

export default async function DocumentsPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const grades = await adapter.getGrades(student.id, year);
  const semester = grades[0]?.semester ?? "S3";

  const requests = await db.documentRequest.findMany({
    where: { studentId: student.id },
    orderBy: { createdAt: "desc" },
  });

  return (
    <DocumentsView
      studentId={student.id}
      program={student.program}
      semester={semester}
      year={year}
      initialRequests={requests.map((r) => ({
        id: r.id,
        reference: r.reference,
        type: r.type,
        period: r.period,
        status: r.status,
        serialNumber: r.serialNumber,
        createdAt: r.createdAt.toISOString(),
      }))}
    />
  );
}
