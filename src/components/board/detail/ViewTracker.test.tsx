import { cleanup, render } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { recordViewAction } from "@/app/board/actions";
import { ViewTracker } from "./ViewTracker";

vi.mock("@/app/board/actions", () => ({ recordViewAction: vi.fn() }));

const record = vi.mocked(recordViewAction);

beforeEach(() => {
  record.mockReset();
  record.mockResolvedValue(undefined);
});
afterEach(cleanup);

describe("ViewTracker", () => {
  it("마운트할 때 한 번만 조회수 액션을 부르고 아무것도 그리지 않는다", () => {
    const { container, rerender } = render(<ViewTracker postId={7} />);
    rerender(<ViewTracker postId={7} />);
    expect(container).toBeEmptyDOMElement();
    expect(record).toHaveBeenCalledTimes(1);
    expect(record).toHaveBeenCalledWith(7);
  });

  it("액션이 실패해도 조용히 넘어간다", async () => {
    record.mockReturnValue(Promise.reject(new Error("fail")));
    expect(() => render(<ViewTracker postId={8} />)).not.toThrow();
    await Promise.resolve();
  });
});
