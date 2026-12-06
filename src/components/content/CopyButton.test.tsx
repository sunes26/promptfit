import { describe, expect, it } from "vitest";
import { copyButtonTone } from "./CopyButton";
import { promptCopyTone } from "@/components/prompt/PromptCopyButton";

describe("copyButtonTone", () => {
  it("상태마다 겹치지 않는 색 묶음 하나만 고른다", () => {
    expect(copyButtonTone("surface", "idle")).toContain("text-text-primary");
    expect(copyButtonTone("surface", "copied")).toContain("text-teal-strong");
    expect(copyButtonTone("surface", "copied")).not.toContain("text-text-primary");
    expect(copyButtonTone("surface", "failed")).toContain("text-error-strong");
    expect(copyButtonTone("primary", "failed")).toContain("bg-error-strong");
    expect(copyButtonTone("primary", "failed")).not.toContain("bg-accent");
  });
});

describe("promptCopyTone", () => {
  it("실패하면 기본 색 대신 오류 색만 쓴다", () => {
    expect(promptCopyTone("primary", "failed")).toContain("bg-pen-red");
    expect(promptCopyTone("primary", "failed")).not.toContain("bg-accent");
    expect(promptCopyTone("surface", "failed")).toContain("text-pen-red");
    expect(promptCopyTone("surface", "failed")).not.toContain("text-text-primary");
    expect(promptCopyTone("primary", "idle")).toContain("font-bold");
  });
});
