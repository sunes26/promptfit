import { act, renderHook } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { useAutosave } from "./use-autosave";

beforeEach(() => vi.useFakeTimers());
afterEach(() => vi.useRealTimers());

interface Props {
  value: { text: string };
  enabled?: boolean;
}

describe("useAutosave", () => {
  it("값이 바뀌고 1500ms 뒤에 한 번 저장한다", async () => {
    const save = vi.fn(async () => true);
    const first = { text: "a" };
    const { result, rerender } = renderHook(({ value, enabled }: Props) => useAutosave({ value, save, enabled }), {
      initialProps: { value: first } as Props,
    });
    expect(result.current.status).toBe("idle");
    rerender({ value: { text: "ab" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1499);
    });
    expect(save).not.toHaveBeenCalled();
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ text: "ab" });
    expect(result.current.status).toBe("saved");
  });

  it("입력이 이어지면 마지막 값만 저장한다", async () => {
    const save = vi.fn(async () => true);
    const { rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "a" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(800);
    });
    rerender({ value: { text: "ab" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(save).toHaveBeenCalledTimes(1);
    expect(save).toHaveBeenCalledWith({ text: "ab" });
  });

  it("저장에 실패하면 error가 되고 다시 시도할 수 있다", async () => {
    const save = vi.fn(async () => false);
    const { result, rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "x" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(result.current.status).toBe("error");
    save.mockResolvedValue(true);
    await act(async () => {
      await result.current.retry();
    });
    expect(save).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("saved");
  });

  it("enabled가 false면 저장하지 않는다", async () => {
    const save = vi.fn(async () => true);
    const { rerender } = renderHook(({ value, enabled }: Props) => useAutosave({ value, save, enabled }), {
      initialProps: { value: { text: "" }, enabled: false } as Props,
    });
    rerender({ value: { text: "x" }, enabled: false });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(2000);
    });
    expect(save).not.toHaveBeenCalled();
  });

  it("저장하는 동안 값이 또 바뀌면 끝난 뒤 이어서 저장한다", async () => {
    let release: (ok: boolean) => void = () => undefined;
    const save = vi
      .fn<(v: { text: string }) => Promise<boolean>>()
      .mockImplementationOnce(() => new Promise<boolean>((resolve) => (release = resolve)))
      .mockResolvedValue(true);
    const { result, rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "a" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(result.current.status).toBe("saving");
    rerender({ value: { text: "ab" } });
    await act(async () => {
      release(true);
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(save).toHaveBeenLastCalledWith({ text: "ab" });
    expect(result.current.status).toBe("saved");
  });

  it("화면을 떠날 때 남은 변경을 바로 저장한다", async () => {
    const save = vi.fn(async () => true);
    const { rerender, unmount } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "남은 글" } });
    unmount();
    expect(save).toHaveBeenCalledWith({ text: "남은 글" });
  });

  it("flush는 기다리지 않고 바로 저장한다", async () => {
    const save = vi.fn(async () => true);
    const { result, rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "y" } });
    await act(async () => {
      await result.current.flush();
    });
    expect(save).toHaveBeenCalledWith({ text: "y" });
  });
  it("요청이 너무 많아 실패하면 30초 뒤 한 번 자동으로 다시 저장한다", async () => {
    const save = vi
      .fn<(v: { text: string }) => Promise<boolean | "rate_limited">>()
      .mockResolvedValueOnce("rate_limited")
      .mockResolvedValue(true);
    const { result, rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "x" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    expect(result.current.status).toBe("error");
    await act(async () => {
      await vi.advanceTimersByTimeAsync(29_000);
    });
    expect(save).toHaveBeenCalledTimes(1);
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1_000);
    });
    expect(save).toHaveBeenCalledTimes(2);
    expect(result.current.status).toBe("saved");
  });

  it("그냥 실패한 저장은 자동으로 다시 시도하지 않는다", async () => {
    const save = vi.fn(async () => false);
    const { rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "x" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(60_000);
    });
    expect(save).toHaveBeenCalledTimes(1);
  });

  it("pagehide가 오면 기다리지 않고 남은 변경을 바로 저장한다", async () => {
    const save = vi.fn(async () => true);
    const { rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "닫기 직전" } });
    expect(save).not.toHaveBeenCalled();
    act(() => {
      window.dispatchEvent(new Event("pagehide"));
    });
    expect(save).toHaveBeenCalledWith({ text: "닫기 직전" });
  });

  it("flush는 진행 중인 저장이 끝나기를 기다린다", async () => {
    let release: (ok: boolean) => void = () => undefined;
    const save = vi.fn(() => new Promise<boolean>((resolve) => (release = resolve)));
    const { result, rerender } = renderHook(({ value }: Props) => useAutosave({ value, save }), {
      initialProps: { value: { text: "" } } as Props,
    });
    rerender({ value: { text: "a" } });
    await act(async () => {
      await vi.advanceTimersByTimeAsync(1500);
    });
    let done = false;
    const flushing = result.current.flush().then(() => {
      done = true;
    });
    await act(async () => {
      await Promise.resolve();
    });
    expect(done).toBe(false);
    await act(async () => {
      release(true);
      await flushing;
    });
    expect(done).toBe(true);
  });
});
