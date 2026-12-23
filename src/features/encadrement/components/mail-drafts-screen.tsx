"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type KeyboardEvent as ReactKeyboardEvent,
} from "react";
import { createPortal } from "react-dom";
import {
  IconBack,
  IconCompose,
  IconMail,
  IconMore,
  IconSearch,
  IconTrash,
} from "./icons";
import { MailRail } from "./mail-folder-nav";
import { MailToastHost } from "./mail-toast-host";
import { MailFooter, useOnline } from "./ui";
import { api } from "../api/client";
import type {
  MailBrouillonsResponse,
  MailBrouillonView,
  MailCounters,
} from "../domain/mail";

function pluriel(n: number, singulier: string, plurielMot: string): string {
  return `${n} ${n > 1 ? plurielMot : singulier}`;
}

function texteDestinataires(b: MailBrouillonView): string | null {
  const noms = b.destinataires.map((d) => d.nom).filter(Boolean);
  if (noms.length === 0) return null;
  if (noms.length <= 2) return `À : ${noms.join(", ")}`;
  return `À : ${noms[0]}, ${noms[1]} +${noms.length - 2}`;
}

function libelleAction(b: MailBrouillonView): string {
  const nom = b.destinataires[0]?.nom;
  return nom ? `Actions du brouillon à ${nom}` : "Actions du brouillon";
}

type ToastState = {
  message: string;
  actionLabel?: string;
  onAction?: () => void;
};

function DraftRowActions({
  brouillon,
  basePath,
  online,
  onSupprimer,
}: {
  brouillon: MailBrouillonView;
  basePath: string;
  online: boolean;
  onSupprimer: () => void;
}) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [pos, setPos] = useState<{ top: number; left: number; width: number } | null>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  const menuRef = useRef<HTMLDivElement>(null);
  const menuId = useId();

  const fermer = useCallback((rendreFocus = true) => {
    setOpen(false);
    if (rendreFocus) triggerRef.current?.focus({ preventScroll: true });
  }, []);

  const place = useCallback(() => {
    const el = triggerRef.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    const vw = window.innerWidth;
    const vh = window.innerHeight;
    const width = Math.min(236, vw - 16);
    const menuH = online ? 112 : 148;
    let left = r.right - width;
    left = Math.max(8, Math.min(left, vw - width - 8));
    let top = r.bottom + 4;
    if (top + menuH > vh - 8 && r.top - menuH - 4 > 8) top = r.top - menuH - 4;
    setPos({ top, left, width });
  }, [online]);

  useLayoutEffect(() => {
    if (!open) return;
    place();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onScroll = () => place();
    const onResize = () => place();
    window.addEventListener("scroll", onScroll, true);
    window.addEventListener("resize", onResize);
    const raf = requestAnimationFrame(() => {
      const first = menuRef.current?.querySelector<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      );
      first?.focus({ preventScroll: true });
    });
    const onDocKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        fermer();
      }
    };
    document.addEventListener("keydown", onDocKey);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("scroll", onScroll, true);
      window.removeEventListener("resize", onResize);
      document.removeEventListener("keydown", onDocKey);
    };
  }, [open, place, fermer]);

  function onMenuKeyDown(e: ReactKeyboardEvent<HTMLDivElement>) {
    const items = Array.from(
      menuRef.current?.querySelectorAll<HTMLButtonElement>(
        '[role="menuitem"]:not(:disabled)',
      ) ?? [],
    );
    if (items.length === 0) return;
    const index = items.indexOf(document.activeElement as HTMLButtonElement);
    if (e.key === "ArrowDown") {
      e.preventDefault();
      items[(index + 1 + items.length) % items.length].focus();
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      items[(index - 1 + items.length) % items.length].focus();
    } else if (e.key === "Home") {
      e.preventDefault();
      items[0].focus();
    } else if (e.key === "End") {
      e.preventDefault();
      items[items.length - 1].focus();
    } else if (e.key === "Tab") {
      e.preventDefault();
      const next = index + (e.shiftKey ? -1 : 1);
      items[(next + items.length) % items.length].focus();
    }
  }

  return (
    <div className="mailDraftActionWrap">
      <button
        ref={triggerRef}
        type="button"
        className="mailDraftMore"
        aria-label={libelleAction(brouillon)}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? menuId : undefined}
        onClick={() => setOpen((v) => !v)}
        onKeyDown={(e) => {
          if (e.key === "Enter" || e.key === " " || e.key === "ArrowDown") {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        <IconMore size={20} />
      </button>

      {open && pos
        ? createPortal(
            <>
              <div
                className="mailDraftMenuBackdrop"
                aria-hidden="true"
                onMouseDown={(e) => {
                  e.preventDefault();
                  fermer();
                }}
              />
              <div
                ref={menuRef}
                id={menuId}
                role="menu"
                aria-label={libelleAction(brouillon)}
                className="mailMenu mailDraftMenu"
                style={{
                  position: "fixed",
                  top: pos.top,
                  left: pos.left,
                  width: pos.width,
                  zIndex: 86,
                }}
                onKeyDown={onMenuKeyDown}
              >
                <button
                  type="button"
                  role="menuitem"
                  className="mailMenuItem"
                  onClick={() => {
                    setOpen(false);
                    router.push(`${basePath}/nouveau?brouillon=${encodeURIComponent(brouillon.id)}`);
                  }}
                >
                  <IconCompose size={18} />
                  <span>Ouvrir le brouillon</span>
                </button>
                <button
                  type="button"
                  role="menuitem"
                  className="mailMenuItem mailMenuDanger"
                  disabled={!online}
                  onClick={() => {
                    if (!online) return;
                    setOpen(false);
                    onSupprimer();
                  }}
                >
                  <IconTrash size={18} />
                  <span>Supprimer</span>
                </button>
                {!online ? (
                  <p className="mailMenuHint" role="status">
                    Connexion requise pour supprimer
                  </p>
                ) : null}
              </div>
            </>,
            document.body,
          )
        : null}
    </div>
  );
}

export function MailDraftsScreen({
  brouillons,
  counters,
  userId,
  initialSearch = "",
  basePath = "/enseignant/messages",
}: {
  brouillons: MailBrouillonsResponse;
  counters: MailCounters;
  userId: string;
  initialSearch?: string;
  basePath?: string;
}) {
  const online = useOnline();
  const [items, setItems] = useState<MailBrouillonView[]>(brouillons.donnees);
  const [search, setSearch] = useState(initialSearch);
  const [toast, setToast] = useState<ToastState | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const toastTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const annulerRef = useRef<HTMLButtonElement>(null);
  const supprimerVidesRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    setItems(brouillons.donnees);
  }, [brouillons]);

  useEffect(() => {
    return () => {
      if (toastTimer.current) clearTimeout(toastTimer.current);
    };
  }, []);

  useEffect(() => {
    if (!confirmOpen) return;
    const raf = requestAnimationFrame(() => annulerRef.current?.focus({ preventScroll: true }));
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setConfirmOpen(false);
        supprimerVidesRef.current?.focus({ preventScroll: true });
      }
    };
    document.addEventListener("keydown", onKey);
    return () => {
      cancelAnimationFrame(raf);
      document.removeEventListener("keydown", onKey);
    };
  }, [confirmOpen]);

  function afficherToast(next: ToastState | null, duree = 6000) {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(next);
    if (next) {
      toastTimer.current = setTimeout(() => setToast(null), duree);
    }
  }

  const vides = useMemo(() => items.filter((b) => b.vide), [items]);
  const total = items.length;
  const nombreVides = vides.length;

  const liveCounters = useMemo<MailCounters>(
    () => ({
      ...counters,
      brouillons: total,
      dossiers: counters.dossiers.map((d) =>
        d.id === "brouillons" ? { ...d, total } : d,
      ),
    }),
    [counters, total],
  );

  const brouillonsFiltres = useMemo(() => {
    const needle = search.trim().toLowerCase();
    if (!needle) return items;
    return items.filter((b) =>
      `${b.objet} ${b.apercu} ${b.destinataires.map((d) => d.nom).join(" ")}`
        .toLowerCase()
        .includes(needle),
    );
  }, [items, search]);

  const sousTitre = `${pluriel(total, "brouillon", "brouillons")}${
    nombreVides > 0 ? ` · ${nombreVides} vide${nombreVides > 1 ? "s" : ""}` : ""
  }`;

  function reinitialiserToast() {
    if (toastTimer.current) clearTimeout(toastTimer.current);
    setToast(null);
  }

  async function restaurer(b: MailBrouillonView, index: number) {
    reinitialiserToast();
    const res = await api.restaurerBrouillon(b.id);
    if (!res.ok) {
      const expire = res.status === 410;
      afficherToast(
        {
          message: expire
            ? "Le délai d'annulation est expiré."
            : "La restauration est impossible. Réessayez.",
          actionLabel: expire ? undefined : "Réessayer",
          onAction: expire ? undefined : () => void restaurer(b, index),
        },
        8000,
      );
      return;
    }
    setItems((prev) => {
      if (prev.some((x) => x.id === b.id)) return prev;
      const next = [...prev];
      next.splice(Math.min(index, next.length), 0, b);
      return next;
    });
  }

  async function supprimerUn(b: MailBrouillonView, index: number) {
    if (!online) {
      afficherToast({ message: "Connexion requise pour supprimer." }, 4000);
      return;
    }
    reinitialiserToast();
    setItems((prev) => prev.filter((x) => x.id !== b.id));
    const res = await api.supprimerBrouillon(b.id);
    if (!res.ok) {
      setItems((prev) => {
        if (prev.some((x) => x.id === b.id)) return prev;
        const next = [...prev];
        next.splice(Math.min(index, next.length), 0, b);
        return next;
      });
      afficherToast(
        {
          message: `Suppression impossible. ${res.message}`,
          actionLabel: "Réessayer",
          onAction: () => void supprimerUn(b, index),
        },
        8000,
      );
      return;
    }
    afficherToast(
      {
        message: "Brouillon supprimé",
        actionLabel: "Annuler",
        onAction: () => void restaurer(b, index),
      },
      6000,
    );
  }

  function fermerConfirmation() {
    setConfirmOpen(false);
    supprimerVidesRef.current?.focus({ preventScroll: true });
  }

  async function confirmerSuppressionVides() {
    if (!online) {
      fermerConfirmation();
      afficherToast({ message: "Connexion requise pour supprimer." }, 4000);
      return;
    }
    const snapshot = items;
    setConfirmOpen(false);
    setBusy(true);
    setItems((prev) => prev.filter((b) => !b.vide));
    const res = await api.supprimerBrouillons({ vides: true });
    setBusy(false);
    if (!res.ok) {
      setItems(snapshot);
      supprimerVidesRef.current?.focus({ preventScroll: true });
      afficherToast(
        {
          message: `Suppression impossible. ${res.message}`,
          actionLabel: "Réessayer",
          onAction: () => void confirmerSuppressionVides(),
        },
        8000,
      );
      return;
    }
    const n = res.data.supprimes;
    afficherToast(
      n > 0
        ? { message: `${pluriel(n, "brouillon", "brouillons")} supprimé${n > 1 ? "s" : ""}` }
        : { message: "Aucun brouillon vide à supprimer." },
      6000,
    );
  }

  return (
    <div className="mailPage">
      <div className="mailPageBody">
        <MailRail
          counters={liveCounters}
          dossierActif="brouillons"
          mode="list"
          userId={userId}
          basePath={basePath}
        />

        <main className="mailContent">
          <header className="mailContentHead">
            <div className="mailHeaderTop">
              <div className="mailHeaderTitleWrap">
                <Link href={basePath} className="mailBackLink mailMobileOnly">
                  <IconBack size={18} />
                  <span>Messagerie</span>
                </Link>
                <nav className="mailBreadcrumb mailDesktopOnly" aria-label="Fil d'Ariane">
                  <Link href={`${basePath}/reception`}>Messagerie</Link>
                  <span aria-hidden="true">›</span>
                  <b>Brouillons</b>
                </nav>
                <h1 className="mailPageTitle">Brouillons</h1>
                <p className="mailSubtitle">{sousTitre}</p>
              </div>

              <div className="mailHeaderTools mailDesktopOnly">
                <div className="mailSearchPill mailSearchDesktop" role="search">
                  <IconSearch size={19} />
                  <input
                    type="search"
                    className="mailSearchInput"
                    placeholder="Rechercher"
                    aria-label="Rechercher dans les brouillons"
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                  />
                </div>
              </div>
            </div>
          </header>

          <div className="mailListSurface mailDraftSurface">
            {nombreVides > 0 ? (
              <div className="mailDraftCleanup" role="region" aria-label="Nettoyage des brouillons vides">
                <span className="mailDraftCleanupCount">
                  {pluriel(nombreVides, "brouillon", "brouillons")} vide
                  {nombreVides > 1 ? "s" : ""}
                </span>
                {online ? (
                  <button
                    ref={supprimerVidesRef}
                    type="button"
                    className="mailDraftCleanupBtn"
                    disabled={busy}
                    onClick={() => setConfirmOpen(true)}
                  >
                    Les supprimer
                  </button>
                ) : (
                  <span className="mailDraftOffline" role="status">
                    Connexion requise pour supprimer
                  </span>
                )}
              </div>
            ) : null}

            {brouillonsFiltres.length === 0 ? (
              <div className="mailEmpty">
                <IconMail size={32} />
                <p>
                  {search.trim()
                    ? "Aucun brouillon ne correspond à votre recherche."
                    : "Aucun brouillon"}
                </p>
              </div>
            ) : (
              <ul className="mailRows mailDraftRows">
                {brouillonsFiltres.map((b) => {
                  const destinatairesTexte = texteDestinataires(b);
                  const index = items.findIndex((x) => x.id === b.id);
                  const initiales = b.destinataires[0]?.initiales || "BR";
                  return (
                    <li key={b.id} className="mailDraftRow">
                      <Link
                        href={`${basePath}/nouveau?brouillon=${encodeURIComponent(b.id)}`}
                        className="mailDraftLink"
                      >
                        <span className="mailAvatar mailDraftAvatar" aria-hidden="true">
                          {initiales}
                        </span>
                        <span className="mailDraftBody">
                          <span className="mailDraftTop">
                            <span
                              className={`mailDraftRecipient ${
                                destinatairesTexte ? "" : "mailDraftMuted mailDraftItalic"
                              }`}
                            >
                              {destinatairesTexte ?? "À : (Sans destinataire)"}
                            </span>
                            <span className="mailDraftDate">{b.date_label}</span>
                          </span>
                          <span
                            className={`mailDraftSubject ${
                              b.objet_vide ? "mailDraftMuted" : ""
                            }`}
                          >
                            {b.objet_vide ? "(Sans objet)" : b.objet}
                          </span>
                          <span
                            className={`mailDraftPreview ${
                              b.apercu ? "" : "mailDraftMuted mailDraftItalic"
                            }`}
                          >
                            {b.apercu || "Brouillon vide"}
                          </span>
                        </span>
                      </Link>
                      <DraftRowActions
                        brouillon={b}
                        basePath={basePath}
                        online={online}
                        onSupprimer={() => void supprimerUn(b, index)}
                      />
                    </li>
                  );
                })}
              </ul>
            )}
          </div>
        </main>
      </div>

      <div className="mailFoot">
        <MailFooter basePath={basePath} />
      </div>
      <MailToastHost />

      {toast ? (
        <div className="mailToastWrap">
          <div className="mailToastSimple mailDraftToast" role="status" aria-live="polite">
            <span>{toast.message}</span>
            <span className="mailDraftToastActions">
              {toast.actionLabel && toast.onAction ? (
                <button
                  type="button"
                  className="mailDraftToastAction"
                  onClick={() => {
                    const action = toast.onAction;
                    reinitialiserToast();
                    action?.();
                  }}
                >
                  {toast.actionLabel}
                </button>
              ) : null}
              <button
                type="button"
                className="mailDraftToastClose"
                aria-label="Fermer"
                onClick={() => reinitialiserToast()}
              >
                ×
              </button>
            </span>
          </div>
        </div>
      ) : null}

      {confirmOpen ? (
        <div className="mailDialogLayer">
          <div
            className="mailDialogBackdrop"
            aria-hidden="true"
            onClick={() => fermerConfirmation()}
          />
          <div
            className="mailDialog mailDraftConfirm"
            role="dialog"
            aria-modal="true"
            aria-labelledby="mail-draft-confirm-title"
            onKeyDown={(e) => {
              if (e.key !== "Tab") return;
              const focusables = [annulerRef.current, e.currentTarget.querySelector<HTMLButtonElement>(".mailDialogBtnDanger")].filter(
                (x): x is HTMLButtonElement => Boolean(x),
              );
              if (focusables.length === 0) return;
              const index = focusables.indexOf(document.activeElement as HTMLButtonElement);
              e.preventDefault();
              const next = index + (e.shiftKey ? -1 : 1);
              focusables[(next + focusables.length) % focusables.length].focus();
            }}
          >
            <h2 id="mail-draft-confirm-title" className="mailDialogTitle">
              Supprimer {pluriel(nombreVides, "brouillon", "brouillons")} vide
              {nombreVides > 1 ? "s" : ""} ?
            </h2>
            <p className="mailDraftConfirmText">Cette action est définitive.</p>
            <div className="mailDialogActions">
              <button
                ref={annulerRef}
                type="button"
                className="mailDialogBtn"
                onClick={() => fermerConfirmation()}
              >
                Annuler
              </button>
              <button
                type="button"
                className="mailDialogBtn mailDialogBtnDanger"
                disabled={busy}
                onClick={() => void confirmerSuppressionVides()}
              >
                Supprimer
              </button>
            </div>
          </div>
        </div>
      ) : null}
    </div>
  );
}
