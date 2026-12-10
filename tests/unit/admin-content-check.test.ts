import { describe, expect, it, vi } from "vitest";
import { buildIssues, extractLinks, extractShotNotes, type ContentPage } from "@/lib/admin/content-check-model";
import { checkLinks } from "@/lib/admin/link-check";

vi.mock("server-only", () => ({}));

const page: ContentPage = {
  path: "/guides/basics/a",
  source: "content/guides/basics/a.mdx",
  title: "글",
  lastVerified: "2026-09-01",
  links: ["https://a.com/x"],
  shotNotes: [],
};

describe("콘텐츠 점검", () => {
  it("링크는 코드·예시 주소를 빼고 뒤 문장부호를 떼어 낸다", () => {
    const text = "[a](https://a.com/x) 그리고 https://b.com/y. `https://api.c.com/v1` https://example.com\n```\nhttps://d.com\n```\nhttps://a.com/x에서";
    expect(extractLinks(text)).toEqual(["https://a.com/x", "https://b.com/y"]);
  });

  it("SCREENSHOT 주석만 빠진 화면으로 본다", () => {
    expect(extractShotNotes("{/* SCREENSHOT: 도구별 캡처 */} {/* 다른 메모 */}")).toEqual(["도구별 캡처"]);
  });

  it("90일을 넘으면 오래된 확인일, 깨진 주소가 있으면 링크 문제", () => {
    const at = (day: string) => Date.parse(`${day}T00:00:00Z`);
    expect(buildIssues([page], new Set(), at("2026-11-30"))).toEqual([]);
    expect(buildIssues([page], new Set(["https://a.com/x"]), at("2026-12-01")).map((i) => i.kind)).toEqual(["stale", "link"]);
  });

  it("404·410·없는 도메인만 깨짐, 막힘은 확인 못 함", async () => {
    const status: Record<string, number> = { "https://ok.com": 200, "https://gone.com": 404, "https://block.com": 403, "https://head.com": 200 };
    const fetcher = async (url: string, init: RequestInit) => {
      if (url === "https://nx.com") throw Object.assign(new TypeError("fetch failed"), { cause: { code: "ENOTFOUND" } });
      if (url === "https://slow.com") throw new Error("timeout");
      if (url === "https://head.com" && init.method === "HEAD") return { status: 405 };
      return { status: status[url] };
    };
    const report = await checkLinks([...Object.keys(status), "https://nx.com", "https://slow.com"], fetcher);
    expect(report).toEqual({ checked: 6, broken: ["https://gone.com", "https://nx.com"], unknown: 2 });
  });
});

describe("사이드바 시안 구성", () => {
  it("그룹과 설정 메뉴(금칙어 분리), 모든 항목에 아이콘", async () => {
    const { buildNavGroups } = await import("@/components/admin/AdminShell");
    const groups = buildNavGroups({ reports: 0, errorReports: 0, courseRequests: 0, contact: 0 }, "admin");
    expect(groups.map((g) => g.title)).toEqual(["개요", "처리함", "회원", "운영", "설정"]);
    expect(groups.at(-1)?.items.map((i) => i.label)).toEqual(["사이트 설정", "금칙어", "감사 로그"]);
    expect(groups.flatMap((g) => g.items).every((i) => i.icon)).toBe(true);
  });
});
