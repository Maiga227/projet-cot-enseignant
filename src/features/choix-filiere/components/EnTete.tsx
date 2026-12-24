import type { ReactNode } from "react";
import { formatPeriode, resteCampagne } from "../domain/format";

type Props = {
  titre?: string;
  statut: "ouvert" | "valide" | "cloture";
  ouvertureLe: string;
  clotureLe: string;
  maintenant: Date;
  /** Contenu affiché à droite quand la campagne est ouverte (ex. bouton Valider). */
  action?: ReactNode;
};

const VERT = "#166534";
const GRIS = "#6B7280";

/** En-tête fixe : titre, sous-titre, date de campagne et état. */
export function EnTete({ statut, ouvertureLe, clotureLe, maintenant, titre, action }: Props) {
  const reste = resteCampagne(clotureLe, maintenant, statut === "valide");

  return (
    <header className="cf-head shrink-0 px-4 pb-2 pt-3">
      <div className="flex items-center justify-between gap-2">
        <h1 className="truncate text-[24px] font-bold leading-tight text-[#10233f]">{titre ?? "Choix de filière"}</h1>
        {statut === "ouvert" &&
          (action ?? (
            <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold" style={{ color: VERT }}>
              <svg width="8" height="8" viewBox="0 0 8 8" aria-hidden="true">
                <circle cx="4" cy="4" r="4" fill="currentColor" />
              </svg>
              Ouvert
            </span>
          ))}
        {statut === "valide" && (
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold" style={{ color: VERT }}>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <path d="M4 10.5 L8 14.5 L16 5.5" />
            </svg>
            Validé
          </span>
        )}
        {statut === "cloture" && (
          <span className="flex shrink-0 items-center gap-1 text-[13px] font-bold" style={{ color: GRIS }}>
            <svg width="14" height="14" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
              <rect x="4" y="8.5" width="12" height="8.5" rx="1.5" />
              <path d="M7 8.5V6.5a3 3 0 0 1 6 0v2" />
            </svg>
            Inactif
          </span>
        )}
      </div>

      <div className="mt-0.5 flex flex-col md:flex-row md:flex-wrap md:items-center md:gap-x-4">
        <p className="text-[0.8125rem] leading-snug text-[#4B5563]">
          Classement des vœux par ordre de préférence
        </p>

        <p className="mt-1 flex items-center gap-1 text-[0.75rem] leading-tight text-[#4B5563] md:mt-0">
          <svg width="13" height="13" viewBox="0 0 20 20" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" aria-hidden="true" className="shrink-0">
            <rect x="3" y="4.5" width="14" height="13" rx="2" />
            <path d="M3 8.5h14M7 2.5v4M13 2.5v4" />
          </svg>
          <span className="whitespace-nowrap">{formatPeriode(ouvertureLe, clotureLe)}</span>
          <span className="whitespace-nowrap" style={{ color: reste.couleur }}>
            · {reste.texte}
          </span>
        </p>
      </div>
    </header>
  );
}
