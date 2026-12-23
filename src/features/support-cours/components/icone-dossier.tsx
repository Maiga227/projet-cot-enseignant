"use client";

import { useEffect, useRef, useState } from "react";

/** Dernier fichier d'un dossier, utilisé pour l'aperçu dans l'icône. */
export type ApercuDossier = {
  nom: string;
  type?: string | null;
  mime?: string | null;
  url: string;
};

type Famille = "image" | "pdf" | "doc" | "xls" | "ppt" | "archive" | "autre";

const COULEURS: Record<Famille, string> = {
  pdf: "#d64545",
  doc: "#2b6cb0",
  xls: "#1f8a5b",
  ppt: "#d97706",
  archive: "#64748b",
  autre: "#64748b",
  image: "#64748b",
};

const LIBELLES: Record<Famille, string> = {
  pdf: "PDF",
  doc: "DOC",
  xls: "XLS",
  ppt: "PPT",
  archive: "ZIP",
  autre: "FICHIER",
  image: "IMG",
};

function extensionDe(nom: string, type?: string | null): string {
  const brut = nom.includes(".") ? nom.split(".").pop() ?? "" : type ?? "";
  return brut.replace(/[^a-zA-Z0-9]/g, "").toUpperCase().slice(0, 4);
}

function familleDe(nom: string, mime?: string | null, type?: string | null): Famille {
  const ext = extensionDe(nom, type).toLowerCase();
  const m = (mime ?? "").toLowerCase();
  if (
    m.startsWith("image/") ||
    ["jpg", "jpeg", "png", "webp", "gif", "bmp", "avif", "svg", "heic"].includes(ext)
  ) {
    return "image";
  }
  if (m.includes("pdf") || ext === "pdf") return "pdf";
  if (["doc", "docx", "odt", "rtf"].includes(ext) || m.includes("word")) return "doc";
  if (["xls", "xlsx", "ods", "csv"].includes(ext) || m.includes("sheet") || m.includes("excel")) return "xls";
  if (["ppt", "pptx", "odp"].includes(ext) || m.includes("presentation") || m.includes("powerpoint")) return "ppt";
  if (["zip", "rar", "7z", "tar", "gz"].includes(ext)) return "archive";
  return "autre";
}

function ApercuSquelette() {
  return (
    <span className="flex h-full w-full flex-col justify-center gap-[3px] bg-[#f1f5f9] px-[5px]" aria-hidden="true">
      <span className="h-[1.5px] w-[85%] rounded-full bg-[#dbe4ee]" />
      <span className="h-[1.5px] w-full rounded-full bg-[#dbe4ee]" />
      <span className="h-[1.5px] w-[65%] rounded-full bg-[#dbe4ee]" />
    </span>
  );
}

function ApercuVide() {
  return (
    <span className="flex h-full w-full flex-col justify-center gap-[3px] bg-white px-[5px]" aria-hidden="true">
      <span className="h-[1.5px] w-full rounded-full bg-[#e2e8f0]" />
      <span className="h-[1.5px] w-[80%] rounded-full bg-[#e2e8f0]" />
      <span className="h-[1.5px] w-[60%] rounded-full bg-[#e2e8f0]" />
    </span>
  );
}

function ApercuGenerique({ famille, libelle }: { famille: Famille; libelle: string }) {
  return (
    <span className="flex h-full w-full flex-col bg-white" aria-hidden="true">
      <span
        className="flex h-[13px] w-full shrink-0 items-center justify-center px-0.5"
        style={{ backgroundColor: COULEURS[famille] }}
      >
        <span className="truncate text-[6px] font-extrabold leading-none tracking-[0.03em] text-white">
          {libelle}
        </span>
      </span>
      {famille === "xls" ? (
        <span className="grid flex-1 grid-cols-2 gap-[2px] bg-white p-[3px]">
          <span className="rounded-[1px] bg-[#d9efe3]" />
          <span className="rounded-[1px] bg-[#d9efe3]" />
          <span className="rounded-[1px] bg-[#e8f5ee]" />
          <span className="rounded-[1px] bg-[#e8f5ee]" />
        </span>
      ) : famille === "ppt" ? (
        <span className="flex flex-1 items-center justify-center bg-white p-[4px]">
          <span className="block h-full max-h-[16px] w-full rounded-[1.5px] border border-[#f2c078] bg-[#fde9cb]" />
        </span>
      ) : (
        <span className="flex flex-1 flex-col justify-center gap-[3px] bg-white px-[4px]">
          <span className="h-[1.5px] w-full rounded-full bg-[#cbd5e1]" />
          <span className="h-[1.5px] w-[86%] rounded-full bg-[#cbd5e1]" />
          <span className="h-[1.5px] w-[64%] rounded-full bg-[#cbd5e1]" />
        </span>
      )}
    </span>
  );
}

/** Miniature de la première page d'un PDF, chargée seulement quand l'icône approche de l'écran. */
function ApercuPdf({ url }: { url: string }) {
  const zoneRef = useRef<HTMLSpanElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [pret, setPret] = useState(false);
  const [echec, setEchec] = useState(false);

  useEffect(() => {
    if (visible) return;
    const zone = zoneRef.current;
    if (!zone) return;
    if (typeof IntersectionObserver === "undefined") {
      setVisible(true);
      return;
    }
    const observateur = new IntersectionObserver(
      (entrees) => {
        if (entrees.some((e) => e.isIntersecting)) {
          setVisible(true);
          observateur.disconnect();
        }
      },
      { rootMargin: "180px" },
    );
    observateur.observe(zone);
    return () => observateur.disconnect();
  }, [visible]);

  useEffect(() => {
    if (!visible) return;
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
        const viewport = page.getViewport({ scale: 220 / Math.max(1, base.width) });
        const canvas = canvasRef.current;
        if (!canvas) return;
        canvas.width = Math.max(1, Math.round(viewport.width));
        canvas.height = Math.max(1, Math.round(viewport.height));
        const ctx = canvas.getContext("2d");
        if (!ctx) return;
        ctx.fillStyle = "#ffffff";
        ctx.fillRect(0, 0, canvas.width, canvas.height);
        await page.render({ canvasContext: ctx, viewport }).promise;
        if (!annule) setPret(true);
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
  }, [url, visible]);

  if (echec) return <ApercuGenerique famille="pdf" libelle="PDF" />;
  return (
    <span ref={zoneRef} className="relative block h-full w-full bg-white">
      {!pret && <ApercuSquelette />}
      <canvas
        ref={canvasRef}
        aria-hidden="true"
        className={`absolute inset-0 h-full w-full object-cover object-top transition-opacity duration-150 ${
          pret ? "opacity-100" : "opacity-0"
        }`}
      />
    </span>
  );
}

function ApercuImage({ apercu }: { apercu: ApercuDossier }) {
  const [pret, setPret] = useState(false);
  const [echec, setEchec] = useState(false);

  if (echec) {
    return (
      <ApercuGenerique
        famille="image"
        libelle={extensionDe(apercu.nom, apercu.type) || LIBELLES.image}
      />
    );
  }

  return (
    <span className="relative block h-full w-full bg-white">
      {!pret && <ApercuSquelette />}
      <img
        src={apercu.url}
        alt=""
        loading="lazy"
        decoding="async"
        draggable={false}
        onLoad={() => setPret(true)}
        onError={() => setEchec(true)}
        className={`absolute inset-0 h-full w-full object-cover transition-opacity duration-150 ${
          pret ? "opacity-100" : "opacity-0"
        }`}
      />
    </span>
  );
}

function ApercuFichier({ apercu }: { apercu: ApercuDossier }) {
  const famille = familleDe(apercu.nom, apercu.mime, apercu.type);
  if (famille === "pdf") return <ApercuPdf url={apercu.url} />;
  if (famille === "image") return <ApercuImage apercu={apercu} />;
  return (
    <ApercuGenerique
      famille={famille}
      libelle={extensionDe(apercu.nom, apercu.type) || LIBELLES[famille]}
    />
  );
}

/**
 * Icône de dossier unique des modules Documents et Support de cours.
 * Dossier bleu avec une zone blanche qui montre l'aperçu du dernier fichier ajouté.
 * Décorative : le nom du dossier reste en texte dans le bouton parent.
 */
export function IconeDossier({
  className = "",
  apercu = null,
}: {
  className?: string;
  apercu?: ApercuDossier | null;
}) {
  return (
    <span
      aria-hidden="true"
      className={`pointer-events-none relative block h-[60px] w-[60px] shrink-0 select-none sm:h-[64px] sm:w-[64px] ${className}`}
    >
      <svg viewBox="0 0 512 512" className="absolute inset-0 h-full w-full" aria-hidden="true" focusable="false">
        <path
          fill="#60a8fc"
          d="M74 36H178Q198 36 209 52L226 74H438Q486 74 486 122V426Q486 474 438 474H74Q26 474 26 426V84Q26 36 74 36Z"
        />
        <rect x="84" y="148" width="344" height="296" rx="34" fill="#ffffff" />
      </svg>
      <span className="absolute left-[16.4%] right-[16.4%] top-[28.9%] bottom-[13.3%] overflow-hidden rounded-[4px] bg-white">
        {apercu ? <ApercuFichier key={apercu.url} apercu={apercu} /> : <ApercuVide />}
      </span>
    </span>
  );
}
