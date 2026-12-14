import { requireStudent } from "@/lib/session";
import { logoutAction } from "@/app/actions";

export const dynamic = "force-dynamic";

export default async function ProfilePage() {
  const student = await requireStudent();

  const rows = [
    ["Numéro étudiant", student.studentNumber],
    ["Nom", student.lastName],
    ["Prénom", student.firstName],
    ["Courriel", student.email],
    ["Filière", student.program],
    ["Niveau", student.level],
    ["Groupe", student.group],
    ["Statut d'inscription", student.enrollmentStatus === "INSCRIT" ? "Inscrit" : student.enrollmentStatus],
    ["Année d'entrée", student.startYear],
  ];

  return (
    <div className="mx-auto max-w-3xl space-y-6">
      <div>
        <h1 className="text-xl font-semibold">Mon profil</h1>
        <p className="mt-1 text-sm text-slate-600">
          Données de scolarité en lecture seule. La source officielle est la plateforme de gestion
          de l'université.
        </p>
      </div>

      <section className="overflow-hidden rounded-2xl border border-slate-200 bg-white">
        <ul className="divide-y divide-slate-100">
          {rows.map(([label, value]) => (
            <li key={label} className="flex items-center justify-between gap-4 px-5 py-3">
              <span className="text-xs text-slate-500">{label}</span>
              <span className="text-sm font-medium text-slate-900">{value}</span>
            </li>
          ))}
        </ul>
      </section>

      <section className="rounded-2xl border border-slate-200 bg-white p-5">
        <h2 className="text-sm font-semibold">Une donnée est incorrecte ?</h2>
        <p className="mt-1 text-sm text-slate-600">
          La correction se fait par la scolarité. Donnez votre numéro étudiant et la donnée à
          corriger.
        </p>
        <a
          href={`mailto:scolarite@universite.edu?subject=${encodeURIComponent(
            `Correction de profil — ${student.studentNumber}`
          )}`}
          className="mt-3 inline-block rounded-lg border border-slate-200 px-3 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
        >
          Écrire à la scolarité
        </a>
      </section>

      <form action={logoutAction}>
        <button className="text-sm font-medium text-[var(--brand)] hover:underline">
          Se déconnecter
        </button>
      </form>
    </div>
  );
}
