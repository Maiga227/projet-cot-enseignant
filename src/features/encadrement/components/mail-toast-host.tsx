"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Toast } from "./ui";
import { api } from "../api/client";

export function MailToastHost() {
  const router = useRouter();
  const [toast, setToast] = useState<{
    message: string;
    actionLabel?: string;
    onAction?: () => void;
  } | null>(null);

  useEffect(() => {
    try {
      const raw = sessionStorage.getItem("uconnect:mail-toast");
      if (!raw) return;
      const parsed = JSON.parse(raw) as { filId: string; texte: string };
      sessionStorage.removeItem("uconnect:mail-toast");
      const annuler = async () => {
        try {
          await api.actionFil(parsed.filId, "corbeille");
          setToast(null);
          window.dispatchEvent(new Event("schoolapp:mail-refresh"));
          router.refresh();
        } catch {
          setToast({ message: "Annulation impossible." });
        }
      };
      setToast({ message: parsed.texte, actionLabel: "Annuler", onAction: annuler });
    } catch {
      /* ignore */
    }
  }, [router]);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 8000);
    return () => clearTimeout(t);
  }, [toast]);

  if (!toast) return null;
  return (
    <div className="mailToastWrap">
      <Toast
        message={toast.message}
        actionLabel={toast.actionLabel}
        onAction={toast.onAction}
        onClose={() => setToast(null)}
      />
    </div>
  );
}
