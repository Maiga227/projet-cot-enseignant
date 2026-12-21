import { requireStudent } from "@/lib/session";
import { getMoi } from "@/features/doctorant/server/moi";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, PageHead, RoleChip } from "../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantSupportPage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const ues = new Map<string, { ue: string; titre: string; types: Set<"TD" | "TP">; groupes: Set<string> }>();
  for (const a of moi.affectations) {
    if (a.statut !== "active" && a.statut !== "a_venir") continue;
    const item = ues.get(a.ue) ?? { ue: a.ue, titre: a.ueTitre, types: new Set(), groupes: new Set() };
    item.types.add(a.type);
    a.groupes.forEach((g) => item.groupes.add(g));
    ues.set(a.ue, item);
  }
  const liste = [...ues.values()];
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead titre="Support de cours" sousTitre={`${liste.length} matière${liste.length > 1 ? "s" : ""} · vos TD et TP`} />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[1000px]">
            {liste.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucune matière ne vous est affectée." texte="Les matières apparaissent dès votre affectation TD ou TP." />
              </div>
            ) : (
              <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Matières">
                {liste.map((u) => (
                  <li key={u.ue} className="flex min-h-[52px] flex-wrap items-center justify-between gap-3 border-b border-[#dde1e8] px-4 py-3 last:border-b-0">
                    <span className="min-w-0">
                      <span className="block break-words text-[15px] font-bold text-[#16202b]">
                        <span className="mr-2 text-[13px] font-semibold text-[#1b4a8a]">{u.ue}</span>
                        {u.titre}
                      </span>
                      <span className="mt-0.5 block text-[13px] text-[#4b5563]">
                        Groupe{u.groupes.size > 1 ? "s" : ""} {[...u.groupes].join(", ")}
                      </span>
                    </span>
                    <span className="flex shrink-0 flex-wrap gap-2">
                      {[...u.types].map((t) => (
                        <RoleChip key={t} role={t === "TP" ? "charge_tp" : "charge_td"} />
                      ))}
                    </span>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[13px] text-[#4b5563]">
              Les supports déposés par les enseignants sur ces UE sont consultables auprès de votre département.
            </p>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
