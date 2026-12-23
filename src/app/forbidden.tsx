import Link from "next/link";

/** Écran affiché quand le serveur répond 403 (forbidden()). */
export default function ForbiddenPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-4 bg-[#edf0f5] p-6 text-center">
      <h1 className="text-xl font-bold text-[#111827]">Vous n&apos;avez pas accès à cette page.</h1>
      <p className="text-sm text-[#4b5563]">Connectez-vous avec un compte autorisé ou revenez à votre espace.</p>
      <Link
        href="/"
        className="inline-flex min-h-11 items-center rounded-lg bg-[#1b4a8a] px-4 text-sm font-semibold text-white"
      >
        Retour à l&apos;accueil
      </Link>
    </main>
  );
}
