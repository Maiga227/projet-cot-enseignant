import type { ReactNode } from "react";
import { requireTeacher } from "@/lib/teacher-session";
import { getBrand } from "@/lib/brand";
import { getTeacherAffiliation } from "@/lib/teacher-assignments";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

const GRADES: Record<string, string> = {
  PROFESSEUR_TITULAIRE: "Professeur titulaire",
  PROFESSEUR_AGREGE: "Professeur agrégé",
  PROFESSEUR: "Professeur",
  MAITRE_DE_CONFERENCES: "Maître de conférences",
  DOCTEUR_MAITRE_DE_CONFERENCES: "Docteur, maître de conférences",
  MAITRE_ASSISTANT: "Maître-assistant",
  DOCTEUR: "Docteur",
  ASSISTANT: "Assistant",
  CHARGE_DE_COURS: "Chargé de cours",
};

function valeurOuIndisponible(value: string | null | undefined) {
  return value?.trim() ? value : "Non renseigné dans la source actuelle";
}

function ProfileRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className="grid min-w-0 grid-cols-1 gap-1 border-b border-[var(--border)] py-3 sm:grid-cols-[minmax(180px,0.8fr)_minmax(0,1.2fr)] sm:items-start sm:gap-4">
      <dt className="text-sm text-[#68798b]">{label}</dt>
      <dd className="min-w-0 break-words text-sm font-semibold text-[#1c3552]">{children}</dd>
    </div>
  );
}

export default async function TeacherProfilePage() {
  const teacher = await requireTeacher();
  const brand = await getBrand();
  const affiliation = await getTeacherAffiliation(
    teacher.id,
    brand.profilEtablissement,
    brand.extra?.structure as never,
  );

  const structure = brand.extra?.structure as { faculteNom?: string } | undefined;
  const faculteAffichee = structure?.faculteNom?.trim() || affiliation.faculte;

  const gradeCode = (teacher.gradeCode ?? "").trim().toUpperCase();
  const grade = GRADES[gradeCode] ?? "Non renseigné dans la source actuelle";
  const accountStatus = teacher.accountStatus === "ACTIF" ? "Actif" : "Inactif";

  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head shrink-0 border-b border-[var(--border)] bg-white px-4 py-4 sm:px-6">
          <h1 className="text-xl font-bold text-[#1c3552]">Mon profil professionnel</h1>
          <p className="muted mt-1 text-sm">Consultez les informations professionnelles associées à votre compte.</p>
        </header>

        <div className="page-scroll px-4 py-5 sm:px-6">
          <div className="mx-auto w-full max-w-[1200px]">
            <section aria-labelledby="profil-identite">
              <h2 id="profil-identite" className="border-b border-[var(--border)] pb-3 text-base font-bold text-[#1c3552]">
                Identité professionnelle
              </h2>
              <dl>
                <ProfileRow label="Nom complet">{teacher.firstName} {teacher.lastName}</ProfileRow>
                <ProfileRow label="Matricule professionnel">{teacher.teacherNumber}</ProfileRow>
                <ProfileRow label="Adresse professionnelle">{valeurOuIndisponible(teacher.email)}</ProfileRow>
                <ProfileRow label="Grade / titre académique">{grade}</ProfileRow>
              </dl>
            </section>

            <section aria-labelledby="profil-situation" className="mt-8">
              <h2 id="profil-situation" className="border-b border-[var(--border)] pb-3 text-base font-bold text-[#1c3552]">
                Situation professionnelle
              </h2>
              <dl>
                <ProfileRow label="Statut professionnel">
                  Non communiqué par la source actuelle
                </ProfileRow>
                <ProfileRow label="État du compte U-Connect">
                  {accountStatus} — état d’accès informatique uniquement ; il ne représente pas votre statut professionnel.
                </ProfileRow>
              </dl>
            </section>

            <section aria-labelledby="profil-rattachement" className="mt-8">
              <h2 id="profil-rattachement" className="border-b border-[var(--border)] pb-3 text-base font-bold text-[#1c3552]">
                Rattachement institutionnel
              </h2>
              <p className="muted mt-2 text-sm">
                Les éléments ci-dessous sont indicatifs : ils sont issus des affectations pédagogiques de démonstration et ne constituent pas encore un rattachement institutionnel officiel.
              </p>
              <dl className="mt-1">
                <ProfileRow label="Université">{brand.schoolFullName}</ProfileRow>
                <ProfileRow label="Faculté">
                  {valeurOuIndisponible(faculteAffichee)}
                </ProfileRow>
                <ProfileRow label="Département(s)">
                  {affiliation.departements.length
                    ? affiliation.departements.join(" · ")
                    : valeurOuIndisponible(affiliation.departement)}
                </ProfileRow>
              </dl>
            </section>

            <section aria-labelledby="profil-responsabilites" className="mt-8">
              <h2 id="profil-responsabilites" className="border-b border-[var(--border)] pb-3 text-base font-bold text-[#1c3552]">
                Responsabilités administratives
              </h2>
              <p className="py-3 text-sm text-[#68798b]">
                Aucune donnée de responsabilité administrative n’est disponible dans la source actuelle. Les fonctions telles que chef de département, chef de filière ou responsable de formation ne seront affichées qu’après confirmation par la plateforme centrale.
              </p>
            </section>

            <p className="mt-8 border-t border-[var(--border)] pt-3 text-xs text-[#68798b]">
              Ces informations sont consultables en lecture seule. Toute correction ou attribution relève de l’administration compétente et de la plateforme universitaire centrale.
            </p>
          </div>
        </div>
        <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 text-center sm:px-6">
          <p className="foot-note justify-center text-xs text-[#6b7b8c]">U-Connect · Espace professionnel enseignant</p>
        </footer>
      </section>
    </TeacherAppShell>
  );
}
