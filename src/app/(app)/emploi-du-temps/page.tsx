import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { EmploiDuTempsView } from "./emploi-du-temps-view";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const student = await requireStudent();
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const slots = await adapter.getSchedule(student.id, year);

  return (
    <EmploiDuTempsView
      program={student.program}
      year={year}
      semester="S3"
      slots={slots}
    />
  );
}