import { describe, expect, it } from "vitest";
import { generateMetadata, generateStaticParams } from "@/app/courses/[course]/experienced/page";

describe("/courses/beginner/experienced", () => {
  it("공개된 초급 코스에만 정적 주소를 만든다", () => {
    expect(generateStaticParams()).toEqual([{ course: "beginner" }]);
  });

  it("noindex·follow이고 canonical은 두지 않는다(결정 12)", async () => {
    const meta = await generateMetadata({ params: Promise.resolve({ course: "beginner" }) });
    expect(meta.robots).toEqual({ index: false, follow: true });
    expect(meta.alternates).toBeUndefined();
  });

  it("초급이 아닌 코스·없는 코스는 404", async () => {
    await expect(generateMetadata({ params: Promise.resolve({ course: "intermediate" }) })).rejects.toThrow();
    await expect(generateMetadata({ params: Promise.resolve({ course: "nope" }) })).rejects.toThrow();
  });

  it("사이트맵에 넣지 않는다", async () => {
    const { default: sitemap } = await import("@/app/sitemap");
    expect(sitemap().some((e) => e.url.includes("/experienced"))).toBe(false);
  });
});
