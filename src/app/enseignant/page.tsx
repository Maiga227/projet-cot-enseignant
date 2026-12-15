import Link from "next/link";
import { requireTeacher } from "@/lib/teacher-session";
import { TeacherAppShell } from "./teacher-app-shell";

export const dynamic = "force-dynamic";

export default async function TeacherHomePage() {
  const teacher = await requireTeacher();
  return (
    <TeacherAppShell teacher={teacher}>
      <section className="page">
        <header className="page-head border-b border-[var(--border)] bg-white px-4 py-4 sm:px-6">
          <p className="eyebrow">Espace enseignant</p>
          <h1 className="page-title mt-1 text-xl font-bold">Bonjour, {teacher.firstName} {teacher.lastName}</h1>
          <p className="muted mt-1 text-sm">Votre espace professionnel U-connect.</p>
        </header>
        <div className="page-scroll px-4 py-5 sm:px-6">
          <section className="mx-auto w-full max-w-[1200px]">
            <h2 className="text-base font-bold text-[#1c3552]">Informations du compte</h2>
            <dl className="mt-3 grid grid-cols-1 gap-x-8 border-y border-[var(--border)] sm:grid-cols-2">
              <div className="flex min-w-0 justify-between gap-3 border-b border-[var(--border)] py-3 sm:border-b-0"><dt className="text-sm text-[#68798b]">Matricule</dt><dd className="text-right text-sm font-semibold">{teacher.teacherNumber}</dd></div>
              <div className="flex min-w-0 justify-between gap-3 py-3"><dt className="text-sm text-[#68798b]">Adresse professionnelle</dt><dd className="break-all text-right text-sm font-semibold">{teacher.email}</dd></div>
            </dl>
            <div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-3">
              <div><h2 className="text-base font-bold text-[#1c3552]">Activités pédagogiques</h2><p className="muted mt-1 text-sm">Consultez les enseignements qui vous sont attribués.</p></div>
              <Link href="/enseignant/enseignements" className="inline-flex min-h-11 items-center justify-center rounded-lg bg-[var(--brand)] px-4 text-sm font-semibold text-white hover:opacity-90">Mes enseignements</Link>
            </div>
            <p className="mt-4 text-xs leading-5 text-[#7d8b99]">Environnement de développement : compte fictif local. L'identité et les droits seront fournis par la plateforme centrale lors de l'intégration.</p>
          </section>
        </div>
        <footer className="page-foot border-t border-[var(--border)] bg-[#eef2f7] px-4 py-3 sm:px-6"><p className="foot-note text-xs text-[#6b7b8c]">U-connect · Espace professionnel enseignant</p></footer>
      </section>
    </TeacherAppShell>
  );
}
