"use client";

import { useEffect } from "react";
import {
  IconInbox,
  IconStar,
  IconSend,
  IconDraft,
  IconArchive,
  IconTrash,
  IconLabel,
  IconCompose,
} from "./icons";
import type { MailCounters, MailDossierId, MailLibelleId, MailFiltre } from "../domain/mail";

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

export function urlListeMail(params: {
  dossier?: MailDossierId | null | undefined;
  libelle?: MailLibelleId | null | undefined;
  filtre?: MailFiltre | null | undefined;
  q?: string | null | undefined;
  encadrement?: string | null | undefined;
}): string {
  const sp = new URLSearchParams();
  if (params.libelle) {
    sp.set("libelle", params.libelle);
  } else if (params.dossier && params.dossier !== "reception") {
    sp.set("dossier", params.dossier);
  }
  if (params.filtre) sp.set("filtre", params.filtre);
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.encadrement) sp.set("encadrement", params.encadrement);
  const qs = sp.toString();
  return qs ? `/enseignant/messages?${qs}` : "/enseignant/messages";
}

export function urlFilMail(
  filId: string,
  params: {
    dossier?: MailDossierId | null | undefined;
    libelle?: MailLibelleId | null | undefined;
    filtre?: MailFiltre | null | undefined;
    q?: string | null | undefined;
    encadrement?: string | null | undefined;
  },
): string {
  const sp = new URLSearchParams();
  if (params.libelle) {
    sp.set("libelle", params.libelle);
  } else if (params.dossier && params.dossier !== "reception") {
    sp.set("dossier", params.dossier);
  }
  if (params.filtre) sp.set("filtre", params.filtre);
  if (params.q && params.q.trim()) sp.set("q", params.q.trim());
  if (params.encadrement) sp.set("encadrement", params.encadrement);
  const qs = sp.toString();
  return qs ? `/enseignant/messages/${encodeURIComponent(filId)}?${qs}` : `/enseignant/messages/${encodeURIComponent(filId)}`;
}

export function MailFolderNav({
  counters,
  dossierActif,
  libelleActif,
  onSelect,
  onNewMessage,
  mobileOpen,
  onCloseMobile,
}: {
  counters: MailCounters;
  dossierActif: MailDossierId;
  libelleActif?: string;
  onSelect: (sel: { dossier?: MailDossierId; libelle?: MailLibelleId }) => void;
  onNewMessage: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
}) {
  useEffect(() => {
    if (!mobileOpen) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onCloseMobile();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [mobileOpen, onCloseMobile]);

  const compter = (id: MailDossierId) => counters.dossiers.find((d) => d.id === id);
  const nonLus = counters.non_lus;
  const brouillons = counters.brouillons;

  return (
    <>
      {mobileOpen ? (
        <button
          type="button"
          className="mailRailBackdrop"
          aria-label="Fermer le menu des dossiers"
          tabIndex={-1}
          onClick={onCloseMobile}
        />
      ) : null}
      <aside
        className={`mailRail ${mobileOpen ? "mailRailOpen" : ""}`}
        aria-label="Dossiers et libellés"
      >
        <div className="mailRailInner">
          <p className="mailRailTitle">Messagerie</p>
          <button type="button" className="mailNewBtn" onClick={onNewMessage}>
            <IconCompose size={20} />
            <span>Nouveau message</span>
          </button>
          <nav aria-label="Dossiers de messagerie">
            <ul className="mailNavList">
              {DOSSIERS.map((d) => {
                const Icon = DOSSIER_ICON[d];
                const actif = d === dossierActif && !libelleActif;
                const badge =
                  d === "reception"
                    ? nonLus > 0
                      ? nonLus
                      : null
                    : d === "brouillons" && brouillons > 0
                      ? brouillons
                      : compter(d)?.total
                        ? null
                        : null;
                return (
                  <li key={d}>
                    <button
                      type="button"
                      className={`mailNavItem ${actif ? "mailNavItemActive" : ""}`}
                      aria-current={actif ? "page" : undefined}
                      onClick={() => {
                        onSelect({ dossier: d });
                        onCloseMobile();
                      }}
                    >
                      <span className="mailNavIcon">
                        <Icon size={21} />
                      </span>
                      <span className="mailNavLabel">{DOSSIER_LABEL[d]}</span>
                      {badge !== null ? <span className="mailNavBadge">{badge > 99 ? "99+" : badge}</span> : null}
                    </button>
                  </li>
                );
              })}
            </ul>
            <p className="mailNavSection">Libellés</p>
            <ul className="mailNavList">
              {LIBELLES.map((l) => {
                const actif = libelleActif === l;
                return (
                  <li key={l}>
                    <button
                      type="button"
                      className={`mailNavItem ${actif ? "mailNavItemActive" : ""}`}
                      aria-current={actif ? "page" : undefined}
                      onClick={() => {
                        onSelect({ libelle: l });
                        onCloseMobile();
                      }}
                    >
                      <span className="mailNavIcon">
                        <IconLabel size={21} />
                      </span>
                      <span className="mailNavLabel">{LIBELLE_LABEL[l]}</span>
                    </button>
                  </li>
                );
              })}
            </ul>
          </nav>
        </div>
      </aside>
    </>
  );
}
