import { expect, test, type Page } from "@playwright/test";
import mcpData from "../../content/catalog/mcp.json";
import skillData from "../../content/catalog/skills.json";

const isMobile = (page: Page): boolean => (page.viewportSize()?.width ?? 1440) < 768;

/** 목록 위 "전체 · 정렬 · N개" 줄. 카드는 한 쪽에 10개씩이라 개수는 이 줄로 센다 */
const countLine = (page: Page) => page.getByText(/^전체 · .+ · \d+개$/);

test("MCP: 메뉴로 들어가기 → 분야로 거르기 → ChatGPT로 거르기 → 상세 탭 → 검색", async ({ page }) => {
  await page.goto("/");
  if (isMobile(page)) {
    await page.goto("/mcp");
  } else {
    await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "MCP" }).click();
  }
  await expect(page).toHaveURL(/\/mcp$/);
  await expect(page.getByRole("heading", { level: 1 })).toContainText("MCP");

  const devCount = mcpData.items.filter((i) => i.category === "개발").length;
  const chatgptCount = mcpData.items.filter((i) => (i.tools as string[]).includes("chatgpt")).length;

  if (isMobile(page)) await page.getByText("필터·정렬").click();
  const panel = isMobile(page) ? page.locator("details") : page.getByRole("complementary", { name: "필터" });
  await panel.getByRole("checkbox", { name: "개발" }).check();
  await expect(countLine(page)).toContainText(`${devCount}개`);
  await panel.getByRole("checkbox", { name: "개발" }).uncheck();

  await panel.getByRole("checkbox", { name: "ChatGPT" }).check();
  await expect(countLine(page)).toContainText(`${chatgptCount}개`);
  await panel.getByRole("checkbox", { name: "ChatGPT" }).uncheck();
  if (isMobile(page)) await page.getByText("필터·정렬").click();

  // 카드를 누르면 오른쪽 상세 탭이 열리고, Claude Code 설치 문장을 보여 준다
  await page.getByLabel("MCP 찾기").fill("github-mcp-server");
  await page.getByRole("button", { name: "GitHub", exact: true }).click();
  const mcpDrawer = page.getByRole("dialog", { name: "GitHub" });
  await expect(mcpDrawer.getByRole("heading", { name: "Claude Code" })).toBeVisible();
  await mcpDrawer.getByRole("button", { name: "닫기" }).click();
  await expect(mcpDrawer).toBeHidden();

  await page.getByLabel("MCP 찾기").fill("Blender");
  await expect(page.getByRole("heading", { level: 3, name: "Blender" })).toBeVisible();
});

test("스킬: 모음 영역과 GitHub 설치 링크", async ({ page }) => {
  await page.goto("/skills");
  await expect(page.getByRole("heading", { name: "많이 쓰는 스킬 모음" })).toBeVisible();
  const repo = page.getByRole("link", { name: /anthropics\/skills/ }).first();
  await expect(repo).toHaveAttribute("href", "https://github.com/anthropics/skills");
  await expect(repo).toHaveAttribute("target", "_blank");

  // 카드를 누르면 오른쪽 상세 서랍이 열린다(설치 방법 버튼은 없다)
  await expect(page.getByRole("link", { name: /설치 방법/ })).toHaveCount(0);
  await page.getByRole("button", { name: "AI 말투 지우기", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "AI 말투 지우기" });
  await expect(drawer).toContainText("스킬 · 글쓰기");
  await expect(drawer.getByRole("heading", { name: "할 수 있는 일" })).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "설치한 뒤 처음 해 보기" })).toBeVisible();
  await expect(drawer).toContainText("업데이트");

  // 비슷한 스킬(같은 분야에서 데이터 순서로 첫 번째)을 누르면 서랍 내용이 그 스킬로 바뀐다
  const humanizer = skillData.items.find((i) => i.slug === "humanizer")!;
  const similar = skillData.items.find((i) => i.slug !== "humanizer" && i.category === humanizer.category)!;
  await drawer.getByRole("button", { name: new RegExp(similar.name) }).click();
  await expect(page.getByRole("dialog", { name: similar.name })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: /AI 말투 지우기/ }).click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: /GitHub에서 보기/ })).toHaveAttribute(
    "href",
    "https://github.com/blader/humanizer",
  );

  // 넓은 화면: 서랍이 열린 채로 다른 카드를 누르면 내용만 바뀌고, 카드 바깥을 누르면 닫힌다
  // (휴대폰에서는 서랍이 화면을 다 덮어서 닫기 버튼으로만 닫는다)
  if (!isMobile(page)) {
    // 서랍이 열려도 목록·필터는 그대로다(카드 두 줄, 필터 보임)
    const lefts = await page.locator("main article[data-catalog-card]").evaluateAll((els) =>
      [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().left)))],
    );
    expect(lefts).toHaveLength(2);
    await expect(page.getByRole("complementary", { name: "필터" })).toBeVisible();

    // 왼쪽 줄 카드를 누르면 서랍 내용이 그 카드로 바뀐다
    await page.getByRole("button", { name: "문서 함께 쓰기", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "문서 함께 쓰기" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);

    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("button", { name: "AI 말투 지우기", exact: true }).click();
  }
  await drawer.getByRole("button", { name: "닫기" }).click();
  await expect(drawer).toBeHidden();
});

test("커넥터: 메뉴로 들어가기 → AI별 지원 칸 → Gemini로 거르기 → 상세 탭의 AI별 연결 방법", async ({ page }) => {
  await page.goto("/");
  if (isMobile(page)) {
    await page.goto("/connectors");
  } else {
    await page.getByRole("navigation", { name: "주 메뉴" }).getByRole("link", { name: "커넥터" }).click();
  }
  await expect(page).toHaveURL(/\/connectors$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText("커넥터");

  const notion = page.getByRole("article").filter({ has: page.getByRole("heading", { name: "Notion" }) });
  await expect(notion.getByRole("list", { name: "AI별 지원" })).toContainText("Gemini없음");

  if (isMobile(page)) await page.getByText("필터·정렬").click();
  const panel = isMobile(page) ? page.locator("details") : page.getByRole("complementary", { name: "필터" });
  await panel.getByRole("checkbox", { name: "Gemini" }).check();
  await expect(page.getByRole("article")).toHaveCount(6);
  await panel.getByRole("checkbox", { name: "Gemini" }).uncheck();
  if (isMobile(page)) await page.getByText("필터·정렬").click();

  await page.getByRole("button", { name: "Gmail", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "Gmail" });
  await expect(drawer.getByRole("heading", { name: "AI별로 연결하기" })).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Claude" })).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "Gemini" })).toBeVisible();
  await expect(drawer).toContainText("공식 안내 기준");
});
