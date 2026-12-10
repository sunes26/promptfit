import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { WaitlistButton } from "./WaitlistButton";

beforeEach(() => {
  act(() => progressStore.reset());
});
afterEach(cleanup);

describe("WaitlistButton", () => {
  it("안내 글이 로그인 후 알림 설정에서 켜는 방법을 알려 준다", () => {
    render(<WaitlistButton courseId="intermediate" />);
    expect(screen.getByText("메일로 받으려면 로그인한 뒤 알림 설정에서 '새 코스·가이드 알림'을 켜 주세요")).toBeInTheDocument();
  });

  it("showNote가 false면 안내 글을 숨긴다", () => {
    render(<WaitlistButton courseId="intermediate" showNote={false} />);
    expect(screen.queryByText(/알림 설정에서/)).not.toBeInTheDocument();
  });
});
