import { NextResponse } from "next/server";
import { getCurrentStudent } from "@/lib/session";
import { getUnreadCountCached } from "@/lib/notifications";

export const dynamic = "force-dynamic";

/**
 * Point d'accès léger du compteur de non-lues (pastille de la cloche).
 * Cache court 15 s (stale-while-revalidate) côté serveur, ETag pour que le
 * navigateur saute le corps quand rien n'a changé.
 */
export async function GET() {
  const student = await getCurrentStudent();
  if (!student) {
    return NextResponse.json({ unread: 0 }, { status: 401 });
  }
  const unread = await getUnreadCountCached(student.id);
  const etag = `"notif-${student.id}-${unread}"`;
  return NextResponse.json(
    { unread },
    {
      headers: {
        ETag: etag,
        "Cache-Control": "private, max-age=0, stale-while-revalidate=15",
      },
    },
  );
}
