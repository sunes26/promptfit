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
  await page.getByRole("link", { name: "GitHub", exact: true }).click();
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
  await page.getByRole("link", { name: "AI 말투 지우기", exact: true }).click();
  const drawer = page.getByRole("dialog", { name: "AI 말투 지우기" });
  await expect(drawer).toContainText("스킬 · 글쓰기");
  await expect(drawer.getByRole("heading", { name: "할 수 있는 일" })).toBeVisible();
  await expect(drawer.getByRole("heading", { name: "설치한 뒤 처음 해 보기" })).toBeVisible();
  await expect(drawer).toContainText("업데이트");

  // 비슷한 스킬 첫 줄을 누르면 서랍 내용이 그 스킬로 바뀐다(순서는 데이터가 아니라 서랍이 정한다)
  const firstSimilar = drawer
    .getByRole("heading", { name: "비슷한 스킬" })
    .locator("xpath=following-sibling::ul//button")
    .first();
  const similarName = (await firstSimilar.innerText()).split(String.fromCharCode(10))[0].trim();
  await firstSimilar.click();
  await expect(page.getByRole("dialog", { name: similarName })).toBeVisible();
  await page.getByRole("dialog").getByRole("button", { name: "닫기" }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await page.getByRole("link", { name: "AI 말투 지우기", exact: true }).click();
  await expect(drawer).toBeVisible();
  await expect(drawer.getByRole("link", { name: /GitHub에서 보기/ })).toHaveAttribute(
    "href",
    "https://github.com/blader/humanizer",
  );

  // 넓은 화면: 서랍이 열린 채로 다른 카드를 누르면 내용만 바뀌고, 카드 바깥을 누르면 닫힌다
  // (휴대폰에서는 서랍이 화면을 다 덮어서 닫기 버튼으로만 닫는다)
  if (!isMobile(page)) {
    // 서랍이 열려도 목록·필터는 그대로다(카드 두 줄, 필터 보임)
    const lefts = await page
      .locator("main article[data-catalog-card]")
      .evaluateAll((els) => [...new Set(els.map((el) => Math.round(el.getBoundingClientRect().left)))]);
    expect(lefts).toHaveLength(2);
    await expect(page.getByRole("complementary", { name: "필터" })).toBeVisible();

    // 왼쪽 줄 카드를 누르면 서랍 내용이 그 카드로 바뀐다
    await page.getByRole("link", { name: "문서 함께 쓰기", exact: true }).click();
    await expect(page.getByRole("dialog", { name: "문서 함께 쓰기" })).toBeVisible();
    await expect(page.getByRole("dialog")).toHaveCount(1);

    await page.getByRole("heading", { level: 1 }).click();
    await expect(page.getByRole("dialog")).toHaveCount(0);

    await page.getByRole("link", { name: "AI 말투 지우기", exact: true }).click();
  }
  await drawer.getByRole("button", { name: "닫기" }).click();
  await expect(drawer).toBeHidden();
});

type SkillRow = (typeof skillData.items)[number];

const squash = (text: string): string => text.toLowerCase().replace(/\s+/g, "");

/** 카드에 보이는 칸(이름·영문명·설명·분류·저장소). 목록 화면이 처음부터 들고 있는 검색 칸이다 */
const baseText = (i: SkillRow): string =>
  squash([i.name, i.english, i.description, i.category, i.repo].join(" "));

/** 목록을 내려받을 때 같이 오지 않는 상세 글 */
const detailText = (i: SkillRow): string =>
  squash([i.english, i.example, i.details.forWho, ...i.details.can, i.details.result].join(" "));

/** details.can에만 있고, 어느 카드의 기본 칸에도 없으며, 딱 한 항목의 상세 글에만 나오는 말을 데이터에서 찾는다 */
function detailOnlyWord(): { word: string; item: SkillRow } {
  const bases = skillData.items.map(baseText);
  const details = skillData.items.map(detailText);
  for (const item of skillData.items) {
    for (const raw of item.details.can.join(" ").split(/[\s,.·()'"“”‘’/]+/)) {
      const word = squash(raw);
      if (word.length < 3 || bases.some((b) => b.includes(word))) continue;
      if (details.filter((d) => d.includes(word)).length === 1) return { word: raw, item };
    }
  }
  throw new Error("상세 글에만 있는 말을 찾지 못했어요");
}

test("스킬: 이름·설명에 없고 상세 글에만 있는 말로도 찾고, 서랍에 비슷한 스킬이 나온다", async ({ page }) => {
  const { word, item } = detailOnlyWord();
  await page.goto("/skills");
  await page.getByLabel("스킬 찾기").fill(word);
  await expect(page.getByRole("heading", { level: 3, name: item.name, exact: true })).toBeVisible();
  await expect(countLine(page)).toContainText("1개");

  // 검색 글은 따로 받아 오므로 목록에는 없던 말이 검색 뒤에 나타난 것이다. 비슷한 스킬도 서랍을 열 때 받아 온다
  await page.getByRole("link", { name: item.name, exact: true }).click();
  const drawer = page.getByRole("dialog", { name: item.name });
  await expect(drawer.getByRole("heading", { name: "비슷한 스킬" })).toBeVisible();
  await expect(
    drawer.getByRole("heading", { name: "비슷한 스킬" }).locator("xpath=following-sibling::ul//button"),
  ).not.toHaveCount(0);
});

test("스킬 페이지: 이름·이동 경로·사용 단계·GitHub 버튼", async ({ page }) => {
  const humanizer = skillData.items.find((i) => i.slug === "humanizer")!;
  await page.goto("/skills/humanizer");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(humanizer.name);
  const crumbs = page.getByRole("navigation", { name: "경로" });
  await expect(crumbs.getByRole("link", { name: "스킬" })).toHaveAttribute("href", "/skills");
  await expect(page.getByRole("heading", { name: "이렇게 써요" })).toBeVisible();
  await expect(page.getByRole("link", { name: /GitHub에서 보기/ })).toHaveAttribute(
    "href",
    "https://github.com/blader/humanizer",
  );
  await page.getByRole("link", { name: "목록으로 돌아가기" }).click();
  await expect(page).toHaveURL(/\/skills$/);
});

test("스킬: 서랍의 '이 스킬 페이지로 보기'로 항목 페이지에 간다", async ({ page }) => {
  const humanizer = skillData.items.find((i) => i.slug === "humanizer")!;
  await page.goto("/skills");
  await page.getByRole("link", { name: humanizer.name, exact: true }).click();
  const drawer = page.getByRole("dialog", { name: humanizer.name });
  // 상세는 서랍이 열릴 때 받아 오므로 내용이 나타날 때까지 자동으로 기다린다
  await expect(drawer.getByRole("heading", { name: "이렇게 써요" })).toBeVisible();
  await drawer.getByRole("link", { name: "이 스킬 페이지로 보기" }).click();
  await expect(page).toHaveURL(/\/skills\/humanizer$/);
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(humanizer.name);
});

test("커넥터: 메뉴로 들어가기 → AI별 지원 칸 → Gemini로 거르기 → 상세 탭의 AI별 연결 방법", async ({
  page,
}) => {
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

test("스킬 목록: 카드 이름은 진짜 링크이고, 그냥 누르면 서랍이 열린다", async ({ page }) => {
  await page.goto("/skills");
  const link = page.getByRole("link", { name: "AI 말투 지우기", exact: true });
  await expect(link).toHaveAttribute("href", "/skills/humanizer");

  await link.click();
  await expect(page.getByRole("dialog", { name: "AI 말투 지우기" })).toBeVisible();
  await expect(page).toHaveURL(/\/skills$/);
});

test("스킬 목록: 수정 키를 누른 클릭은 서랍 대신 항목 페이지로 간다", async ({ page }) => {
  await page.goto("/skills");
  await page.getByRole("link", { name: "AI 말투 지우기", exact: true }).click({ modifiers: ["Shift"] });
  await expect(page.getByRole("dialog")).toHaveCount(0);
});

for (const [kind, label, path, count] of [
  ["스킬", "스킬", "/skills", skillData.items.length],
  ["MCP", "MCP", "/mcp", mcpData.items.length],
] as const) {
  test(`${label} 목록: 전체 ${kind} 목록에 항목마다 링크가 있다`, async ({ page }) => {
    await page.goto(path);
    const details = page.locator("details", { hasText: `전체 ${kind} 목록 보기 (${count}개)` });
    await expect(details).toHaveCount(1);
    // 접혀 있어도 링크는 문서에 있다
    await expect(details.locator(`a[href^="${path}/"]`)).toHaveCount(count);
    await expect(details.getByRole("link").first()).toBeHidden();
    await details.locator("summary").click();
    await expect(details.getByRole("link").first()).toBeVisible();
    await expect(
      details.locator(`a[href="${path}/${(path === "/skills" ? skillData : mcpData).items[0]!.slug}"]`),
    ).toHaveCount(1);
  });
}

for (const path of ["/skills", "/mcp"]) {
  test(`${path}: 어떤 너비에서도 가로로 넘치지 않고, lg 미만은 "n / 전체" 쪽 이동을 쓴다`, async ({ page }) => {
    for (const width of [375, 768, 789, 1024, 1280]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(countLine(page)).toBeVisible();
      const overflow = await page.evaluate(() => ({
        scroll: document.documentElement.scrollWidth,
        client: document.documentElement.clientWidth,
      }));
      expect(overflow.scroll, `${path} @${width}`).toBe(overflow.client);

      const nav = page.getByRole("navigation", { name: "페이지 이동" });
      const numbered = nav.getByRole("button", { name: "2", exact: true });
      if (width < 1024) {
        await expect(numbered).toBeHidden();
        await expect(nav.getByText("/", { exact: false }).first()).toBeVisible();
      } else {
        await expect(numbered).toBeVisible();
      }
    }
  });
}
