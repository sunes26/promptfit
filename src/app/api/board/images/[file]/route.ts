import { NextResponse, type NextRequest } from "next/server";
import { resolveAnonymousClient } from "@/lib/board/action-context";
import { BOARD_IMAGE_MIME, parseBoardImageFileName } from "@/lib/board/image-format";
import { reportError } from "@/lib/monitoring";

const BUCKET = "board-images";
/** 이미지 자체가 스크립트·외부 연결을 못 쓰게 한다(이미지로만 열리도록). */
const IMAGE_CSP = "default-src 'none'; img-src 'self'; style-src 'unsafe-inline'";
const PUBLIC_CACHE = "public, max-age=300, s-maxage=300";
const PRIVATE_CACHE = "private, no-store";

function notFound(): NextResponse {
  // 404는 CDN·브라우저에 남기지 않는다(나중에 글에 붙거나 복구되면 바로 보여야 한다).
  return new NextResponse(null, { status: 404, headers: { "Cache-Control": "no-store" } });
}

interface ImageRow {
  readonly owner_id: string;
  readonly ext: string;
  readonly path: string;
}

/**
 * 첨부 이미지 내려주기. 버킷은 비공개라 요청한 사람의 세션으로 board_images 행을 읽어 보고(RLS가 볼 수 있는지 판단),
 * 볼 수 있을 때만 파일을 받아 돌려준다. 숨김 처리된 글의 사진이 공개 캐시에 남는 시간은 최대 5분이다.
 */
export async function GET(_request: NextRequest, ctx: RouteContext<"/api/board/images/[file]">): Promise<NextResponse> {
  const { file } = await ctx.params;
  const parsed = parseBoardImageFileName(file);
  if (!parsed) return notFound();

  try {
    const supabase = await resolveAnonymousClient();
    if (!supabase) return notFound();

    const { data: row, error } = await supabase
      .from("board_images")
      .select("owner_id, ext, path")
      .eq("id", parsed.id)
      .maybeSingle<ImageRow>();
    if (error || !row || row.ext !== parsed.ext) return notFound();

    // 로그인하지 않았으면 서버 호출 없이 바로 오류가 돌아온다.
    const { data: auth } = await supabase.auth.getUser();
    const isOwner = auth.user?.id === row.owner_id;

    const { data: blob, error: downloadError } = await supabase.storage.from(BUCKET).download(row.path);
    if (downloadError || !blob) return notFound();

    return new NextResponse(await blob.arrayBuffer(), {
      status: 200,
      headers: {
        "Content-Type": BOARD_IMAGE_MIME[parsed.ext],
        "Content-Disposition": "inline",
        "X-Content-Type-Options": "nosniff",
        "Content-Security-Policy": IMAGE_CSP,
        "Cache-Control": isOwner ? PRIVATE_CACHE : PUBLIC_CACHE,
      },
    });
  } catch (error) {
    reportError(error, { route: "board-images-get" });
    return new NextResponse(null, { status: 500, headers: { "Cache-Control": "no-store" } });
  }
}
