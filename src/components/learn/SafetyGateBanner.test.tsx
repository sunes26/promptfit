import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { progressStore } from "@/lib/progress/store";
import { SafetyGateBanner } from "./SafetyGateBanner";

const cards = [
  { id: "beginner-12", slug: "safe-1", title: "넣으면 안 되는 것", order: 3 },
  { id: "beginner-13", slug: "safe-2", title: "수상한 문자", order: 4 },
];

beforeEach(() => act(() => progressStore.reset()));
afterEach(cleanup);

describe("SafetyGateBanner (소프트 게이트)", () => {
  it("카드를 다 안 봤으면 띠가 뜨고 첫 미완료 카드로 링크한다", () => {
    render(<SafetyGateBanner courseSlug="beginner" cards={cards} />);
    expect(screen.getByRole("note", { name: "안전 카드 안내" })).toHaveTextContent(
      "먼저 3분 안전 카드 2장 보기",
    );
    expect(screen.getByRole("link", { name: "안전 카드 보러 가기" })).toHaveAttribute(
      "href",
      "/courses/beginner/safe-1",
    );
  });

  it("흐름을 미는 마진(mb-)을 갖지 않는다(고정 컨테이너 안에서 뜨므로)", () => {
    render(<SafetyGateBanner courseSlug="beginner" cards={cards} />);
    expect(screen.getByRole("note").className).not.toMatch(/(^|\s)mb-/);
  });

  it("한 장을 마치면 남은 한 장으로 바뀌고, 둘 다 마치면 사라진다", () => {
    render(<SafetyGateBanner courseSlug="beginner" cards={cards} />);
    act(() => progressStore.completeLesson("beginner", "beginner-12"));
    expect(screen.getByRole("note")).toHaveTextContent("안전 카드 1장 보기");
    expect(screen.getByRole("link", { name: "안전 카드 보러 가기" })).toHaveAttribute(
      "href",
      "/courses/beginner/safe-2",
    );
    act(() => progressStore.completeLesson("beginner", "beginner-13"));
    expect(screen.queryByRole("note")).toBeNull();
  });

  it("닫을 수 있고, 닫음은 저장하지 않아 다시 그리면 또 뜬다", () => {
    const first = render(<SafetyGateBanner courseSlug="beginner" cards={cards} />);
    fireEvent.click(screen.getByRole("button", { name: "안전 카드 안내 닫기" }));
    expect(screen.queryByRole("note")).toBeNull();
    first.unmount();
    render(<SafetyGateBanner courseSlug="beginner" cards={cards} />);
    expect(screen.getByRole("note")).toBeInTheDocument();
  });

  it("카드가 없으면 아무것도 그리지 않는다", () => {
    const { container } = render(<SafetyGateBanner courseSlug="beginner" cards={[]} />);
    expect(container).toBeEmptyDOMElement();
  });
});
