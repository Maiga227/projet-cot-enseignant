"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

export type SupportMenuItem = {
  label: string;
  href?: string;
  onClick?: () => void;
  danger?: boolean;
  separatorBefore?: boolean;
};

export function ActionMenu({
  x,
  y,
  label,
  items,
  onClose,
}: {
  x: number;
  y: number;
  label: string;
  items: SupportMenuItem[];
  onClose: () => void;
}) {
  const menuRef = useRef<HTMLDivElement>(null);
  const [pos, setPos] = useState<{ left: number; top: number } | null>(null);

  useEffect(() => {
    const menu = menuRef.current;
    if (!menu) return;
    const marge = 8;
    const largeur = menu.offsetWidth;
    const hauteur = menu.offsetHeight;
    const left = Math.max(marge, Math.min(x, window.innerWidth - largeur - marge));
    const top = Math.max(marge, Math.min(y, window.innerHeight - hauteur - marge));
    setPos({ left, top });
    menu.querySelector<HTMLElement>('[role="menuitem"]')?.focus({ preventScroll: true });
  }, [x, y]);

  if (typeof document === "undefined") return null;

  const surTouche = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const menu = menuRef.current;
    if (!menu) return;
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
      return;
    }
    if (event.key === "Tab") {
      onClose();
      return;
    }
    if (!["ArrowDown", "ArrowUp", "Home", "End"].includes(event.key)) return;
    event.preventDefault();
    const noeuds = Array.from(menu.querySelectorAll<HTMLElement>('[role="menuitem"]'));
    if (noeuds.length === 0) return;
    const index = noeuds.indexOf(document.activeElement as HTMLElement);
    let suivant = 0;
    if (event.key === "ArrowDown") suivant = index < 0 ? 0 : (index + 1) % noeuds.length;
    else if (event.key === "ArrowUp") suivant = index < 0 ? noeuds.length - 1 : (index - 1 + noeuds.length) % noeuds.length;
    else if (event.key === "End") suivant = noeuds.length - 1;
    else if (event.key === "Home") suivant = 0;
    noeuds[suivant]?.focus();
  };

  return createPortal(
    <>
      <button
        type="button"
        aria-label="Fermer le menu"
        tabIndex={-1}
        onClick={onClose}
        className="fixed inset-0 z-[var(--z-popover-backdrop)] cursor-default bg-transparent"
      />
      <div
        ref={menuRef}
        role="menu"
        aria-label={label}
        onKeyDown={surTouche}
        style={{
          left: pos?.left ?? x,
          top: pos?.top ?? y,
          visibility: pos ? "visible" : "hidden",
        }}
        className="fixed z-[var(--z-popover)] min-w-[200px] max-w-[min(260px,calc(100vw-16px))] overflow-hidden rounded-xl border border-[#d6dde6] bg-white py-1 shadow-[0_16px_40px_rgba(12,26,45,0.22)]"
      >
        {items.map((item, index) =>
          item.href ? (
            <a
              key={`${item.label}-${index}`}
              href={item.href}
              role="menuitem"
              onClick={onClose}
              className={`flex min-h-11 w-full items-center px-4 text-left text-sm font-medium outline-none hover:bg-[#EEF1F6] focus-visible:bg-[#EEF1F6] ${
                item.separatorBefore ? "mt-1 border-t border-[#e3e8ef] pt-1" : ""
              } ${item.danger ? "text-[#B42318]" : "text-[#16202b]"}`}
            >
              {item.label}
            </a>
          ) : (
            <button
              key={`${item.label}-${index}`}
              type="button"
              role="menuitem"
              onClick={() => {
                onClose();
                item.onClick?.();
              }}
              className={`flex min-h-11 w-full items-center px-4 text-left text-sm font-medium outline-none hover:bg-[#EEF1F6] focus-visible:bg-[#EEF1F6] ${
                item.separatorBefore ? "mt-1 border-t border-[#e3e8ef] pt-1" : ""
              } ${item.danger ? "text-[#B42318]" : "text-[#16202b]"}`}
            >
              {item.label}
            </button>
          ),
        )}
      </div>
    </>,
    document.body,
  );
}
