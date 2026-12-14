"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { EtatChoix } from "../domain/types";
import { deplacer } from "../domain/rules";
import { formatDateHeure, formatRang } from "../domain/format";
import { validerClassement } from "../server/actions";
import { TableClassement } from "./TableClassement";

type Props = { etat: Extract<EtatChoix, { statut: "ouvert" | "ferme" }> };

export function FormulaireClassement({ etat }: Props) {
  const [ordre, setOrdre] = useState(etat.filieres);
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState("");
  const [enCours, demarrer] = useTransition();
  const [versionVue, setVersionVue] = useState(etat.version);
  if (etat.version !== versionVue) {
    setVersionVue(etat.version);
    setOrdre(etat.filieres);
  }
  const aFocaliser = useRef<{ id: string; sens: -1 | 1 } | null>(null);
  useEffect(() => {
    const cible = aFocaliser.current;
    if (!cible) return;
    aFocaliser.current = null;
    const ligne = document.querySelector(`[data-filiere="${CSS.escape(cible.id)}"]`);
    const bouton =
      ligne?.querySelector<HTMLButtonElement>(`[data-sens="${cible.sens}"]:enabled`) ??
      ligne?.querySelector<HTMLButtonElement>("[data-sens]:enabled");
    bouton?.focus();
  }, [ordre]);
  const ferme = etat.statut === "ferme";
  const modifie = ordre.some((f, i) => f.id !== etat.filieres[i]?.id);
  const validable = !ferme && !enCours && (modifie || etat.version === 0);

  function surDeplacement(index: number, sens: -1 | 1) {
    const suivant = deplacer(ordre, index, sens);
    aFocaliser.current = { id: ordre[index].id, sens };
    setOrdre(suivant);
    setErreur("");
    setAnnonce(`${ordre[index].nom} : ${formatRang(index + sens)} choix`);
  }

  function reinitialiser() {
    setOrdre(etat.filieres);
    setErreur("");
  }

  function valider() {
    demarrer(async () => {
      try {
        const r = await validerClassement(
          ordre.map((f) => f.id),
          etat.version,
        );
        setErreur(r.ok ? "" : r.message);
      } catch {
        setErreur("Envoi impossible. Vérifiez votre connexion puis réessayez.");
      }
    });
  }

  const joursRestants = Math.max(
    0,
    Math.ceil((Date.parse(etat.clotureLe) - Date.now()) / (1000 * 60 * 60 * 24)),
  );

  return (
    <>
      <TableClassement filieres={ordre} bloque={ferme || enCours} onDeplacer={surDeplacement} />
      <p className="sr-only" aria-live="polite">
        {annonce}
      </p>

      {modifie && (
        <p className="mt-3 text-[0.8125rem] font-medium text-[#92400E]">
          ● Modifications non enregistrées
        </p>
      )}

      <div className="mt-4 flex flex-col gap-2">
        <button
          type="button"
          className="min-h-11 w-full rounded-md border border-[#cfd8e3] bg-white font-medium text-[#26313d] enabled:cursor-pointer disabled:opacity-50"
          disabled={ferme || enCours || !modifie}
          onClick={reinitialiser}
        >
          Réinitialiser
        </button>
        <button
          type="button"
          className="min-h-12 w-full rounded-md bg-[#174882] font-medium text-white enabled:cursor-pointer disabled:bg-[#dde2e9] disabled:text-[#5d6878] focus-visible:outline-3 focus-visible:outline-[#174882]"
          disabled={!validable}
          onClick={valider}
        >
          {enCours ? "Envoi en cours…" : "Valider mon classement"}
        </button>
      </div>

      {erreur && (
        <p className="mt-3 text-center text-sm text-[#a11d1d]" role="alert">
          {erreur}
        </p>
      )}

      <p className="mt-3 text-center text-[0.8125rem] text-[#4f5d73]" role="status">
        {ferme
          ? "La période est fermée : le classement n’est plus modifiable."
          : modifie
            ? "Modifiez l’ordre pour enregistrer un nouveau classement."
            : etat.valideLe
              ? `Classement validé le ${formatDateHeure(etat.valideLe)}. Vous pouvez le modifier jusqu’au ${formatDateHeure(etat.clotureLe)}.`
              : `À valider avant le ${formatDateHeure(etat.clotureLe)}.`}
      </p>

      <div className="mt-4 space-y-1 border-t border-[#cfd8e3] pt-3 text-[0.75rem] leading-relaxed text-[#6b7b8c]">
        <p>Votre classement n’est enregistré qu’après validation.</p>
        <p>Clôture : {formatDateHeure(etat.clotureLe)}.</p>
        {!ferme && joursRestants > 0 && (
          <p>{joursRestants} jour{joursRestants > 1 ? "s" : ""} restant{joursRestants > 1 ? "s" : ""}.</p>
        )}
        {ferme ? (
          <>
            <p>Campagne clôturée le {formatDateHeure(etat.clotureLe)}.</p>
            <p>Période d’orientation fermée.</p>
            {etat.valideLe && (
              <p>
                Votre classement, validé le {formatDateHeure(etat.valideLe)}, est enregistré et ne peut plus être modifié.
              </p>
            )}
          </>
        ) : modifie ? (
          <p>Classement non validé. Validez-le avant le {formatDateHeure(etat.clotureLe)} pour qu’il soit pris en compte.</p>
        ) : etat.valideLe ? (
          <p>Classement validé le {formatDateHeure(etat.valideLe)}. Vous pouvez le modifier jusqu’au {formatDateHeure(etat.clotureLe)}.</p>
        ) : (
          <p>Classement non validé. Validez-le avant le {formatDateHeure(etat.clotureLe)} pour qu’il soit pris en compte.</p>
        )}
        <p>Le dernier classement validé avant la clôture est celui pris en compte.</p>
        <p>Une confirmation est envoyée par email institutionnel.</p>
        <p>Les décisions d’affectation restent celles de la scolarité.</p>
      </div>
    </>
  );
}