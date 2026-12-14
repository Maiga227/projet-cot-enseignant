"use client";

import { useRef, useState } from "react";

export const MAX_FILES = 5;
export const MAX_BYTES = 10 * 1024 * 1024;
const EXTENSIONS = ["png", "jpg", "jpeg", "webp", "heic", "heif", "pdf", "doc", "docx", "odt"];

export type JustificatifKind = "image" | "pdf" | "word";

export type Justificatif = {
  id: string;
  file: File;
  name: string;
  size: number;
  preview: string | null;
  kind: JustificatifKind;
};

function extensionOf(name: string): string {
  const parts = name.toLowerCase().split(".");
  return parts.length > 1 ? parts[parts.length - 1] : "";
}

function kindOf(name: string): JustificatifKind | null {
  const ext = extensionOf(name);
  if (!EXTENSIONS.includes(ext)) return null;
  if (["png", "jpg", "jpeg", "webp", "heic", "heif"].includes(ext)) return "image";
  if (ext === "pdf") return "pdf";
  return "word";
}

export function formatSize(bytes: number): string {
  if (bytes >= 1024 * 1024) {
    return `${(bytes / (1024 * 1024)).toFixed(1).replace(".", ",")} Mo`;
  }
  return `${Math.max(1, Math.round(bytes / 1024))} Ko`;
}

function truncateMiddle(name: string): string {
  if (name.length <= 30) return name;
  return `${name.slice(0, 16)}…${name.slice(-11)}`;
}

/** Compression locale des photos : côté long 2000 px, JPEG 0,8, sans EXIF. */
async function compress(file: File): Promise<File> {
  if (!file.type.startsWith("image/")) return file;
  if (/hei[cf]/i.test(file.type) || /\.hei[cf]$/i.test(file.name)) return file;
  if (file.size < 1_000_000) return file;
  try {
    const bitmap = await createImageBitmap(file);
    const scale = Math.min(1, 2000 / Math.max(bitmap.width, bitmap.height));
    const width = Math.round(bitmap.width * scale);
    const height = Math.round(bitmap.height * scale);
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) return file;
    ctx.drawImage(bitmap, 0, 0, width, height);
    const blob = await new Promise<Blob | null>((resolve) =>
      canvas.toBlob(resolve, "image/jpeg", 0.8),
    );
    if (!blob || blob.size >= file.size) return file;
    const base = file.name.replace(/\.[^.]+$/, "");
    return new File([blob], `${base}.jpg`, { type: "image/jpeg", lastModified: Date.now() });
  } catch {
    return file;
  }
}

export function JustificatifsField({
  files,
  onChange,
  onError,
  disabled,
}: {
  files: Justificatif[];
  onChange: (next: Justificatif[]) => void;
  onError: (message: string | null) => void;
  disabled?: boolean;
}) {
  const inputRef = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);

  const total = files.reduce((acc, f) => acc + f.size, 0);

  const addFiles = async (list: File[]) => {
    onError(null);
    if (files.length >= MAX_FILES) {
      onError(`Maximum ${MAX_FILES} fichiers.`);
      return;
    }
    const room = MAX_FILES - files.length;
    const accepted: Justificatif[] = [];
    let error: string | null = null;

    for (const original of list.slice(0, room)) {
      if (!kindOf(original.name)) {
        error = "Format non accepté";
        continue;
      }
      if (original.size > MAX_BYTES) {
        error = "Fichier trop lourd";
        continue;
      }
      const file = await compress(original);
      const kind = kindOf(file.name);
      if (!kind || !kindOf(original.name)) {
        error = "Format non accepté";
        continue;
      }
      accepted.push({
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
        file,
        name: file.name,
        size: file.size,
        kind,
        preview: kind === "image" ? URL.createObjectURL(file) : null,
      });
    }

    if (list.length > room) error = `Maximum ${MAX_FILES} fichiers.`;
    if (accepted.length > 0) onChange([...files, ...accepted]);
    onError(error);
  };

  const remove = (item: Justificatif) => {
    if (item.preview) URL.revokeObjectURL(item.preview);
    onChange(files.filter((f) => f.id !== item.id));
    onError(null);
  };

  return (
    <div>
      <label className="mb-1 block text-[13px] font-semibold text-[#26313d]">
        Pièces justificatives
      </label>

      <input
        ref={inputRef}
        type="file"
        multiple
        hidden
        accept="image/*,.pdf,.doc,.docx,.odt,.heic"
        onChange={(e) => {
          const list = Array.from(e.target.files ?? []);
          e.target.value = "";
          if (list.length > 0) {
            setBusy(true);
            void addFiles(list).finally(() => setBusy(false));
          }
        }}
      />

      <button
        type="button"
        disabled={disabled || busy}
        onClick={() => inputRef.current?.click()}
        className="flex h-11 w-full items-center justify-center gap-2 rounded-[10px] border-[1.5px] border-[#1B4F8F] bg-white text-[14px] font-semibold text-[#1B4F8F] disabled:opacity-60"
      >
        <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M20.5 11.5 12 20a5 5 0 0 1-7-7l8.5-8.5a3.3 3.3 0 0 1 4.7 4.7L9.7 17.7a1.7 1.7 0 0 1-2.4-2.4l7.8-7.8" />
        </svg>
        {busy ? "Préparation…" : "Ajouter un justificatif"}
      </button>

      <p className="mt-1 text-[11px] leading-snug text-[#5f7083]">
        Photos (PNG, JPEG, HEIC, WebP), PDF, Word ou ODT · {MAX_FILES} fichiers max · 10 Mo par
        fichier
      </p>

      {files.length > 0 && (
        <ul className="mt-2 divide-y divide-[#EDF1F6] rounded-[10px] border border-[#E3E8EF]">
          {files.map((item) => (
            <li key={item.id} className="flex h-14 items-center gap-2 px-2">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-[6px] bg-[#F1F5F9]">
                {item.preview ? (
                  <img
                    src={item.preview}
                    alt=""
                    className="h-10 w-10 object-cover"
                    aria-hidden="true"
                  />
                ) : (
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#4B5563" strokeWidth="1.6" strokeLinejoin="round" aria-hidden="true">
                    <path d="M6 3.5h7l5 5v12H6z" />
                    <path d="M13 3.5v5h5" />
                  </svg>
                )}
              </span>
              <span className="min-w-0 flex-1">
                <span className="block truncate text-[13px] font-medium text-[#111827]">
                  {truncateMiddle(item.name)}
                </span>
                <span className="block text-[11px] text-[#5F6B7A]">{formatSize(item.size)}</span>
              </span>
              <button
                type="button"
                onClick={() => remove(item)}
                disabled={disabled}
                aria-label={`Supprimer ${item.name}`}
                className="flex h-11 w-11 shrink-0 items-center justify-center text-[18px] text-[#4B5563] disabled:opacity-60"
              >
                ×
              </button>
            </li>
          ))}
        </ul>
      )}

      {files.length > 0 && (
        <p className="mt-1 text-[12px] text-[#4B5563]">
          {files.length} fichier{files.length > 1 ? "s" : ""} · {formatSize(total)}
        </p>
      )}
    </div>
  );
}
