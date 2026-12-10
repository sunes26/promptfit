import { afterEach, describe, expect, it, vi } from "vitest";
import { memoizeInProduction } from "./memo";

afterEach(() => vi.unstubAllEnvs());

describe("memoizeInProduction", () => {
  it("개발·테스트에서는 매번 다시 계산한다", () => {
    const compute = vi.fn(() => ({ n: 1 }));
    const get = memoizeInProduction(compute);
    get();
    get();
    expect(compute).toHaveBeenCalledTimes(2);
  });

  it("운영에서는 한 번만 계산하고 호출마다 복사본을 준다", () => {
    vi.stubEnv("NODE_ENV", "production");
    const compute = vi.fn(() => ({ list: [1, 2] }));
    const get = memoizeInProduction(compute);
    const a = get();
    a.list.push(3);
    const b = get();
    expect(compute).toHaveBeenCalledTimes(1);
    expect(b.list).toEqual([1, 2]);
    expect(b).not.toBe(a);
  });

  it("clone: false면 운영에서 같은 객체를 복사 없이 돌려준다", () => {
    vi.stubEnv("NODE_ENV", "production");
    const compute = vi.fn(() => new Map([["a", 1]]));
    const get = memoizeInProduction(compute, { clone: false });
    expect(get()).toBe(get());
    expect(compute).toHaveBeenCalledTimes(1);
  });
});
