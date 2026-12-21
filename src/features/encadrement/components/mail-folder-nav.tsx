"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import {
  IconArchive,
  IconBack,
  IconChevronRight,
  IconCompose,
  IconDraft,
  IconInbox,
  IconLabel,
  IconSend,
  IconStar,
  IconTrash,
} from "./icons";
import type { MailCounters, MailDossierId, MailLibelleId } from "../domain/mail";
import { urlListeMail } from "../domain/mail";

const DOSSIER_LABEL: Record<MailDossierId, string> = {
  reception: "Réception",
  suivis: "Suivis",
  envoyes: "Envoyés",
  brouillons: "Brouillons",
  archives: "Archives",
  corbeille: "Corbeille",
};

const DOSSIER_ICON: Record<MailDossierId, React.ComponentType<{ size?: number }>> = {
  reception: IconInbox,
  suivis: IconStar,
  envoyes: IconSend,
  brouillons: IconDraft,
  archives: IconArchive,
  corbeille: IconTrash,
};

const LIBELLE_LABEL: Record<MailLibelleId, string> = {
  encadres: "Encadrés",
  administration: "Administration",
};

const LIBELLES: MailLibelleId[] = ["encadres", "administration"];
const DOSSIERS: MailDossierId[] = [
  "reception",
  "suivis",
  "envoyes",
  "brouillons",
  "archives",
  "corbeille",
];

export function MailRail({
  counters,
  dossierActif,
  libelleActif,
  mode,
  userId,
  basePath = "/enseignant/messages",
}: {
  counters: MailCounters;
  dossierActif: MailDossierId;
  libelleActif?: MailLibelleId | null;
  mode: "list" | "thread";
  userId: string;
  basePath?: string;
}) {
  const storageKey = `uconnect:mail-rail:${userId}`;
  const [expanded, setExpanded] = useState(true);
  const [prepared, setPrepared] = useState(false);

  useEffect(() => {
    let stored: string | null = null;
    try {
      stored = window.localStorage.getItem(storageKey);
    } catch {
      stored = null;
    }
    if (stored === "open") setExpanded(true);
    else if (stored === "closed") setExpanded(false);
    else {
      const large = window.matchMedia("(min-width: 1200px)").matches;
      setExpanded(mode === "list" && large);
    }
    setPrepared(true);
  }, [storageKey, mode]);

  function toggle() {
    const next = !expanded;
    setExpanded(next);
    try {
      window.localStorage.setItem(storageKey, next ? "open" : "closed");
    } catch {
      /* préférence non persistée */
    }
  }

  function badgeDossier(id: MailDossierId): number | null {
    if (id === "reception") return counters.non_lus > 0 ? counters.non_lus : null;
    if (id === "brouillons") return counters.brouillons > 0 ? counters.brouillons : null;
    if (id === "suivis") {
      const c = counters.dossiers.find((d) => d.id === id);
      return c && c.non_lus > 0 ? c.non_lus : null;
    }
    return null;
  }

  return (
    <aside
      className={`mailRail ${expanded ? "mailRailOpen" : "mailRailCollapsed"}${
        prepared ? "" : " mailRailPreparing"
      }`}
      aria-label="Dossiers et libellés"
    >
      {expanded ? (
        <div className="mailRailHead">
          <span className="mailRailTitle">Messagerie</span>
          <button
            type="button"
            className="mailIconBtn"
            aria-label="Réduire le panneau des dossiers"
            title="Réduire"
            onClick={toggle}
          >
            <IconBack size={20} />
          </button>
        </div>
      ) : (
        <div className="mailRailHead mailRailHeadCollapsed">
          <button
            type="button"
            className="mailIconBtn"
            aria-label="Déplier le panneau des dossiers"
            title="Déplier"
            onClick={toggle}
          >
            <IconChevronRight size={20} />
          </button>
        </div>
      )}

      <Link
        href={`${basePath}/nouveau`}
        className={`mailRailCompose ${expanded ? "" : "mailRailComposeRound"}`}
        aria-label="Nouveau message"
        title="Nouveau message"
      >
        <IconCompose size={expanded ? 20 : 22} />
        {expanded ? <span>Nouveau message</span> : null}
      </Link>

      <nav aria-label="Dossiers de messagerie" className="mailRailNav">
        <ul className="mailRailList">
          {DOSSIERS.map((d) => {
            const Icon = DOSSIER_ICON[d];
            const actif = d === dossierActif && !libelleActif;
            const badge = badgeDossier(d);
            return (
              <li key={d}>
                <Link
                  href={urlListeMail({ dossier: d }, "", basePath)}
                  className={`mailRailItem ${actif ? "mailRailItemActive" : ""}`}
                  aria-current={actif ? "page" : undefined}
                  aria-label={badge ? `${DOSSIER_LABEL[d]}, ${badge} non lu${badge > 1 ? "s" : ""}` : DOSSIER_LABEL[d]}
                  title={DOSSIER_LABEL[d]}
                >
                  <span className="mailRailIcon">
                    <Icon size={21} />
                    {badge !== null && !expanded ? (
                      <span className="mailRailBadgeDot" aria-hidden="true">
                        {badge > 99 ? "99+" : badge}
                      </span>
                    ) : null}
                  </span>
                  {expanded ? (
                    <>
                      <span className="mailRailLabel">{DOSSIER_LABEL[d]}</span>
                      {badge !== null ? <span className="mailRailBadge">{badge > 99 ? "99+" : badge}</span> : null}
                    </>
                  ) : null}
                </Link>
              </li>
            );
          })}
        </ul>

        <p className="mailRailSection">Libellés</p>
        <ul className="mailRailList">
          {LIBELLES.map((l) => {
            const actif = libelleActif === l;
            return (
              <li key={l}>
                <Link
                  href={urlListeMail({ libelle: l }, "", basePath)}
                  className={`mailRailItem ${actif ? "mailRailItemActive" : ""}`}
                  aria-current={actif ? "page" : undefined}
                  aria-label={LIBELLE_LABEL[l]}
                  title={LIBELLE_LABEL[l]}
                >
                  <span className="mailRailIcon">
                    <IconLabel size={21} />
                  </span>
                  {expanded ? <span className="mailRailLabel">{LIBELLE_LABEL[l]}</span> : null}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
    </aside>
  );
}
