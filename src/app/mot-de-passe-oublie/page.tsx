import Link from "next/link";

export const metadata = { title: "Mot de passe oublié — SchoolApp" };

export default function MotDePasseOubliePage() {
  return (
    <main className="phone">
      <header className="brand-head px-4 py-3">
        <p className="text-[0.875rem] font-bold">SchoolApp</p>
        <p className="text-[0.6875rem] text-white/75">ENSAM Meknès</p>
      </header>

      <section className="flex-1 px-5 py-6">
        <h1 className="page-title">Mot de passe oublié</h1>
        <p className="muted mt-1">Réinitialisation par email institutionnel.</p>

        <div className="card mt-4 px-4 py-4 text-[0.8125rem] text-[#3b4a59]">
          <p>
            Envoyez un message à la scolarité depuis votre email institutionnel
            (prenom.nom@ensam.umi.ac.ma). Un nouveau mot de passe vous sera transmis après
            vérification de votre identité.
          </p>
          <p className="mt-2">
            Contact :{" "}
            <a href="mailto:scolarite@ensam.umi.ac.ma" className="font-semibold text-[var(--brand)]">
              scolarite@ensam.umi.ac.ma
            </a>
          </p>
        </div>

        <Link
          href="/connexion"
          className="btn-primary mt-4 flex items-center justify-center no-underline"
        >
          Retour à la connexion
        </Link>
      </section>
    </main>
  );
}
