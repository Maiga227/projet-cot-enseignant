import Link from "next/link";
import { requireStudent } from "@/lib/session";
import { listThreads } from "@/features/encadrement/server/mail-service";
import { DoctorantAppShell } from "../doctorant-shell";
import { DoctorantFooter, EmptyState, PageHead } from "../ui";

export const dynamic = "force-dynamic";

export default async function DoctorantMessagesPage() {
  const student = await requireStudent();
  const acteur = { role: "etudiant" as const, id: student.id, prenom: student.firstName, nom: student.lastName };
  const list = await listThreads(acteur, { dossier: "reception", limite: 30 });
  const rows = list.donnees;
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre="Messagerie"
          sousTitre={`${rows.length} conversation${rows.length > 1 ? "s" : ""} · vos encadrants et l'administration`}
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[1000px]">
            {rows.length === 0 ? (
              <div className="rounded-[6px] border border-[#dde1e8] bg-white">
                <EmptyState titre="Aucun message." texte="Vos échanges avec votre directeur et l'administration apparaîtront ici." />
              </div>
            ) : (
              <ul className="overflow-hidden rounded-[6px] border border-[#dde1e8] bg-white" aria-label="Conversations">
                {rows.map((r) => (
                  <li key={r.id} className="border-b border-[#dde1e8] last:border-b-0">
                    <Link
                      href={`/doctorant/messages/fil/${encodeURIComponent(r.id)}`}
                      className={`flex min-h-11 items-start gap-3 px-4 py-3 hover:bg-[#f6f8fb] ${r.non_lu ? "bg-white" : "bg-[#f6f8fb]"}`}
                    >
                      <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-[#dfe8f7] text-[13px] font-bold text-[#1b4a8a]" aria-hidden="true">
                        {r.correspondant_initiales || "?"}
                      </span>
                      <span className="min-w-0 flex-1">
                        <span className="flex items-baseline justify-between gap-2">
                          <span className={`truncate text-sm ${r.non_lu ? "font-bold text-[#111827]" : "font-medium text-[#374151]"}`}>
                            {r.correspondant_nom}
                            {r.non_lu ? <span className="sr-only"> — non lu</span> : null}
                          </span>
                          <span className="shrink-0 text-[12px] text-[#6b7280]">{r.date_label}</span>
                        </span>
                        <span className={`mt-0.5 block break-words text-sm ${r.non_lu ? "font-semibold text-[#111827]" : "text-[#374151]"}`}>
                          {r.objet}
                        </span>
                        <span className="mt-0.5 block truncate text-[13px] text-[#4b5563]">{r.apercu}</span>
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
            <p className="mt-3 text-[13px] text-[#4b5563]">
              Les nouveaux messages et les réponses sont consultables dans cet écran. La composition avancée reste disponible dans l&apos;Espace enseignant.
            </p>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
