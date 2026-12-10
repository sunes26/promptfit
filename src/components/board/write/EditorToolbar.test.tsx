import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { EditorToolbar } from "./EditorToolbar";

const fetchMock = vi.fn();

const png = (name = "a.png") => new File([new Uint8Array([0x89, 0x50, 0x4e, 0x47])], name, { type: "image/png" });

function ok(url: string): Response {
  return new Response(JSON.stringify({ success: true, data: { url } }), { status: 200 });
}
function fail(status: number, error?: string): Response {
  return new Response(error ? JSON.stringify({ success: false, error }) : "<html>", { status });
}

function setup(imageCount = 0) {
  const onInsertImage = vi.fn();
  render(<EditorToolbar onFormat={() => {}} imageCount={imageCount} onInsertImage={onInsertImage} />);
  const input = document.querySelector<HTMLInputElement>('input[type="file"]')!;
  return { onInsertImage, input };
}

function pick(input: HTMLInputElement, files: File[]) {
  fireEvent.change(input, { target: { files } });
}

beforeEach(() => {
  fetchMock.mockReset();
  vi.stubGlobal("fetch", fetchMock);
});
afterEach(() => vi.unstubAllGlobals());

describe("EditorToolbar 사진 올리기", () => {
  it("올리는 동안 진행 상태를 알리고, 성공하면 주소를 하나씩 넘긴다", async () => {
    let release: (r: Response) => void = () => {};
    fetchMock
      .mockReturnValueOnce(new Promise<Response>((resolve) => (release = resolve)))
      .mockResolvedValueOnce(ok("/api/board/images/b.png"));
    const { onInsertImage, input } = setup();
    pick(input, [png("a.png"), png("b.png")]);

    expect(await screen.findByRole("status")).toHaveTextContent("사진 2장 올리는 중…");
    expect(screen.getByRole("button", { name: "이미지 첨부" })).toBeDisabled();
    release(ok("/api/board/images/a.png"));

    await waitFor(() => expect(onInsertImage).toHaveBeenCalledTimes(2));
    expect(onInsertImage.mock.calls.map((c) => c[0])).toEqual(["/api/board/images/a.png", "/api/board/images/b.png"]);
    expect(screen.getByRole("status")).toHaveTextContent("");
    expect(screen.queryByRole("alert")).not.toBeInTheDocument();
    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("/api/board/images");
    expect(init.method).toBe("POST");
    expect((init.body as FormData).get("file")).toBeInstanceOf(File);
  });

  it("형식은 보내기 전에, 줄여도 4MB를 넘는 사진은 줄인 뒤에 걸러 파일 이름과 함께 알린다", async () => {
    const { onInsertImage, input } = setup();
    const svg = new File(["<svg/>"], "x.svg", { type: "image/svg+xml" });
    const big = new File([new Uint8Array(4 * 1024 * 1024 + 1)], "big.png", { type: "image/png" });
    pick(input, [svg, big]);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("x.svg: jpg, png, webp, gif 사진만 올릴 수 있어요.");
    await waitFor(() => expect(screen.getByRole("alert")).toHaveTextContent("big.png: 사진을 4MB 아래로 줄이지 못했어요."));
    expect(fetchMock).not.toHaveBeenCalled();
    expect(onInsertImage).not.toHaveBeenCalled();
  });

  it("본문에 든 사진과 합쳐 10장을 넘기는 파일은 보내지 않는다", async () => {
    fetchMock.mockResolvedValue(ok("/api/board/images/x.png"));
    const { onInsertImage, input } = setup(9);
    pick(input, [png("a.png"), png("b.png")]);

    await waitFor(() => expect(onInsertImage).toHaveBeenCalledTimes(1));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(await screen.findByRole("alert")).toHaveTextContent("b.png: 사진은 글 하나에 10장까지 넣을 수 있어요.");
  });

  it("서버가 알려 준 이유를 빨간 줄에 파일 이름과 함께 보여 주고, 성공한 사진은 그대로 넣는다", async () => {
    fetchMock
      .mockResolvedValueOnce(fail(403, "지금은 사진을 올릴 수 없어요. 메일 인증을 마쳤는지 확인해 주세요."))
      .mockResolvedValueOnce(ok("/api/board/images/b.png"));
    const { onInsertImage, input } = setup();
    pick(input, [png("a.png"), png("b.png")]);

    expect(await screen.findByRole("alert")).toHaveTextContent("a.png: 지금은 사진을 올릴 수 없어요. 메일 인증을");
    expect(onInsertImage).toHaveBeenCalledWith("/api/board/images/b.png");
  });

  it("JSON이 아닌 응답(413 등)과 네트워크 오류도 문구로 바꿔 보여 준다", async () => {
    fetchMock.mockResolvedValueOnce(fail(413)).mockRejectedValueOnce(new TypeError("Failed to fetch"));
    const { input } = setup();
    pick(input, [png("a.png"), png("b.png")]);

    const alert = await screen.findByRole("alert");
    await waitFor(() => expect(alert).toHaveTextContent("b.png: 연결에 문제가 있어"));
    expect(alert).toHaveTextContent("a.png: 사진은 한 장에 4MB까지 올릴 수 있어요.");
  });
});
