import { NextResponse } from "next/server";
import { isAuthorizedCron } from "@/lib/email/server";
import { reportError } from "@/lib/monitoring";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export const maxDuration = 60;

const BUCKET = "board-images";
const BATCH = 200;
const UNATTACHED_AFTER_MS = 24 * 60 * 60_000;

interface Target {
  readonly id: string;
  readonly path: string;
}

/**
 * 매일 KST 04:30에 Vercel Cron이 부른다(vercel.json). 지울 사진:
 * 1) 24시간이 지나도록 글에 붙지 않은 것  2) 보관 기간이 지나 내용이 지워진(purged) 글에 붙은 것.
 * 한 번에 최대 200장. 파일을 먼저 지우고(Storage API) 성공하면 기록 행을 지운다. 남은 것은 다음 날 이어서 지운다.
 */
export async function GET(request: Request): Promise<NextResponse> {
  if (!isAuthorizedCron(request)) return NextResponse.json({ success: false }, { status: 401 });
  const admin = createSupabaseAdminClient();
  if (!admin) return NextResponse.json({ success: false, error: "not_configured" }, { status: 503 });

  try {
    const cutoff = new Date(Date.now() - UNATTACHED_AFTER_MS).toISOString();
    const orphans = await admin
      .from("board_images")
      .select("id, path")
      .is("post_id", null)
      .lt("created_at", cutoff)
      .order("created_at", { ascending: true })
      .limit(BATCH);
    if (orphans.error) throw orphans.error;
    const orphanRows: Target[] = orphans.data ?? [];

    const room = BATCH - orphanRows.length;
    let purgedRows: Target[] = [];
    if (room > 0) {
      const purged = await admin
        .from("board_images")
        .select("id, path, board_posts!inner(purged_at)")
        .not("board_posts.purged_at", "is", null)
        .limit(room);
      if (purged.error) throw purged.error;
      purgedRows = (purged.data ?? []).map(({ id, path }: Target) => ({ id, path }));
    }

    const targets = [...orphanRows, ...purgedRows];
    if (targets.length === 0) {
      return NextResponse.json({ success: true, data: { removed: 0, orphaned: 0, purged: 0 } }, { headers: { "Cache-Control": "no-store" } });
    }

    const removal = await admin.storage.from(BUCKET).remove(targets.map((t) => t.path));
    if (removal.error) throw removal.error;
    const deletion = await admin.from("board_images").delete().in("id", targets.map((t) => t.id));
    if (deletion.error) throw deletion.error;

    return NextResponse.json(
      { success: true, data: { removed: targets.length, orphaned: orphanRows.length, purged: purgedRows.length } },
      { headers: { "Cache-Control": "no-store" } },
    );
  } catch (error) {
    reportError(error, { route: "cron/board-images-cleanup" });
    return NextResponse.json({ success: false, error: "failed" }, { status: 500 });
  }
}
