import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import { WriteBanNotice } from "@/components/board/WriteBanNotice";
import { mapDbError } from "@/lib/board/action-errors";
import { banEndLabel, parseWriteBan } from "@/lib/board/write-ban";

describe("글쓰기 제한 안내", () => {
  it("RPC 결과를 해석한다", () => {
    expect(parseWriteBan(null)).toBeNull();
    expect(parseWriteBan({ until: "infinity", permanent: true })).toEqual({ permanent: true, until: null });
    expect(parseWriteBan({ until: "2026-12-17T05:00:00Z", permanent: false })).toEqual({
      permanent: false,
      until: "2026-12-17T05:00:00Z",
    });
    expect(parseWriteBan({ until: "bad" })).toBeNull();
  });

  it("종료 시각은 한국 시간", () => {
    expect(banEndLabel("2026-12-17T05:00:00Z")).toBe("12월 17일 14:00");
  });

  it("화면 자리별 문구", () => {
    const { unmount } = render(<WriteBanNotice ban={{ permanent: false, until: "2026-12-17T05:00:00Z" }} place="comment" />);
    expect(screen.getByText("12월 17일 14:00까지 댓글을 쓸 수 없어요")).toBeInTheDocument();
    unmount();
    render(<WriteBanNotice ban={{ permanent: true, until: null }} place="write" />);
    expect(screen.getByText("글쓰기가 제한된 계정이에요")).toBeInTheDocument();
  });

  it("DB 오류는 일반 실패가 아니라 제한 문구", () => {
    expect(mapDbError({ code: "P0001", message: "board_write_banned" }, "comment").message).toContain("글쓰기가 제한된");
  });
});
