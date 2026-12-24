"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import type { EtatCampagne } from "../domain/types";
import { deplacer } from "../domain/rules";
import { formatDateHeure, formatRang } from "../domain/format";
import { validerClassement } from "../server/actions";
import { BandeEtat } from "./BandeEtat";
import { TableClassement } from "./TableClassement";
import { TableLecture } from "./TableLecture";
import { EnTete } from "./EnTete";

type Props = { etat: EtatCampagne; titre?: string; maintenant: Date };

const BLEU = "#1B4F8F";
/** Position du pop-up : juste sous la barre bleue. */
const SOUS_BARRE = "calc(56px + env(safe-area-inset-top, 0px))";

export function FormulaireClassement({ etat, titre, maintenant }: Props) {
  const [ordre, setOrdre] = useState(etat.filieres);
  const [flash, setFlash] = useState<string[]>([]);
  const [annonce, setAnnonce] = useState("");
  const [erreur, setErreur] = useState("");
  const [erreurPopup, setErreurPopup] = useState("");
  const [confirmation, setConfirmation] = useState(false);
  const [visible, setVisible] = useState(false);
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

  // Pop-up : montage puis glissement depuis le haut.
  useEffect(() => {
    if (!confirmation) return;
    const t = setTimeout(() => setVisible(true), 10);
    return () => clearTimeout(t);
  }, [confirmation]);

  const valide = etat.statut === "valide";
  const modifie = ordre.some((f, i) => f.id !== etat.filieres[i]?.id);

  function fermerPopup() {
    setVisible(false);
    setConfirmation(false);
    setErreurPopup("");
  }

  useEffect(() => {
    if (!confirmation) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setVisible(false);
        setConfirmation(false);
        setErreurPopup("");
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [confirmation]);

  function surDeplacement(index: number, sens: -1 | 1) {
    const suivant = deplacer(ordre, index, sens);
    const bouges = [ordre[index].id, ordre[index + sens].id];
    aFocaliser.current = { id: ordre[index].id, sens };
    setOrdre(suivant);
    setFlash(bouges);
    window.setTimeout(() => setFlash([]), 150);
    setErreur("");
    setAnnonce(`${ordre[index].nom} est maintenant ${formatRang(index + sens)}`);
  }

  function reinitialiser() {
    setOrdre(etat.filieres);
    setErreur("");
    setAnnonce("Ordre initial rétabli");
  }

  function confirmer() {
    demarrer(async () => {
      try {
        const r = await validerClassement(
          ordre.map((f) => f.id),
          etat.version,
        );
        if (r.ok) {
          fermerPopup();
          setErreur("");
          setAnnonce("Classement validé");
        } else {
          setErreurPopup(r.message);
        }
      } catch {
        setErreurPopup("Problème de connexion. Vérifiez votre réseau puis réessayez.");
      }
    });
  }

  return (
    <div className="flex min-h-0 flex-1 flex-col">
      <EnTete
        titre={titre}
        statut={etat.statut}
        ouvertureLe={etat.ouvertureLe}
        clotureLe={etat.clotureLe}
        maintenant={maintenant}
        action={
          !valide ? (
            <button
              type="button"
              onClick={() => {
                setErreurPopup("");
                setConfirmation(true);
              }}
              disabled={enCours}
              className="cf-validate-top shrink-0 cursor-pointer rounded-[8px] px-3.5 text-[13px] font-semibold leading-none text-white disabled:opacity-65"
              style={{ backgroundColor: BLEU, height: 36, minWidth: 44 }}
            >
              Valider
            </button>
          ) : undefined
        }
      />

      {valide ? (
        <div className="flex min-h-0 flex-1 flex-col">
          <TableLecture filieres={ordre} />
        </div>
      ) : (
        <div className="flex min-h-0 flex-1 flex-col">
          <TableClassement
            filieres={ordre}
            bloque={enCours}
            flash={flash}
            onDeplacer={surDeplacement}
          />
        </div>
      )}

      <p className="sr-only" aria-live="polite">
        {annonce}
      </p>

      <div className="cf-actions shrink-0 px-4 pb-2 pt-2">
        {!valide && modifie && (
          <div className="mb-2 flex items-center justify-center gap-2">
            <span className="text-[0.75rem] font-bold text-[#92400E]">● Modifications non enregistrées</span>
            <button
              type="button"
              onClick={reinitialiser}
              className="cursor-pointer text-[0.75rem] font-bold text-[#1B4F8F] underline-offset-2 hover:underline"
            >
              Réinitialiser
            </button>
          </div>
        )}

        {!valide && (
          <div className="mt-2 -mx-4">
            <BandeEtat ton="jaune">
              Classement non validé. Validez-le avant le {formatDateHeure(etat.clotureLe)}. Une fois validé,
              il ne pourra plus être modifié.
            </BandeEtat>
          </div>
        )}

        {valide && etat.valideLe && (
          <div className="-mx-4 mt-1">
            <BandeEtat ton="vert">
              Classement validé le {formatDateHeure(etat.valideLe)}. Il ne peut plus être modifié.
            </BandeEtat>
          </div>
        )}

        {erreur && (
          <p className="mt-2 text-[0.8125rem] text-[#9B221A]" role="alert">
            {erreur}
          </p>
        )}

        <p className="cf-note mt-2 text-center text-[0.6875rem] leading-snug text-[#5F6B7A]">
          Une confirmation est envoyée par email institutionnel. Les décisions d’affectation restent
          celles de la scolarité.
        </p>
      </div>

      {confirmation && (
        <>
          <div
            className={`app-popup-backdrop fixed transition-opacity duration-300 ${visible ? "opacity-100" : "opacity-0"}`}
            style={{
              zIndex: "var(--z-popup-backdrop)",
              top: SOUS_BARRE,
              bottom: 0,
              left: "50%",
              transform: "translateX(-50%)",
              width: "100%",
              maxWidth: "430px",
              backgroundColor: "rgba(243,246,250,0.72)",
            }}
            onClick={fermerPopup}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="titre-confirmation"
            className="app-popup fixed left-0 right-0 mx-auto w-full max-w-[430px] transition-transform duration-[280ms] ease-out"
            data-visible={visible ? "true" : "false"}
            style={{
              zIndex: "var(--z-popup)",
              top: SOUS_BARRE,
              transform: visible ? "translateY(0)" : "translateY(-100%)",
            }}
          >
            <div className="app-popup-card app-popup-card-pad max-h-[calc(100svh-90px)] overflow-y-auto rounded-b-[20px] bg-white px-4 pb-4 pt-3 shadow-[0_14px_30px_rgba(27,79,143,0.28)]">
              <h2 id="titre-confirmation" className="text-[20px] font-bold text-[#111827]">
                Valider définitivement ?
              </h2>
              <p className="mt-1 text-[0.8125rem] text-[#4B5563]">
                Une fois validé, votre classement ne pourra plus être modifié.
              </p>

              <ul className="mt-3">
                {ordre.map((f, i) => (
                  <li
                    key={f.id}
                    className="flex items-baseline gap-3 border-t border-[#E3E8EF] py-2 text-[0.875rem]"
                  >
                    <span className="w-9 shrink-0 font-bold text-[#10233f]">{formatRang(i)}</span>
                    <span className="text-[#26313d]">{f.nom}</span>
                  </li>
                ))}
              </ul>

              {erreurPopup && (
                <p className="mt-2 text-[0.8125rem] text-[#9B221A]" role="alert">
                  {erreurPopup}
                </p>
              )}

              <div className="mt-3 flex gap-2">
                <button
                  type="button"
                  onClick={fermerPopup}
                  className="h-12 flex-1 cursor-pointer rounded-[10px] border-[1.5px] bg-white text-[16px] font-semibold"
                  style={{ borderColor: BLEU, color: BLEU }}
                >
                  Annuler
                </button>
                <button
                  type="button"
                  onClick={confirmer}
                  disabled={enCours}
                  className="h-12 flex-1 cursor-pointer rounded-[10px] text-[16px] font-semibold text-white disabled:opacity-65"
                  style={{ backgroundColor: BLEU }}
                >
                  {enCours ? "Envoi…" : "Confirmer"}
                </button>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
