"use client";

import { useEffect, useRef, useState } from "react";
import { IconPieceJointe } from "./icons";

export function estPdf(nom: string): boolean {
  return /\.pdf$/i.test(nom);
}

export function estTexte(nom: string): boolean {
  return /\.(txt|csv|md|log|json|xml|html|htm|yaml|yml)$/i.test(nom);
}

function IconePiece({ nom }: { nom: string }) {
  return (
    <span className="mailAttachIcon">
      <IconPieceJointe nom={nom} grand />
    </span>
  );
}

/** Vignette de la première page d'un PDF, comme l'aperçu d'une image. */
function ApercuPdf({ nom, url }: { nom: string; url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    let annule = false;
    let documentPdf: { destroy(): Promise<void> } | null = null;
    void (async () => {
      try {
        const pdfjs = await import("pdfjs-dist");
        pdfjs.GlobalWorkerOptions.workerSrc = "/pdf.worker.min.mjs";
        const doc = await pdfjs.getDocument({ url }).promise;
        documentPdf = doc;
        if (annule) return;
        const page = await doc.getPage(1);
        if (annule) return;
        const base = page.getViewport({ scale: 1 });
        const echelle = 300 / base.width;
        const viewport = page.getViewport({ scale: echelle });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        await page.render({ canvasContext: ctx, viewport }).promise;
      } catch {
        if (!annule) setEchec(true);
      }
    })();
    return () => {
      annule = true;
      try {
        void documentPdf?.destroy();
      } catch {
        /* ignore */
      }
    };
  }, [url]);

  if (echec) return <IconePiece nom={nom} />;
  return <canvas ref={canvasRef} className="mailAttachPdf" role="img" aria-label={`Aperçu de ${nom}`} />;
}

/** Miniature « première page » pour tout fichier non-image/non-PDF. */
function ApercuDocument({ nom, url }: { nom: string; url: string }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    const W = 300;
    const H = 425;
    canvas.width = W;
    canvas.height = H;

    // Fond de la zone de vignette.
    ctx.fillStyle = "#f3f4f6";
    ctx.fillRect(0, 0, W, H);

    // Feuille blanche centrée.
    const mx = 10, my = 12, pw = W - 2 * mx, ph = H - 2 * my;
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(mx, my, pw, ph);
    ctx.strokeStyle = "#d1d5db";
    ctx.lineWidth = 1;
    ctx.strokeRect(mx + 0.5, my + 0.5, pw - 1, ph - 1);

    const extension = (nom.split(".").pop() || "").toUpperCase().slice(0, 6);
    let texte: string | null = null;
    let binaire = false;
    void (async () => {
      try {
        const r = await fetch(url);
        if (!r.ok) throw new Error("indisponible");
        const buf = await r.arrayBuffer();
        const bytes = new Uint8Array(buf);
        // Détecte un binaire (octet nul ou UTF-8 invalide).
        let aNul = false;
        for (let i = 0; i < bytes.length && i < 4096; i++) {
          if (bytes[i] === 0) { aNul = true; break; }
        }
        if (aNul) { binaire = true; }
        else {
          try {
            const dec = new TextDecoder("utf-8", { fatal: true });
            texte = dec.decode(bytes);
          } catch {
            binaire = true;
          }
        }
      } catch {
        binaire = true;
      }

      // En-tête de la feuille : badge extension + nom de fichier.
      ctx.fillStyle = "#1d4ed8";
      ctx.fillRect(mx + 14, my + 14, 46, 18);
      ctx.fillStyle = "#ffffff";
      ctx.font = "bold 10px sans-serif";
      ctx.textBaseline = "middle";
      ctx.fillText(extension || "FICHIER", mx + 14 + 23 - ctx.measureText(extension || "FICHIER").width / 2, my + 14 + 9);

      ctx.fillStyle = "#111827";
      ctx.font = "bold 11px sans-serif";
      ctx.textBaseline = "alphabetic";
      const nomCourt = nom.length > 30 ? nom.slice(0, 28) + "…" : nom;
      ctx.fillText(nomCourt, mx + 68, my + 27);

      ctx.strokeStyle = "#e5e7eb";
      ctx.beginPath();
      ctx.moveTo(mx + 14, my + 40);
      ctx.lineTo(mx + pw - 14, my + 40);
      ctx.stroke();

      if (binaire || !texte) {
        ctx.fillStyle = "#6b7280";
        ctx.font = "italic 11px sans-serif";
        ctx.textAlign = "center";
        ctx.fillText("Aperçu non disponible", W / 2, my + ph / 2);
        ctx.font = "10px sans-serif";
        ctx.fillText("Ouvrez le fichier pour le consulter", W / 2, my + ph / 2 + 16);
        ctx.textAlign = "left";
        return;
      }

      // Corps : premières lignes du fichier, repliées.
      const lignes: string[] = [];
      for (const brute of texte.split(/\r?\n/)) {
        const morceaux = brute.trim() === "" ? [""] : decouper(brute, 46);
        for (const m of morceaux) lignes.push(m);
        if (lignes.length > 22) break;
      }
      ctx.fillStyle = "#374151";
      ctx.font = "10px monospace";
      ctx.textBaseline = "top";
      let y = my + 52;
      const hauteurLigne = 12;
      for (const l of lignes.slice(0, 22)) {
        if (y + hauteurLigne > my + ph - 12) break;
        ctx.fillText(l.slice(0, 52), mx + 14, y);
        y += hauteurLigne;
      }
    })();
  }, [nom, url]);

  return <canvas ref={canvasRef} className="mailAttachPdf" role="img" aria-label={`Aperçu de ${nom}`} />;
}

function decouper(texte: string, largeur: number): string[] {
  const res: string[] = [];
  let reste = texte;
  while (reste.length > largeur) {
    let coupe = reste.lastIndexOf(" ", largeur);
    if (coupe < largeur * 0.4) coupe = largeur;
    res.push(reste.slice(0, coupe));
    reste = reste.slice(coupe).trimStart();
  }
  if (reste.length) res.push(reste);
  return res.length ? res : [""];
}

/** Zone d'aperçu d'une pièce jointe : vignette PDF, page générée ou icône (secours). */
export function ApercuPieceJointe({ nom, url }: { nom: string; url: string }) {
  if (estPdf(nom)) return <ApercuPdf nom={nom} url={`${url}?inline=1`} />;
  return <ApercuDocument nom={nom} url={url} />;
}
