import { cleanup, fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { CourseRequestBand } from "./CourseRequestBand";

afterEach(cleanup);

describe("CourseRequestBand", () => {
  it("너무 짧으면 안내하고 보내지 않는다", () => {
    const onSubmit = vi.fn();
    render(<CourseRequestBand onSubmit={onSubmit} />);
    fireEvent.change(screen.getByLabelText("어떤 걸 배우고 싶나요?"), { target: { value: "AI" } });
    fireEvent.click(screen.getByRole("button", { name: "요청 보내기" }));
    expect(screen.getByRole("alert")).toHaveTextContent("5자 이상");
    expect(onSubmit).not.toHaveBeenCalled();
  });

  it("고른 도구와 함께 보내고 접수 안내를 보여 준다", async () => {
    const onSubmit = vi.fn().mockResolvedValue(undefined);
    render(<CourseRequestBand onSubmit={onSubmit} />);
    expect(screen.getByRole("heading", { name: "배우고 싶은 코스가 없나요?" })).toBeInTheDocument();
    fireEvent.change(screen.getByLabelText("어떤 걸 배우고 싶나요?"), {
      target: { value: "발표 자료 만드는 법" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Claude" }));
    fireEvent.click(screen.getByRole("button", { name: "요청 보내기" }));
    await waitFor(() => expect(screen.getByRole("status")).toHaveTextContent("요청을 받았어요"));
    expect(onSubmit).toHaveBeenCalledWith({ text: "발표 자료 만드는 법", tools: ["Claude"] });
  });
});
