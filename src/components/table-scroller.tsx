"use client";

import { type CSSProperties, type ReactNode, useEffect, useRef, useState } from "react";

type Props = {
  /** Largeurs en % : identiques pour l'en-tête et pour les lignes. */
  cols: string[];
  /** La ligne d'en-tête (contenu du <thead>). */
  head: ReactNode;
  /** Les lignes (contenu du <tbody>). */
  children: ReactNode;
  tableClassName?: string;
  tableStyle?: CSSProperties;
  className?: string;
  /** Hauteur minimale de la section (ex. 112 px pour les deux tableaux sanctions). */
  minHeight?: number;
  /** Style de la section, par exemple { flex: "1 1 0" } pour partager la place. */
  style?: CSSProperties;
  ariaLabel?: string;
};

/**
 * Tableau à en-tête immobile.
 * L'en-tête est un frère du scroller : aucun rebond ne peut le déplacer.
 * Seules les lignes défilent, et seulement s'il y en a plus que de place.
 */
export function TableScroller({
  cols,
  head,
  children,
  tableClassName = "",
  tableStyle,
  className = "",
  minHeight,
  style,
  ariaLabel,
}: Props) {
  const bodyRef = useRef<HTMLDivElement>(null);
  const [fade, setFade] = useState(false);

  // Dégradé de bas tant qu'il reste des lignes cachées.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    const update = () => {
      setFade(el.scrollTop + el.clientHeight < el.scrollHeight - 2);
    };
    update();
    el.addEventListener("scroll", update, { passive: true });
    const ro = new ResizeObserver(update);
    ro.observe(el);
    return () => {
      el.removeEventListener("scroll", update);
      ro.disconnect();
    };
  }, [children]);

  // iOS < 16 : pas de overscroll-behavior, on bloque le rebond au touchstart.
  useEffect(() => {
    const el = bodyRef.current;
    if (!el) return;
    if (typeof CSS !== "undefined" && CSS.supports?.("overscroll-behavior", "none")) return;
    const onStart = () => {
      const max = el.scrollHeight - el.clientHeight;
      if (max <= 1) {
        el.scrollTop = 0;
        return;
      }
      if (el.scrollTop <= 0) el.scrollTop = 1;
      else if (el.scrollTop >= max) el.scrollTop = max - 1;
    };
    el.addEventListener("touchstart", onStart, { passive: true });
    return () => el.removeEventListener("touchstart", onStart);
  }, []);

  const colgroup = (
    <colgroup>
      {cols.map((width, i) => (
        <col key={i} style={{ width }} />
      ))}
    </colgroup>
  );

  return (
    <section
      className={`tbl ${className}`}
      style={{ ...(minHeight ? { minHeight } : {}), ...style }}
    >
      <div className="tbl-head">
        <table className={tableClassName} style={tableStyle}>
          {colgroup}
          <thead>{head}</thead>
        </table>
      </div>
      <div className="tbl-body-wrap">
        <div className="tbl-body" ref={bodyRef} role="group" aria-label={ariaLabel}>
          <table className={tableClassName} style={tableStyle}>
            {colgroup}
            <tbody>{children}</tbody>
          </table>
        </div>
        {fade ? <div className="tbl-fade" aria-hidden="true" /> : null}
      </div>
    </section>
  );
}
