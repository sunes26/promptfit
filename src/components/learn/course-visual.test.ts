import { describe, expect, it } from "vitest";
import { IMAGES } from "@/lib/images";
import { courseImage, objectParticle } from "./course-visual";

describe("course-visual", () => {
  it("레벨마다 다른 그림을 고른다", () => {
    expect(courseImage("초급")).toBe(IMAGES.chatBubbles);
    expect(courseImage("중급")).toBe(IMAGES.checklist);
    expect(courseImage("고급")).toBe(IMAGES.bannerStairs);
  });

  it("받침에 따라 을/를을 고른다", () => {
    expect(objectParticle("초급 코스")).toBe("를");
    expect(objectParticle("프롬프트 기본")).toBe("을");
    expect(objectParticle("ChatGPT")).toBe("를");
  });
});
