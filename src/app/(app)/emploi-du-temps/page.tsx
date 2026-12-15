import { adapter } from "@/lib/adapter";
import { requireStudent } from "@/lib/session";
import { getBrand } from "@/lib/brand";
import { vocabulaire } from "@/lib/vocabulaire";
import { structureEtudiant } from "@/lib/structure";
import { EmploiDuTempsView } from "./emploi-du-temps-view";

export const dynamic = "force-dynamic";

export default async function SchedulePage() {
  const student = await requireStudent();
  const brand = await getBrand();
  const voc = vocabulaire(brand.profilEtablissement);
  const st = structureEtudiant({ program: student.program, level: student.level }, brand.profilEtablissement, brand.extra?.structure as never);
  const years = await adapter.getYears(student.id);
  const year = years[0] ?? "2026/2027";
  const slots = await adapter.getSchedule(student.id, year);

  return (
    <EmploiDuTempsView
      program={voc.entetePage({
        faculteCode: st.faculte.code,
        niveauLibelle: st.niveau.libelle,
        parcoursCode: st.parcours.code,
        parcoursLibelle: st.parcours.libelle,
        programme: student.program,
        niveau: student.level,
        annee: year,
        semestreNum: "3",
      })}
      year={year}
      semester="S3"
      typesSeance={voc.typesSeance}
      slots={slots}
    />
  );
}