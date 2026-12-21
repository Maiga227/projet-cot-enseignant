import { requireStudent } from "@/lib/session";
import { getMoi } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, PageHead, StatutPuce } from "../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantProfilePage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const lignes: [string, string][] = [
    ["Nom complet", `${student.firstName} ${student.lastName}`],
    ["Matricule", student.studentNumber],
    ["Niveau", moi.niveau_label],
    ["Programme", student.program],
    ["Faculté", moi.faculte],
    ["Département", moi.departement],
    ["Adresse e-mail", student.email],
  ];
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead titre="Mon profil" sousTitre="Espace doctorant" />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px]">
            <dl className="mt-2 divide-y divide-[#dde1e8] border-y border-[#dde1e8]">
              {lignes.map(([k, v]) => (
                <div key={k} className="flex min-w-0 justify-between gap-4 py-3">
                  <dt className="text-sm text-[#4b5563]">{k}</dt>
                  <dd className="break-words text-right text-sm font-semibold text-[#111827]">{v}</dd>
                </div>
              ))}
              <div className="flex min-w-0 justify-between gap-4 py-3">
                <dt className="text-sm text-[#4b5563]">Statut du compte</dt>
                <dd className="text-right text-sm font-semibold text-[#111827]">
                  <StatutPuce label={student.enrollmentStatus === "INSCRIT" ? "Inscrit" : student.enrollmentStatus} />
                </dd>
              </div>
            </dl>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
