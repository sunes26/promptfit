import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  session: vi.fn(),
  userLimit: vi.fn(),
  tplLimit: vi.fn(),
  prompts: vi.fn(),
  report: vi.fn(),
}));

vi.mock("@/lib/board/action-context", () => ({ resolveActionContext: mocks.session }));
vi.mock("@/lib/content", () => ({ getPrompts: mocks.prompts }));
vi.mock("@/lib/monitoring", () => ({ reportError: mocks.report }));
vi.mock("@/lib/vault/server/limits", () => ({
  checkVaultLimit: mocks.userLimit,
  checkTemplateResolveLimit: mocks.tplLimit,
}));

import { makeFakeDb, makeRow, type FakeDb } from "@/lib/vault/server/fake-supabase";
import {
  createVaultItemAction,
  deleteVaultItemAction,
  getVaultItemAction,
  importTemplateBookmarksAction,
  importVaultItemsAction,
  listVaultAction,
  resolveTemplatesAction,
  updateVaultItemAction,
} from "./actions";

const validInput = {
  title: "프롬프트",
  body: "[주제]를 설명해 줘",
  originalBody: null,
  sourceType: "custom",
  sourceRef: null,
  sourceHref: null,
  blankValues: {},
};
const prompt = (id: string, slug = id) => ({
  id,
  slug,
  title: `템플릿 ${id}`,
  template: "{{topic}}을 요약해 줘",
  variables: [{ key: "topic", label: "주제" }],
});

let db: FakeDb;

function signIn(options: Parameters<typeof makeFakeDb>[0] = {}): void {
  db = makeFakeDb(options);
  mocks.session.mockResolvedValue({ ok: true, ctx: { supabase: db.client, userId: "user-1" } });
}

beforeEach(() => {
  vi.clearAllMocks();
  mocks.userLimit.mockResolvedValue(true);
  mocks.tplLimit.mockResolvedValue(true);
  mocks.prompts.mockReturnValue([prompt("prompt-aaa", "aaa"), prompt("prompt-bbb", "bbb")]);
  signIn();
});

describe("로그인·요청 제한", () => {
  it("로그인이 없으면 login, env가 없으면 unavailable", async () => {
    mocks.session.mockResolvedValue({ ok: false, error: "login", message: "x" });
    expect(await listVaultAction()).toMatchObject({ ok: false, code: "login" });
    mocks.session.mockResolvedValue({ ok: false, error: "unavailable", message: "x" });
    expect(await createVaultItemAction(validInput)).toMatchObject({ ok: false, code: "unavailable" });
    mocks.session.mockResolvedValue({ ok: false, error: "failed", message: "x" });
    expect(await deleteVaultItemAction("x")).toMatchObject({ ok: false, code: "failed" });
  });

  it("제한에 걸리면 rate_limited(읽기·쓰기 구분)", async () => {
    mocks.userLimit.mockResolvedValue(false);
    expect(await listVaultAction()).toMatchObject({ ok: false, code: "rate_limited" });
    expect(mocks.userLimit).toHaveBeenCalledWith("read", "user-1");
    expect(await createVaultItemAction(validInput)).toMatchObject({ ok: false, code: "rate_limited" });
    expect(mocks.userLimit).toHaveBeenLastCalledWith("write", "user-1");
  });

  it("고치기는 쓰기와 따로 update 한도를 쓴다", async () => {
    const row = makeRow();
    signIn({ rows: [row] });
    await updateVaultItemAction({ id: row.id, title: "새 제목" });
    expect(mocks.userLimit).toHaveBeenCalledWith("update", "user-1");
    expect(mocks.userLimit).not.toHaveBeenCalledWith("write", "user-1");
    await createVaultItemAction(validInput);
    await deleteVaultItemAction(row.id);
    expect(mocks.userLimit).toHaveBeenCalledWith("write", "user-1");
  });

  it("예상 못 한 예외는 던지지 않고 failed", async () => {
    mocks.userLimit.mockRejectedValue(new Error("boom"));
    expect(await listVaultAction()).toMatchObject({ ok: false, code: "failed" });
    expect(mocks.report).toHaveBeenCalled();
  });
});

describe("저장·읽기·고치기·지우기", () => {
  it("저장하면 created:true, 같은 출처를 또 저장하면 created:false", async () => {
    const tpl = { ...validInput, sourceType: "template", sourceRef: "prompt-aaa", sourceHref: "/prompts/aaa" };
    const first = await createVaultItemAction(tpl);
    const second = await createVaultItemAction(tpl);
    expect(first.ok && first.data.created).toBe(true);
    expect(second.ok && second.data.created).toBe(false);
    expect(db.rows).toHaveLength(1);
  });

  it("잘못된 입력은 invalid", async () => {
    expect(await createVaultItemAction({ ...validInput, title: "" })).toMatchObject({ ok: false, code: "invalid" });
    expect(await createVaultItemAction({ ...validInput, sourceHref: "https://evil.example" })).toMatchObject({ code: "invalid" });
    expect(await createVaultItemAction(null)).toMatchObject({ code: "invalid" });
    expect(await getVaultItemAction("not-a-uuid")).toMatchObject({ code: "invalid" });
    expect(await updateVaultItemAction({ id: "00000000-0000-4000-8000-000000000001" })).toMatchObject({ code: "invalid" });
    expect(db.rows).toHaveLength(0);
  });

  it("한도를 넘으면 limit", async () => {
    signIn({ maxRows: 0 });
    expect(await createVaultItemAction(validInput)).toMatchObject({ ok: false, code: "limit" });
  });

  it("목록·상세·수정·삭제가 이어서 동작한다", async () => {
    const row = makeRow({ body: "[주제]" });
    signIn({ rows: [row] });
    const list = await listVaultAction();
    expect(list.ok && list.data).toHaveLength(1);
    expect(await getVaultItemAction(row.id)).toMatchObject({ ok: true, data: { id: row.id } });
    const upd = await updateVaultItemAction({ id: row.id, title: "바뀐 제목" });
    expect(upd.ok && upd.data.title).toBe("바뀐 제목");
    expect(await deleteVaultItemAction(row.id)).toEqual({ ok: true, data: null });
    expect(await getVaultItemAction(row.id)).toMatchObject({ ok: false, code: "not_found" });
  });
});

describe("importVaultItemsAction", () => {
  it("같은 출처는 건너뛰고 나머지를 넣는다", async () => {
    signIn({ rows: [makeRow({ source_type: "template", source_ref: "prompt-aaa" })] });
    const items = [
      { ...validInput, sourceType: "template", sourceRef: "prompt-aaa", sourceHref: "/prompts/aaa" },
      validInput,
    ];
    expect(await importVaultItemsAction(items)).toEqual({ ok: true, data: { imported: 1, skipped: 1, limited: false, processed: 2, failed: false } });
  });

  it("20개 이하는 한도를 한 번만 쓴다", async () => {
    await importVaultItemsAction(Array.from({ length: 20 }, () => validInput));
    expect(mocks.userLimit).toHaveBeenCalledTimes(1);
  });

  it("21개 이상이거나 모양이 틀리면 invalid", async () => {
    expect(await importVaultItemsAction(Array.from({ length: 21 }, () => validInput))).toMatchObject({ code: "invalid" });
    expect(await importVaultItemsAction("x")).toMatchObject({ code: "invalid" });
  });
});

describe("importTemplateBookmarksAction", () => {
  it("서버가 템플릿을 찾아 넣고 없는 id는 건너뛴다", async () => {
    const r = await importTemplateBookmarksAction(["prompt-aaa", "gone", "prompt-bbb"]);
    expect(r).toEqual({ ok: true, data: { imported: 2, skipped: 1, limited: false, processed: 2, failed: false } });
    expect(db.rows.map((x) => x.body)).toEqual(["[주제]을 요약해 줘", "[주제]을 요약해 줘"]);
    expect(db.rows[0]).toMatchObject({ source_type: "template", source_ref: "prompt-aaa", source_href: "/prompts/aaa" });
  });

  it("넣을 id가 많으면 20개 묶음마다 쓰기 한도를 더 쓰고, 막히면 rate_limited", async () => {
    const ids = Array.from({ length: 45 }, (_, i) => `id-${i}`);
    await importTemplateBookmarksAction(ids);
    expect(mocks.userLimit).toHaveBeenNthCalledWith(1, "write", "user-1");
    expect(mocks.userLimit).toHaveBeenNthCalledWith(2, "write", "user-1", 2);
    mocks.userLimit.mockResolvedValueOnce(true).mockResolvedValueOnce(false);
    expect(await importTemplateBookmarksAction(ids)).toMatchObject({ ok: false, code: "rate_limited" });
    expect(db.rows).toHaveLength(0);
  });

  it("두 번 해도 늘지 않는다(다시 해도 같음)", async () => {
    await importTemplateBookmarksAction(["prompt-aaa"]);
    const again = await importTemplateBookmarksAction(["prompt-aaa"]);
    expect(again).toEqual({ ok: true, data: { imported: 0, skipped: 1, limited: false, processed: 1, failed: false } });
    expect(db.rows).toHaveLength(1);
  });

  it("한도에 닿으면 멈추고 limited, 목록 형식이 틀리면 invalid", async () => {
    signIn({ maxRows: 1 });
    const r = await importTemplateBookmarksAction(["prompt-aaa", "prompt-bbb"]);
    expect(r).toEqual({ ok: true, data: { imported: 1, skipped: 0, limited: true, processed: 1, failed: false } });
    expect(await importTemplateBookmarksAction([1])).toMatchObject({ code: "invalid" });
    expect(await importTemplateBookmarksAction(Array.from({ length: 201 }, (_, i) => `id-${i}`))).toMatchObject({ code: "invalid" });
  });
});

describe("resolveTemplatesAction", () => {
  it("로그인 없이 공개 템플릿 입력을 돌려준다", async () => {
    mocks.session.mockResolvedValue({ ok: false, error: "login", message: "x" });
    const r = await resolveTemplatesAction(["prompt-bbb", "none"]);
    expect(r.ok && r.data).toHaveLength(1);
    expect(r.ok && r.data[0]).toMatchObject({ sourceType: "template", sourceRef: "prompt-bbb", body: "[주제]을 요약해 줘" });
    expect(mocks.session).not.toHaveBeenCalled();
  });

  it("IP 제한에 걸리면 rate_limited, 50개 넘으면 invalid, 예외는 failed", async () => {
    mocks.tplLimit.mockResolvedValueOnce(false);
    expect(await resolveTemplatesAction(["prompt-aaa"])).toMatchObject({ code: "rate_limited" });
    expect(await resolveTemplatesAction(Array.from({ length: 51 }, (_, i) => `id-${i}`))).toMatchObject({ code: "invalid" });
    mocks.prompts.mockImplementation(() => {
      throw new Error("content");
    });
    expect(await resolveTemplatesAction(["prompt-aaa"])).toMatchObject({ code: "failed" });
  });
});
