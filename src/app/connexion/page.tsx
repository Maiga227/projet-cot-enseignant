import { redirect } from "next/navigation";
import { getCurrentStudent } from "@/lib/session";
import { getBrand } from "@/lib/brand";
import { BrandProvider } from "@/components/brand-provider";
import { BrandLogo } from "@/components/brand-logo";
import { LoginForm } from "./login-form";

export const dynamic = "force-dynamic";

export default async function ConnexionPage() {
  const student = await getCurrentStudent();
  if (student) redirect("/tableau-de-bord");
  const brand = await getBrand();

  return (
    <BrandProvider brand={brand}>
    <main className="phone">
      <header className="brand-head px-5 pb-5 pt-6 text-center">
        <div className="flex justify-center">
          <BrandLogo size={54} />
        </div>
        <p className="relative z-10 mt-2 text-[1.375rem] font-bold leading-tight tracking-tight">
          {brand.appName}
        </p>
        <p className="relative z-10 text-[1.375rem] font-bold leading-tight tracking-tight">
          {brand.schoolName}
        </p>
        <p className="relative z-10 mt-1.5 text-[0.9375rem] text-white/90">Portail Académique</p>
        <p className="relative z-10 text-[0.75rem] text-white/70">
          Accès unifié aux services universitaires
        </p>
      </header>

      <section className="page-scroll flex-1 px-5 pb-2 pt-4">
        <h1 className="text-[1.25rem] font-bold text-[#16202b]">Connexion</h1>
        <p className="muted mt-0.5">Accédez à votre espace universitaire</p>

        <LoginForm />
      </section>

      <footer className="page-foot px-5 pb-3 pt-1 text-center">
        <p className="text-[0.6875rem] leading-relaxed text-[#7d8b99]">
          Traitement conforme à la loi 09-08 · {brand.legalLine}
        </p>
        <p className="text-[0.6875rem] text-[#7d8b99]">{brand.schoolName} © {new Date().getFullYear()}</p>
      </footer>
    </main>
    </BrandProvider>
  );
}
