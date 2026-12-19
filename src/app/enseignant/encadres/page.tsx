import { requireTeacher } from "@/lib/teacher-session";
import {
  getEncadrementDetail,
  listEncadrements,
} from "@/features/encadrement/server/encadrement-service";
import { EncadresView } from "@/features/encadrement/components/encadres-view";
import { TeacherAppShell } from "../teacher-app-shell";

export const dynamic = "force-dynamic";

function premier(v: string | string[] | undefined): string {
  return Array.isArray(v) ? v[0] ?? "" : v ?? "";
}

export default async function TeacherEncadresPage({
  searchParams,
}: {
  searchParams: Promise<{ niveau?: string | string[]; q?: string | string[] }>;
}) {
  const teacher = await requireTeacher();
  const sp = await searchParams;
  const niveauBrut = premier(sp.niveau).toLowerCase();
  const niveau = ["licence", "master", "doctorat"].includes(niveauBrut) ? niveauBrut : "tous";
  const q = premier(sp.q).trim().slice(0, 80);

  const list = await listEncadrements(teacher.id, { niveau, q });
  const premierId = list.donnees[0]?.id ?? null;
  const premiereSelection = premierId ? await getEncadrementDetail(teacher.id, premierId) : null;

  return (
    <TeacherAppShell teacher={teacher} shellClassName="support-shell">
      <EncadresView
        key={`${niveau}:${q}`}
        initialList={list}
        initialSelected={premiereSelection}
        initialNiveau={niveau}
        initialQ={q}
        selectedId={premierId}
        mode="list"
      />
    </TeacherAppShell>
  );
}
