import Link from "next/link";
import { notFound } from "next/navigation";
import { requireStudent } from "@/lib/session";
import { agirSurFil, getThread } from "@/features/encadrement/server/mail-service";
import { retirerImagesJointes, sanitizeHtml } from "@/features/encadrement/domain/sanitize";
import { DoctorantAppShell } from "../../../doctorant-shell";
import { DoctorantFooter, PageHead } from "../../../ui";
import { repondreMessageDoctorantAction } from "../../../actions";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function DoctorantThreadPage({
  params,
  searchParams,
}: {
  params: Promise<{ filId: string }>;
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  const student = await requireStudent();
  const { filId } = await params;
  const sp = await searchParams;
  const erreur = premier(sp.erreur);
  const acteur = { role: "etudiant" as const, id: student.id, prenom: student.firstName, nom: student.lastName };
  let thread;
  try {
    thread = await getThread(acteur, filId);
  } catch {
    notFound();
  }
  if (thread.non_lus > 0) {
    try {
      await agirSurFil(acteur, filId, "lu");
    } catch {
      /* la lecture reste possible */
    }
  }
  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <PageHead
          titre={thread.objet}
          sousTitre={`${thread.correspondant_nom} · ${thread.nombre_messages} message${thread.nombre_messages > 1 ? "s" : ""}`}
          action={
            <Link href="/doctorant/messages" className="inline-flex min-h-11 items-center text-sm font-semibold text-[#1b4a8a] underline">
              Retour
            </Link>
          }
        />
        <div className="page-scroll min-h-0 flex-1 overflow-y-auto px-4 pb-6 md:px-8">
          <div className="mx-auto w-full max-w-[880px] space-y-3">
            {thread.messages.map((m) => (
              <article key={m.id} className="rounded-[6px] border border-[#dde1e8] bg-white p-4">
                <header className="mb-2 flex flex-wrap items-baseline justify-between gap-2">
                  <span className="text-sm font-bold text-[#111827]">{m.de.moi ? "Moi" : m.de.nom}</span>
                  <span className="text-[12px] text-[#6b7280]">{m.date_label}</span>
                </header>
                <div
                  className="mailMsgBody text-sm leading-relaxed text-[#111827]"
                  dangerouslySetInnerHTML={{
                    __html: retirerImagesJointes(
                      sanitizeHtml(m.corps_html),
                      m.pieces_jointes.map((p) => p.id),
                    ),
                  }}
                />
                {m.pieces_jointes.length > 0 ? (
                  <ul className="mt-3 flex flex-wrap gap-2">
                    {m.pieces_jointes.map((p) => (
                      <li key={p.id}>
                        <a
                          href={`/api/v1/fichiers/${encodeURIComponent(p.id)}/contenu`}
                          className="inline-flex min-h-11 items-center rounded-full bg-[#dfe8f7] px-3 text-[13px] font-semibold text-[#1b4a8a]"
                        >
                          {p.nom}
                        </a>
                      </li>
                    ))}
                  </ul>
                ) : null}
              </article>
            ))}

            <form action={repondreMessageDoctorantAction.bind(null, thread.id)} className="rounded-[6px] border border-[#dde1e8] bg-white p-4">
              <label htmlFor="reponse-doctorant" className="mb-2 block text-sm font-bold text-[#16202b]">
                Répondre à {thread.correspondant_nom}
              </label>
              {erreur ? (
                <p role="alert" className="mb-2 rounded-[6px] bg-[#fdecea] px-3 py-2 text-sm font-medium text-[#c62828]">
                  {erreur}
                </p>
              ) : null}
              <textarea
                id="reponse-doctorant"
                name="message"
                rows={4}
                required
                className="w-full rounded-[12px] border border-[#8a93a6] bg-white px-3 py-2 text-base text-[#111827] focus:outline-none focus-visible:ring-2 focus-visible:ring-[#1b4a8a]"
              />
              <button
                type="submit"
                className="mt-3 inline-flex min-h-11 items-center justify-center rounded-[12px] bg-[#1b4a8a] px-5 text-base font-semibold text-white hover:opacity-90"
              >
                Envoyer
              </button>
            </form>
          </div>
        </div>
        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
