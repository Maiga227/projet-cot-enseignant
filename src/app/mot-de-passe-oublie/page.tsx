import Link from "next/link";
import { getBrand } from "@/lib/brand";

export const dynamic = "force-dynamic";

export default async function MotDePasseOubliePage() {
  const brand = await getBrand();
  return (
    <main className="phone auth-simple">
      <header className="brand-head px-4 py-3">
        <p className="text-[0.875rem] font-bold">{brand.appName}</p>
        <p className="text-[0.6875rem] text-white/75">{brand.schoolName}</p>
      </header>

      <section className="flex-1 px-5 py-6 auth-simple-body">
        <h1 className="page-title auth-simple-title">Mot de passe oublié</h1>
        <p className="muted mt-1">Réinitialisation par email institutionnel.</p>

        <div className="card mt-4 px-4 py-4 text-[0.8125rem] text-[#3b4a59] auth-simple-card">
          <p>
            Envoyez un message à la scolarité depuis votre email institutionnel
            ({brand.contactScolarite.email}). Un nouveau mot de passe vous sera transmis après
            vérification de votre identité.
          </p>
          <p className="mt-2">
            Contact :{" "}
            <a href={`mailto:${brand.contactScolarite.email}`} className="font-semibold text-[var(--brand)]">
              {brand.contactScolarite.email}
            </a>
          </p>
        </div>

        <Link
          href="/connexion"
          className="btn-primary mt-4 flex items-center justify-center no-underline auth-simple-btn"
        >
          Retour à la connexion
        </Link>
      </section>
    </main>
  );
}
