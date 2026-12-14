import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { db } from "@/lib/db";
import { ABSENCES_RULES } from "@/lib/absences-rules";
import { SanctionsView } from "./sanctions-view";

export const dynamic = "force-dynamic";

export default async function SanctionsPage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const absences = await adapter.getAbsences(student.id, year);
  const nonJustified = absences.filter((a) => a.status === "NON_JUSTIFIEE").length;
  const threshold = ABSENCES_RULES.disciplineThreshold;

  if (nonJustified >= threshold) {
    const existing = await db.convocation.findFirst({
      where: { studentId: student.id, autoFromAbsences: true },
    });
    if (!existing) {
      const date = new Date();
      date.setUTCDate(date.getUTCDate() + 7);
      date.setUTCHours(10, 0, 0, 0);
      const deadline = new Date(date);
      deadline.setUTCDate(deadline.getUTCDate() - 2);
      await db.convocation.create({
        data: {
          studentId: student.id,
          date,
          location: "Salle du conseil, bloc A",
          object: "Conseil de discipline",
          reference: `CONV-${100 + Math.floor(Math.random() * 900)}`,
          status: "Programmée",
          origin: `seuil d'absences atteint (${nonJustified} / ${threshold})`,
          convenedBy: "Scolarité",
          notifiedAt: new Date(),
          deadline,
          autoFromAbsences: true,
        },
      });
      await db.notification.create({
        data: {
          studentId: student.id,
          title: "Convocation créée",
          body: "Vous êtes convoqué(e) au conseil de discipline.",
        },
      });
    }
  }

  const convocations = await adapter.getConvocations(student.id);
  const sanctions = await adapter.getSanctions(student.id);

  return (
    <SanctionsView
      studentId={student.id}
      program={student.program}
      year={year}
      semester="S3"
      convocations={convocations}
      sanctions={sanctions}
    />
  );
}
