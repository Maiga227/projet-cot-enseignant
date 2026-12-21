import Link from "next/link";
import type { ComponentType } from "react";
import { requireStudent } from "@/lib/session";
import { peut } from "@/features/doctorant/domain/capacites";
import { getMaThese, getMoi, getSeancesMoi } from "@/features/doctorant/server/moi";
import {
  IconeEmploiDuTemps,
  IconeEncadres,
  IconeEnseignements,
  IconeMessagerie,
  IconeNotes,
  IconeSupportDeCours,
  IconeSurveillance,
} from "@/features/tiroir/icones";
import { getUnreadCounter } from "@/features/encadrement/server/messaging-service";
import { DoctorantAppShell } from "./doctorant-shell";
import { DoctorantFooter } from "./ui";

export const dynamic = "force-dynamic";

type Carte = { href: string; titre: string; sousTitre: string; Icone: ComponentType<{ size?: number }>; pastille?: number };

export default async function DoctorantHomePage() {
  const student = await requireStudent();
  const moi = await getMoi(student);
  const caps = moi.capacites;
  const seances = await getSeancesMoi(student);
  const these = await getMaThese(student);
  const msgUnread = await getUnreadCounter({ role: "etudiant", id: student.id });

  const cartes: Carte[] = [];
  cartes.push({
    href: "/doctorant/emploi-du-temps",
    titre: "Emploi du temps",
    sousTitre: "Séances, surveillances, réunions",
    Icone: IconeEmploiDuTemps,
  });
  if (peut(caps, "seances.voir")) {
    const n = moi.affectations.filter((a) => a.statut === "active" || a.statut === "a_venir").length;
    cartes.push({
      href: "/doctorant/affectations",
      titre: "Mes affectations",
      sousTitre: `${n} affectation${n > 1 ? "s" : ""} active${n > 1 ? "s" : ""}`,
      Icone: IconeEnseignements,
    });
  }
  if (peut(caps, "notes.enregistrer", { type: "TP" })) {
    cartes.push({
      href: "/doctorant/notes",
      titre: "Notes & évaluations",
      sousTitre: "TP — saisie des notes",
      Icone: IconeNotes,
    });
  }
  if (peut(caps, "supports.deposer")) {
    cartes.push({
      href: "/doctorant/support-de-cours",
      titre: "Support de cours",
      sousTitre: "Vos UE de TD et TP",
      Icone: IconeSupportDeCours,
    });
  }
  if (peut(caps, "examens.surveiller", {}, { portee: "surveillance" })) {
    const n = moi.surveillances.length;
    cartes.push({
      href: "/doctorant/surveillances",
      titre: "Surveillances",
      sousTitre: `${n} session${n > 1 ? "s" : ""} affectée${n > 1 ? "s" : ""}`,
      Icone: IconeSurveillance,
    });
  }
  cartes.push({
    href: "/doctorant/ma-these",
    titre: "Ma thèse",
    sousTitre: moi.niveau_label,
    Icone: IconeEncadres,
  });
  cartes.push({
    href: "/doctorant/messages",
    titre: "Messagerie",
    sousTitre: msgUnread > 0 ? `${msgUnread} non lu${msgUnread > 1 ? "s" : ""}` : "Boîte institutionnelle",
    Icone: IconeMessagerie,
    pastille: msgUnread > 0 ? msgUnread : undefined,
  });

  const prochaineSeance = seances.find((s) => s.role === "charge_tp" || s.role === "charge_td") ?? null;
  const prochaineReunion = these?.prochaine_reunion ?? null;
  const aujourdhui = prochaineSeance
    ? `Prochain cours : ${prochaineSeance.debut} — ${prochaineSeance.ue} (${prochaineSeance.salle})`
    : prochaineReunion
      ? `Prochaine réunion de thèse : ${prochaineReunion.date} à ${prochaineReunion.debut} (${prochaineReunion.lieu})`
      : "Aucune séance ni réunion prévue.";

  return (
    <DoctorantAppShell student={student}>
      <section className="page">
        <header className="page-head dash-hero brand-head shrink-0 px-4 pb-3 pt-3">
          <h1 className="dash-title relative z-10 text-[1.25rem] font-bold leading-tight text-white">
            Bonjour, {student.firstName} {student.lastName}
          </h1>
          <p className="dash-sub relative z-10 mt-0.5 text-[0.8125rem] leading-snug text-white/85">
            {moi.niveau_label} · {moi.departement} · {moi.matricule}
          </p>
          <p className="dash-year relative z-10 mt-2 inline-flex rounded-full bg-white px-3 py-0.5 text-[0.6875rem] font-semibold text-[var(--brand)]">
            Année {moi.options.annee} · {moi.options.semestre}
          </p>
        </header>

        <div className="page-scroll px-4 py-5 sm:px-6">
          <section className="mx-auto grid w-full max-w-[1200px] grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
            {cartes.map((c) => (
              <Link
                key={c.href}
                href={c.href}
                className="relative flex min-h-[116px] flex-col justify-between gap-3 rounded-[6px] border border-[#dde1e8] bg-white p-4 transition-colors hover:bg-[#f6f8fb] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1b4a8a]"
              >
                <span className="inline-flex h-10 w-10 items-center justify-center rounded-full bg-[#dfe8f7] text-[#1b4a8a]" aria-hidden="true">
                  <c.Icone size={22} />
                </span>
                {c.pastille ? (
                  <span
                    className="absolute right-3 top-3 inline-flex min-w-[22px] items-center justify-center rounded-full bg-[#c62828] px-1.5 text-[11px] font-bold leading-[18px] text-white"
                    aria-label={`${c.pastille} non lus`}
                  >
                    {c.pastille > 99 ? "99+" : c.pastille}
                  </span>
                ) : null}
                <span>
                  <span className="block text-[16px] font-bold leading-tight text-[#111827]">{c.titre}</span>
                  <span className="mt-0.5 block text-[13px] leading-snug text-[#4b5563]">{c.sousTitre}</span>
                </span>
              </Link>
            ))}
          </section>

          <section className="mx-auto mt-6 w-full max-w-[1200px] rounded-[6px] border border-[#dde1e8] bg-white p-4">
            <h2 className="text-[15px] font-bold text-[#16202b]">Aujourd&apos;hui</h2>
            <p className="mt-1 text-sm text-[#4b5563]">{aujourdhui}</p>
          </section>
        </div>

        <DoctorantFooter />
      </section>
    </DoctorantAppShell>
  );
}
