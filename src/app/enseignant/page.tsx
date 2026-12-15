import { BrandLogo } from "@/components/brand-logo";
import { getBrand } from "@/lib/brand";
import { requireTeacher } from "@/lib/teacher-session";
import { logoutTeacherAction } from "./actions";

export const dynamic = "force-dynamic";

export default async function TeacherHomePage() {
  const teacher = await requireTeacher();
  const brand = await getBrand();

  return (
    <main className="min-h-screen bg-[var(--bg-page)] text-[#16202b]">
      <header className="brand-head">
        <div className="mx-auto flex min-h-16 max-w-6xl items-center justify-between gap-3 px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <BrandLogo size={42} />
            <div className="min-w-0">
              <p className="truncate text-sm font-bold text-white">{brand.appName}</p>
              <p className="truncate text-xs text-white/85">{brand.schoolName}</p>
            </div>
          </div>
          <form action={logoutTeacherAction}>
            <button
              type="submit"
              className="min-h-10 rounded-lg border border-white/40 px-3 text-sm font-semibold text-white hover:bg-white/10"
            >
              Déconnexion
            </button>
          </form>
        </div>
      </header>

      <div className="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
        <div className="mb-6">
          <p className="eyebrow">Espace enseignant</p>
          <h1 className="mt-1 text-2xl font-bold sm:text-3xl">
            Bonjour, {teacher.firstName} {teacher.lastName}
          </h1>
          <p className="muted mt-1">
            Voici votre espace professionnel U-connect.
          </p>
        </div>

        <section className="card p-4 sm:p-6">
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div>
              <h2 className="text-base font-bold">Compte enseignant authentifié</h2>
              <p className="mt-1 text-sm text-[#5f7083]">
                Matricule : {teacher.teacherNumber}
              </p>
              <p className="text-sm text-[#5f7083]">
                Adresse : {teacher.email}
              </p>
            </div>
            <span className="badge badge-green">Session active</span>
          </div>
          <div className="mt-5 rounded-lg border border-[var(--border)] bg-[#faf9f6] p-4">
            <p className="text-sm font-semibold">Fondation de l’espace enseignant</p>
            <p className="mt-1 text-sm leading-6 text-[#5f7083]">
              La connexion et la session enseignant sont isolées de l’espace étudiant.
              Les enseignements, groupes et droits d’accès seront chargés dans le prochain
              lot à partir des affectations pédagogiques.
            </p>
          </div>
          <div className="mt-5 flex flex-wrap gap-3">
            <a href="/enseignant/enseignements" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--brand)] px-5 text-sm font-semibold text-white hover:opacity-90">Consulter mes enseignements</a>
          </div>
          <p className="mt-4 text-xs text-[#7d8b99]">
            Environnement de développement : compte fictif local. Cette session sera
            remplacée par le flux d’authentification de la plateforme centrale avant
            toute mise en production.
          </p>
        </section>
      </div>
    </main>
  );
}
