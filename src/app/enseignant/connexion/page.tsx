import Link from "next/link";
import { redirect } from "next/navigation";
import { getBrand } from "@/lib/brand";
import { BrandLogo } from "@/components/brand-logo";
import { BrandProvider } from "@/components/brand-provider";
import { getCurrentTeacher } from "@/lib/teacher-session";
import { TeacherLoginForm } from "../teacher-login-form";

export const dynamic = "force-dynamic";

export default async function TeacherLoginPage() {
  const teacher = await getCurrentTeacher();
  if (teacher) redirect("/enseignant");

  const brand = await getBrand();
  const year = new Date().getFullYear();

  return (
    <BrandProvider brand={brand}>
      <main className="phone login">
        <header className="login-brand brand-head px-5 pb-5 pt-6 text-center">
          <div className="login-brand-in">
            <div className="flex justify-center login-logo-m">
              <BrandLogo size={54} />
            </div>
            <div className="login-logo-d justify-center">
              <BrandLogo size={88} />
            </div>
            <p className="login-app relative z-10 mt-2 text-[1.375rem] font-bold leading-tight tracking-tight">
              {brand.appName}
            </p>
            <p className="login-school relative z-10 text-[1.375rem] font-bold leading-tight tracking-tight">
              {brand.schoolName}
            </p>
            <p className="login-portail relative z-10 mt-1.5 text-[0.9375rem] text-white/90">
              Espace enseignant
            </p>
            <p className="login-tagline-m relative z-10 text-[0.75rem] text-white/70">
              Accès professionnel sécurisé
            </p>
            <p className="login-tagline-d relative z-10">{brand.tagline}</p>
          </div>
          <p className="login-fullname">{brand.schoolFullName}</p>
        </header>

        <div className="login-side">
          <section className="login-card page-scroll flex-1 px-5 pb-2 pt-4">
            <h1 className="login-title text-[1.25rem] font-bold text-[#16202b]">
              Connexion enseignant
            </h1>
            <p className="login-sub muted mt-0.5">
              Accédez à vos enseignements et activités pédagogiques
            </p>
            <TeacherLoginForm />
            <p className="mt-4 text-center text-[0.8125rem] text-[#5f7083]">
              Vous êtes étudiant ?{" "}
              <Link href="/connexion" className="font-semibold text-[var(--brand)] hover:underline">
                Accéder à l'espace étudiant
              </Link>
            </p>
          </section>

          <footer className="login-foot page-foot px-5 pb-3 pt-1 text-center">
            <p className="text-[0.6875rem] leading-relaxed text-[#7d8b99]">
              Accès réservé aux comptes enseignants habilités par l'établissement.
            </p>
            <span className="login-foot-sep" aria-hidden="true"> | </span>
            <p className="text-[0.6875rem] text-[#7d8b99]">
              {brand.schoolName} © {year}
            </p>
          </footer>
        </div>
      </main>
    </BrandProvider>
  );
}
