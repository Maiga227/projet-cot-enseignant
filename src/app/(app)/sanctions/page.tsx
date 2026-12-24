import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { vocabulaire, enteteArgs } from "@/lib/vocabulaire";
import { structureEtudiant } from "@/lib/structure";
import { getBrand } from "@/lib/brand";

import { db } from "@/lib/db";
import { createNotification } from "@/lib/notifications";
import { ABSENCES_RULES, politiqueDepuisMarque } from "@/lib/absences-rules";
import { SanctionsView } from "./sanctions-view";

export const dynamic = "force-dynamic";

export default async function SanctionsPage() {
  const student = await requireStudent();
  const brand = await getBrand();
  const voc = vocabulaire(brand.profilEtablissement);
  const st = structureEtudiant({ program: student.program, level: student.level }, brand.profilEtablissement, brand.extra?.structure as never);
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  // Étape 4 LMD : pas de convocation automatique (politique.autoConvocation
  // vaut false pour UNIVERSITE_LMD). Le profil école garde son comportement.
  const politique = politiqueDepuisMarque(brand);
  let nonJustified = 0;
  if (politique.autoConvocation) {
    const absences = await adapter.getAbsences(student.id, year);
    nonJustified = absences.filter((a) => a.status === "NON_JUSTIFIEE").length;
  }
  const threshold = ABSENCES_RULES.disciplineThreshold;

  if (politique.autoConvocation && nonJustified >= threshold) {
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
      await createNotification({
        studentId: student.id,
        type: "CONVOCATION",
        title: "Convocation créée",
        body: "Vous êtes convoqué(e) au conseil de discipline.",
        link: "/sanctions",
        important: true,
        dedupeKey: `convocation-auto:${student.id}`,
      });
    }
  }

  const events = await adapter.getDisciplineEvents(student.id);

  // En-tête sur deux lignes depuis le libellé du profil :
  // filière / niveau d'un côté, année / semestre de l'autre.
  const parts = voc.entetePage(enteteArgs(student, st, year, "S3")).split(" • ");
  const yearLine =
    parts.length >= 2 ? parts.slice(-2).join(" · ") : parts.join(" · ");
  const programLine = parts.length >= 2 ? parts.slice(0, -2).join(" · ") : "";

  return (
    <SanctionsView
      studentId={student.id}
      program={programLine}
      yearLine={yearLine}
      year={year}
      semester="S3"
      footerText={`${brand.appName} · Espace étudiant`}
      events={events}
    />
  );
}
