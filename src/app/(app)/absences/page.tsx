import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { vocabulaire, enteteArgs } from "@/lib/vocabulaire";
import { structureEtudiant } from "@/lib/structure";
import { getBrand } from "@/lib/brand";

import { AbsencesView } from "./absences-view";

export const dynamic = "force-dynamic";

export default async function AbsencesPage() {
  const student = await requireStudent();
  const brand = await getBrand();
  const voc = vocabulaire(brand.profilEtablissement);
  const st = structureEtudiant({ program: student.program, level: student.level }, brand.profilEtablissement, brand.extra?.structure as never);
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const absences = await adapter.getAbsences(student.id, year);
  const convocation = await adapter.getConvocation(student.id);

  return (
    <AbsencesView
      studentId={student.id}
      program={voc.entetePage(enteteArgs(student, st, year, "S3"))}
      year={year}
      semester="S3"
      typesSeance={voc.typesSeance}
      absences={absences}
      convocation={convocation}
    />
  );
}