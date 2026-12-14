import type { Filiere } from "../domain/types";
import { formatDateHeure } from "../domain/format";
import { TableLecture } from "./TableLecture";

type Props = { filieres: Filiere[]; valideLe: string | null; clotureLe: string };

const CONTACT = `mailto:scolarite@universite.edu?subject=${encodeURIComponent(
  "Choix de filière — période clôturée",
)}`;

/** Campagne clôturée : message, contact de la scolarité, classement validé en lecture seule. */
export function CampagneClose({ filieres, valideLe, clotureLe }: Props) {
  return (
    <div className="zone-defile min-h-0 flex-1">
      <div className="flex min-h-full flex-col">
        <div className="flex flex-1 flex-col items-center justify-center px-6 py-6 text-center">
          <svg width="44" height="44" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
            <rect x="4" y="10.5" width="16" height="10.5" rx="2" />
            <path d="M8 10.5V7.8a4 4 0 0 1 8 0v2.7" />
          </svg>
          <h1 className="mt-4 text-[22px] font-bold leading-snug text-[#111827]">
            Période d’orientation fermée
          </h1>
          <p className="mt-2 text-[15px] leading-snug text-[#374151]">
            La campagne de choix de filière a été clôturée le {formatDateHeure(clotureLe)}.
            {valideLe && (
              <>
                {" "}
                Votre classement, validé le {formatDateHeure(valideLe)}, est enregistré et ne peut plus
                être modifié.
              </>
            )}
          </p>

          <a
            href={CONTACT}
            className="mt-5 inline-flex h-11 items-center justify-center gap-2 rounded-lg border border-[var(--brand)] px-4 text-[14px] font-semibold text-[var(--brand)]"
          >
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="3" y="5.5" width="18" height="13" rx="2" />
              <path d="M3.6 7 12 12.8 20.4 7" />
            </svg>
            Contacter la scolarité
          </a>
        </div>

        {valideLe ? (
          <section className="shrink-0 pb-4">
            <h2 className="px-4 pb-2 text-[0.8125rem] font-semibold text-[#10233f]">
              Votre classement validé
            </h2>
            <TableLecture filieres={filieres} />
          </section>
        ) : (
          <p className="shrink-0 px-6 pb-8 text-center text-[15px] leading-snug text-[#991B1B]">
            Aucun classement n’a été enregistré avant la clôture. Contactez la scolarité.
          </p>
        )}
      </div>
    </div>
  );
}
