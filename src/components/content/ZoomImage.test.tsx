import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { act, cleanup, render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ZoomImage } from "./ZoomImage";

interface FakeAnimation {
  playState: string;
  onfinish: (() => void) | null;
  oncancel: (() => void) | null;
  cancel: ReturnType<typeof vi.fn>;
  pause: ReturnType<typeof vi.fn>;
  play: ReturnType<typeof vi.fn>;
}

let animations: FakeAnimation[] = [];
let mediaListeners: Array<() => void> = [];
let reduced = false;

function fakeAnimation(): FakeAnimation {
  const a: FakeAnimation = {
    playState: "running",
    onfinish: null,
    oncancel: null,
    cancel: vi.fn(() => {
      a.playState = "idle";
    }),
    pause: vi.fn(() => {
      a.playState = "paused";
    }),
    play: vi.fn(() => {
      a.playState = "running";
    }),
  };
  return a;
}

beforeEach(() => {
  animations = [];
  mediaListeners = [];
  reduced = false;
  HTMLImageElement.prototype.animate = vi.fn(() => {
    const a = fakeAnimation();
    animations.push(a);
    return a as unknown as Animation;
  });
  vi.stubGlobal(
    "IntersectionObserver",
    class {
      constructor(private cb: (e: { isIntersecting: boolean }[]) => void) {}
      observe() {
        this.cb([{ isIntersecting: true }]);
      }
      disconnect() {}
    },
  );
  vi.stubGlobal("matchMedia", () => ({
    get matches() {
      return reduced;
    },
    addEventListener: (_: string, fn: () => void) => mediaListeners.push(fn),
    removeEventListener: (_: string, fn: () => void) => {
      mediaListeners = mediaListeners.filter((l) => l !== fn);
    },
  }));
});
afterEach(() => {
  cleanup();
  vi.unstubAllGlobals();
  // @ts-expect-error 테스트용으로 심은 animate를 지운다
  delete HTMLImageElement.prototype.animate;
});

const props = { src: "/a.png", alt: "화면", width: 800, height: 450, zoom: [{ x: 10, y: 10, w: 40, h: 30 }] };

describe("ZoomImage 일시정지 (WCAG 2.2.2)", () => {
  it("자동 재생이 시작되면 눌림 상태가 있는 멈춤 버튼이 켜진다", () => {
    render(<ZoomImage {...props} />);
    const pause = screen.getByRole("button", { name: "움직임 멈추기" });
    expect(pause).toBeEnabled();
    expect(pause).toHaveAttribute("aria-pressed", "false");
  });

  it("멈춤을 누르면 animation.pause, 다시 누르면 play로 이어진다", async () => {
    const user = userEvent.setup();
    render(<ZoomImage {...props} />);
    const pause = screen.getByRole("button", { name: "움직임 멈추기" });
    await user.click(pause);
    expect(animations[0].pause).toHaveBeenCalledTimes(1);
    expect(pause).toHaveAttribute("aria-pressed", "true");
    await user.click(pause);
    expect(animations[0].play).toHaveBeenCalledTimes(1);
    expect(pause).toHaveAttribute("aria-pressed", "false");
  });

  it("키보드(Enter·Space)로도 조작된다", async () => {
    const user = userEvent.setup();
    render(<ZoomImage {...props} />);
    await user.tab();
    await user.tab();
    expect(screen.getByRole("button", { name: "움직임 멈추기" })).toHaveFocus();
    await user.keyboard("{Enter}");
    expect(animations[0].pause).toHaveBeenCalled();
    await user.keyboard(" ");
    expect(animations[0].play).toHaveBeenCalled();
  });

  it("끝나면 멈춤 버튼은 비활성이 되고, 다시 보기는 새로 재생한다", async () => {
    const user = userEvent.setup();
    render(<ZoomImage {...props} />);
    act(() => animations[0].onfinish?.());
    expect(screen.getByRole("button", { name: "움직임 멈추기" })).toBeDisabled();
    await user.click(screen.getByRole("button", { name: "확대 다시 보기" }));
    expect(animations).toHaveLength(2);
    expect(screen.getByRole("button", { name: "움직임 멈추기" })).toBeEnabled();
  });

  it("멈춘 채로 다시 보기를 누르면 눌림 상태가 풀린다", async () => {
    const user = userEvent.setup();
    render(<ZoomImage {...props} />);
    await user.click(screen.getByRole("button", { name: "움직임 멈추기" }));
    await user.click(screen.getByRole("button", { name: "확대 다시 보기" }));
    expect(screen.getByRole("button", { name: "움직임 멈추기" })).toHaveAttribute("aria-pressed", "false");
  });

  it("그림 크기 속성은 그대로다(레이아웃 이동 없음)", () => {
    render(<ZoomImage {...props} />);
    const img = screen.getByRole("img", { name: "화면" });
    expect(img).toHaveAttribute("width", "800");
    expect(img).toHaveAttribute("height", "450");
  });
});

describe("ZoomImage 움직임 줄이기", () => {
  it("마운트 때 켜져 있으면 버튼도 애니메이션도 없다", () => {
    reduced = true;
    render(<ZoomImage {...props} />);
    expect(animations).toHaveLength(0);
    expect(screen.queryByRole("button")).toBeNull();
  });

  it("재생 중에 설정이 켜지면 바로 멈추고 버튼을 없앤다", () => {
    render(<ZoomImage {...props} />);
    reduced = true;
    act(() => mediaListeners.forEach((l) => l()));
    expect(animations[0].cancel).toHaveBeenCalled();
    expect(screen.queryByRole("button")).toBeNull();
  });
});
