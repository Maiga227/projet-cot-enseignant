import type { SVGProps } from "react";

type IconProps = { size?: number } & Omit<SVGProps<SVGSVGElement>, "width" | "height" | "viewBox">;

function base({ size = 20, ...rest }: IconProps) {
  return {
    width: size,
    height: size,
    viewBox: "0 0 24 24",
    fill: "none",
    stroke: "currentColor",
    strokeWidth: 1.8,
    strokeLinecap: "round" as const,
    strokeLinejoin: "round" as const,
    "aria-hidden": true,
    focusable: false,
    ...rest,
  };
}

export function IconCompose(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  );
}

export function IconSearch(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="11" cy="11" r="7" />
      <path d="m16.5 16.5 4 4" />
    </svg>
  );
}

export function IconBack(props: IconProps) {
  return (
    <svg {...base(props)}>
      <polyline points="15 6 9 12 15 18" />
    </svg>
  );
}

export function IconPlus(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={2.2}>
      <path d="M12 5v14M5 12h14" />
    </svg>
  );
}

export function IconPaperclip(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M20.5 11.5 12 20a5 5 0 0 1-7-7l8.5-8.5a3.5 3.5 0 0 1 5 5L10 18a2 2 0 0 1-2.8-2.8l7.6-7.6" />
    </svg>
  );
}

export function IconSend(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={2}>
      <path d="M4 12 20 4l-4 16-4.5-6.5L4 12Z" />
      <path d="m11.5 13.5 3-3" />
    </svg>
  );
}

export function IconFile(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
    </svg>
  );
}

export type NaturePiece =
  | "image"
  | "pdf"
  | "word"
  | "excel"
  | "powerpoint"
  | "archive"
  | "texte"
  | "autre";

const SIGLES_PIECE: Record<NaturePiece, string> = {
  image: "",
  pdf: "PDF",
  word: "DOC",
  excel: "XLS",
  powerpoint: "PPT",
  archive: "ZIP",
  texte: "TXT",
  autre: "",
};

export function naturePiece(nom: string): NaturePiece {
  const m = /\.([a-z0-9]+)$/i.exec(nom);
  const ext = m ? m[1].toLowerCase() : "";
  if (["png", "jpg", "jpeg", "gif", "webp", "bmp", "svg"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  if (["doc", "docx", "odt", "rtf"].includes(ext)) return "word";
  if (["xls", "xlsx", "ods", "csv"].includes(ext)) return "excel";
  if (["ppt", "pptx", "odp"].includes(ext)) return "powerpoint";
  if (["zip", "rar", "7z"].includes(ext)) return "archive";
  if (["txt", "md"].includes(ext)) return "texte";
  return "autre";
}

/** Icône de pièce jointe selon la nature du fichier (image, PDF, DOC, XLS…). */
export function IconPieceJointe({ nom, grand = false }: { nom: string; grand?: boolean }) {
  const nature = naturePiece(nom);
  const cls = `mailFileBadge mailFileBadge-${nature}${grand ? " mailFileBadgeLg" : ""}`;
  if (nature === "image") {
    return (
      <span className={cls} aria-hidden="true">
        <IconImage size={grand ? 26 : 17} />
      </span>
    );
  }
  if (nature === "autre") {
    return (
      <span className={cls} aria-hidden="true">
        <IconFile size={grand ? 26 : 17} />
      </span>
    );
  }
  return (
    <span className={cls} aria-hidden="true">
      {SIGLES_PIECE[nature]}
    </span>
  );
}

export function IconFolder(props: IconProps) {
  return (
    <svg {...base({ size: 34, ...props })}>
      <path d="M3 7a2 2 0 0 1 2-2h4l2 2.5h8a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V7Z" />
    </svg>
  );
}

export function IconMessage(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 5h16a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H9l-5 4V6a1 1 0 0 1 1-1Z" />
    </svg>
  );
}

export function IconCalendar(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5" width="18" height="15" rx="2" />
      <path d="M3 10h18M8 3v4M16 3v4" />
    </svg>
  );
}

export function IconJalon(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 21V4" />
      <path d="M5 5h12l-2 4 2 4H5" />
    </svg>
  );
}

export function IconUsers(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="9" cy="8" r="3.2" />
      <path d="M3 20a6 6 0 0 1 12 0" />
      <path d="M16 5.5a3 3 0 0 1 0 5.5M18 20a5.5 5.5 0 0 0-3-4.9" />
    </svg>
  );
}

export function IconAlert(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <path d="M12 7.5v5.5M12 16.2h.01" strokeWidth={2.2} />
    </svg>
  );
}

export function IconCheck(props: IconProps) {
  return (
    <svg {...base({ size: 16, ...props })} strokeWidth={2.4}>
      <path d="M4 12.5 9.5 18 20 6.5" />
    </svg>
  );
}

export function IconChevronDown(props: IconProps) {
  return (
    <svg {...base({ size: 16, ...props })} strokeWidth={2.2}>
      <polyline points="6 9 12 15 18 9" />
    </svg>
  );
}

export function IconChevronRight(props: IconProps) {
  return (
    <svg {...base({ size: 16, ...props })}>
      <polyline points="9 6 15 12 9 18" />
    </svg>
  );
}

export function IconClose(props: IconProps) {
  return (
    <svg {...base(props)} strokeWidth={2}>
      <path d="M6 6l12 12M18 6 6 18" />
    </svg>
  );
}

export function IconClock(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="9" />
      <polyline points="12 7 12 12 15.5 14" />
    </svg>
  );
}

export function IconRoom(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3 20h18M5.5 20V5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v15" />
      <path d="M9.5 12h.01" strokeWidth={2.4} />
    </svg>
  );
}

export function IconVideo(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="6" width="12" height="12" rx="2" />
      <path d="m15 10 5-3v10l-5-3" />
    </svg>
  );
}

export function IconDownload(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4" />
      <polyline points="7 10 12 15 17 10" />
      <line x1="12" y1="15" x2="12" y2="3" />
    </svg>
  );
}

export function IconStar({ filled = false, ...props }: IconProps & { filled?: boolean }) {
  return (
    <svg {...base(props)} fill={filled ? "currentColor" : "none"}>
      <path d="M12 3.5l2.6 5.3 5.9.9-4.3 4.1 1 5.8L12 16.9l-5.2 2.7 1-5.8-4.3-4.1 5.9-.9L12 3.5Z" />
    </svg>
  );
}

export function IconArchive(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="4" width="18" height="5" rx="1.5" />
      <path d="M5 9v10a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9" />
      <path d="M10 13h4" />
    </svg>
  );
}

export function IconTrash(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M9 7V4.5h6V7M6.5 7l.9 12.5a1 1 0 0 0 1 .9h7.2a1 1 0 0 0 1-.9L17.5 7" />
      <path d="M10 11v5M14 11v5" />
    </svg>
  );
}

export function IconMail(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5.5" width="18" height="13" rx="2" />
      <path d="m4 7 8 6 8-6" />
    </svg>
  );
}

export function IconMailUnread(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 7.5a2 2 0 0 1 2-2h13a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2v-9Z" />
      <path d="m4.5 7 7.5 6 7.5-6" />
      <circle cx="19" cy="6" r="2.6" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconMore(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="5.5" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="12" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="12" cy="18.5" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconReply(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 5 5v5" />
    </svg>
  );
}

export function IconReplyAll(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M7 14 2 9l5-5M12 14 7 9l5-5M7 9h9a5 5 0 0 1 5 5v5" />
    </svg>
  );
}

export function IconForward(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M15 14l5-5-5-5M20 9H9a5 5 0 0 0-5 5v5" />
    </svg>
  );
}

export function IconLabel(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M3.5 12.2V5.5a2 2 0 0 1 2-2h6.7l8.3 8.3a1.5 1.5 0 0 1 0 2.1l-6.2 6.2a1.5 1.5 0 0 1-2.1 0L3.5 12.2Z" />
      <circle cx="8" cy="8" r="1.4" fill="currentColor" stroke="none" />
    </svg>
  );
}

export function IconInbox(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 13.5 6.2 5.8A1.5 1.5 0 0 1 7.6 4.7h8.8a1.5 1.5 0 0 1 1.4 1.1L20 13.5V18a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18v-4.5Z" />
      <path d="M4 13.5h4.5l1 2h5l1-2H20" />
    </svg>
  );
}

export function IconDraft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M14 3H6.5A1.5 1.5 0 0 0 5 4.5v15A1.5 1.5 0 0 0 6.5 21h11a1.5 1.5 0 0 0 1.5-1.5V8" />
      <path d="M9 13h6M9 17h4M14 3v5h5" />
    </svg>
  );
}

export function IconMenuLines(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  );
}

export function IconLink(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1.5 1.5" />
      <path d="M14 10a4 4 0 0 0-5.7 0l-3 3A4 4 0 0 0 11 18.7l1.5-1.5" />
    </svg>
  );
}

export function IconImage(props: IconProps) {
  return (
    <svg {...base(props)}>
      <rect x="3" y="5" width="18" height="14" rx="2" />
      <circle cx="8.5" cy="10" r="1.4" />
      <path d="m4 17 5-5 4 4 3-3 4 4" />
    </svg>
  );
}

export function IconFormat(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 20 11.5 4h1L19 20" />
      <path d="M8 14h8" />
    </svg>
  );
}

export function IconMinimize(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 12h14" />
    </svg>
  );
}

export function IconMaximize(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M6 6h12v12H6z" />
    </svg>
  );
}

export function IconAlignLeft(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M4 10h10M4 14h16M4 18h10" />
    </svg>
  );
}

export function IconAlignCenter(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M7 10h10M4 14h16M7 18h10" />
    </svg>
  );
}

export function IconAlignRight(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M10 10h10M4 14h16M10 18h10" />
    </svg>
  );
}

export function IconAlignJustify(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M4 6h16M4 10h16M4 14h16M4 18h16" />
    </svg>
  );
}

export function IconBuilding(props: IconProps) {
  return (
    <svg {...base(props)}>
      <path d="M5 21V5a1 1 0 0 1 1-1h8a1 1 0 0 1 1 1v16M15 10h3.5a1 1 0 0 1 1 1v10M3 21h18" />
      <path d="M8.5 8h2M8.5 12h2M8.5 16h2" />
    </svg>
  );
}

export function IconClockSmall(props: IconProps) {
  return (
    <svg {...base(props)}>
      <circle cx="12" cy="12" r="8" />
      <path d="M12 8v4l3 2" />
    </svg>
  );
}
