import { beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/monitoring", () => ({ reportError: vi.fn() }));

import { reportError } from "@/lib/monitoring";
import type { CreateInput } from "../schema";
import { makeFakeDb, makeRow } from "./fake-supabase";
import { createItem, deleteItem, getItem, importItems, listItems, updateItem } from "./repo";

const USER = "user-1";

function input(over: Partial<CreateInput> = {}): CreateInput {
  return {
    title: "새 프롬프트",
    body: "요약해 줘 [주제]",
    originalBody: null,
    sourceType: "custom",
    sourceRef: null,
    sourceHref: null,
    blankValues: {},
    memo: "",
    ...over,
  };
}

function templateInput(ref: string): CreateInput {
  return input({ sourceType: "template", sourceRef: ref, sourceHref: "/prompts/x", originalBody: "요약해 줘 [주제]" });
}

beforeEach(() => vi.mocked(reportError).mockClear());

describe("listItems", () => {
  it("최근 수정순으로 camelCase 항목을 돌려준다", async () => {
    const { client } = makeFakeDb({
      rows: [
        makeRow({ title: "옛것", updated_at: "2026-12-01T00:00:00.000Z" }),
        makeRow({ title: "새것", updated_at: "2026-12-05T00:00:00.000Z", blank_values: { 주제: "AI" } }),
        makeRow({ user_id: "other", title: "남의 것" }),
      ],
    });
    const r = await listItems(client, USER);
    expect(r.ok && r.data.map((i) => i.title)).toEqual(["새것", "옛것"]);
    expect(r.ok && r.data[0]?.blankValues).toEqual({ 주제: "AI" });
  });

  it("blank_values가 객체가 아니면 빈 객체로 둔다", async () => {
    const { client } = makeFakeDb({ rows: [makeRow({ blank_values: ["x"] })] });
    const r = await listItems(client, USER);
    expect(r.ok && r.data[0]?.blankValues).toEqual({});
  });

  it("모양이 틀린 줄은 빼고 DB 오류는 failed로 알린다", async () => {
    const bad = makeFakeDb({ rows: [makeRow({ source_type: "weird" })] });
    const r1 = await listItems(bad.client, USER);
    expect(r1.ok && r1.data).toEqual([]);
    const down = makeFakeDb({ failOn: { select: { message: "down" } } });
    const r2 = await listItems(down.client, USER);
    expect(r2).toMatchObject({ ok: false, code: "failed" });
    expect(reportError).toHaveBeenCalled();
  });
});

describe("getItem", () => {
  it("본인 항목을 읽고, 없으면 not_found", async () => {
    const mine = makeRow();
    const { client } = makeFakeDb({ rows: [mine, makeRow({ user_id: "other" })] });
    expect(await getItem(client, USER, mine.id)).toMatchObject({ ok: true, data: { id: mine.id } });
    expect(await getItem(client, USER, "00000000-0000-4000-8000-ffffffffffff")).toMatchObject({ ok: false, code: "not_found" });
  });

  it("DB 오류는 failed", async () => {
    const { client } = makeFakeDb({ failOn: { select: { message: "down" } } });
    expect(await getItem(client, USER, "x")).toMatchObject({ ok: false, code: "failed" });
  });
});

describe("createItem", () => {
  it("새 항목을 만들어 created:true로 돌려준다", async () => {
    const db = makeFakeDb();
    const r = await createItem(db.client, USER, input({ memo: "메모" }));
    expect(r.ok && r.data.created).toBe(true);
    expect(r.ok && r.data.item.memo).toBe("메모");
    expect(db.rows).toHaveLength(1);
    expect(db.calls[0]?.payload).toMatchObject({ user_id: USER, source_type: "custom", source_ref: null });
  });

  it("같은 출처가 있으면 기존 항목을 created:false로 돌려준다(23505)", async () => {
    const existing = makeRow({ source_type: "template", source_ref: "p1", title: "기존" });
    const db = makeFakeDb({ rows: [existing] });
    const r = await createItem(db.client, USER, templateInput("p1"));
    expect(r.ok && r.data.created).toBe(false);
    expect(r.ok && r.data.item.title).toBe("기존");
    expect(db.rows).toHaveLength(1);
  });

  it("중복인데 기존 항목을 못 읽으면 failed", async () => {
    const db = makeFakeDb({ failOn: { insert: { code: "23505", message: "dup" } } });
    expect(await createItem(db.client, USER, templateInput("p1"))).toMatchObject({ ok: false, code: "failed" });
  });

  it("한도(P0001 saved_prompts_limit)면 limit", async () => {
    const db = makeFakeDb({ maxRows: 0 });
    expect(await createItem(db.client, USER, input())).toMatchObject({ ok: false, code: "limit" });
    expect(reportError).not.toHaveBeenCalled();
  });

  it("그 밖의 오류는 failed로 알리고 본문을 로그에 넣지 않는다", async () => {
    const db = makeFakeDb({ failOn: { insert: { code: "XX000", message: "본문 비밀" } } });
    expect(await createItem(db.client, USER, input({ body: "본문 비밀" }))).toMatchObject({ ok: false, code: "failed" });
    const reported = vi.mocked(reportError).mock.calls[0]?.[0] as Error;
    expect(reported.message).not.toContain("본문 비밀");
  });
});

describe("updateItem", () => {
  it("제목·메모만 고친다", async () => {
    const row = makeRow({ body: "본문 [주제]", blank_values: { 주제: "AI" } });
    const db = makeFakeDb({ rows: [row] });
    const r = await updateItem(db.client, USER, { id: row.id, title: "바뀜", memo: "m" });
    expect(r.ok && r.data.title).toBe("바뀜");
    expect(r.ok && r.data.blankValues).toEqual({ 주제: "AI" });
  });

  it("본문을 바꾸면 사라진 빈칸 값은 정리한다", async () => {
    const row = makeRow({ body: "[주제] [톤]", blank_values: { 주제: "AI", 톤: "부드럽게" } });
    const db = makeFakeDb({ rows: [row] });
    const r = await updateItem(db.client, USER, { id: row.id, body: "[주제]만 남김" });
    expect(r.ok && r.data.blankValues).toEqual({ 주제: "AI" });
  });

  it("본문과 값을 함께 보내면 새 본문 기준으로 정리한다", async () => {
    const row = makeRow({ body: "[주제]", blank_values: {} });
    const db = makeFakeDb({ rows: [row] });
    const r = await updateItem(db.client, USER, { id: row.id, body: "[대상]", blankValues: { 대상: "팀", 없는말: "x" } });
    expect(r.ok && r.data.blankValues).toEqual({ 대상: "팀" });
  });

  it("값만 보내도 지금 본문 기준으로 정리한다", async () => {
    const row = makeRow({ body: "[주제]" });
    const db = makeFakeDb({ rows: [row] });
    const r = await updateItem(db.client, USER, { id: row.id, blankValues: { 주제: "AI", 없는말: "x" } });
    expect(r.ok && r.data.blankValues).toEqual({ 주제: "AI" });
  });

  it("없는 항목은 not_found, 읽기·쓰기 오류는 failed", async () => {
    const db = makeFakeDb();
    expect(await updateItem(db.client, USER, { id: "x", title: "t" })).toMatchObject({ ok: false, code: "not_found" });
    const row = makeRow();
    const down = makeFakeDb({ rows: [row], failOn: { update: { message: "down" } } });
    expect(await updateItem(down.client, USER, { id: row.id, title: "t" })).toMatchObject({ ok: false, code: "failed" });
    const noRead = makeFakeDb({ failOn: { select: { message: "down" } } });
    expect(await updateItem(noRead.client, USER, { id: "x", body: "b" })).toMatchObject({ ok: false, code: "failed" });
  });

  it("고치는 사이 사라졌으면 not_found", async () => {
    const row = makeRow();
    const db = makeFakeDb({ rows: [row] });
    const gone = { ...db.client, from: db.client.from } as typeof db.client;
    // 읽기 뒤 쓰기 전에 지워진 상황
    const origFrom = db.client.from.bind(db.client);
    let n = 0;
    (gone as { from: unknown }).from = (t: string) => {
      n += 1;
      if (n === 2) db.rows.splice(0, db.rows.length);
      return origFrom(t);
    };
    expect(await updateItem(gone, USER, { id: row.id, body: "새 본문" })).toMatchObject({ ok: false, code: "not_found" });
  });
});

describe("deleteItem", () => {
  it("본인 항목을 지우고 data는 null", async () => {
    const row = makeRow();
    const db = makeFakeDb({ rows: [row] });
    expect(await deleteItem(db.client, USER, row.id)).toEqual({ ok: true, data: null });
    expect(db.rows).toHaveLength(0);
  });

  it("없으면 not_found, 오류면 failed", async () => {
    expect(await deleteItem(makeFakeDb().client, USER, "x")).toMatchObject({ ok: false, code: "not_found" });
    const down = makeFakeDb({ failOn: { delete: { message: "down" } } });
    expect(await deleteItem(down.client, USER, "x")).toMatchObject({ ok: false, code: "failed" });
  });
});

describe("importItems", () => {
  it("같은 출처는 건너뛰고 직접 쓴 것은 항상 넣는다", async () => {
    const db = makeFakeDb({ rows: [makeRow({ source_type: "template", source_ref: "p1" })] });
    const r = await importItems(db.client, USER, [templateInput("p1"), templateInput("p2"), input(), input()]);
    expect(r).toEqual({ ok: true, data: { imported: 3, skipped: 1, limited: false, processed: 4, failed: false } });
    expect(db.rows).toHaveLength(4);
  });

  it("한도에 닿으면 멈추고 limited:true", async () => {
    const db = makeFakeDb({ maxRows: 2 });
    const r = await importItems(db.client, USER, [input(), input(), input(), input()]);
    expect(r).toEqual({ ok: true, data: { imported: 2, skipped: 0, limited: true, processed: 2, failed: false } });
  });

  it("그 밖의 오류는 여기까지 한 만큼을 알리고 failed:true로 멈춘다", async () => {
    const db = makeFakeDb({ failOn: { insert: { code: "XX000", message: "x" } } });
    expect(await importItems(db.client, USER, [input()])).toEqual({
      ok: true,
      data: { imported: 0, skipped: 0, limited: false, processed: 0, failed: true },
    });
  });

  it("중간에 오류가 나도 앞에서 처리한 개수를 잃지 않는다", async () => {
    const db = makeFakeDb({ rows: [makeRow({ source_type: "template", source_ref: "p1" })] });
    const real = db.client.from.bind(db.client);
    let inserts = 0;
    vi.spyOn(db.client, "from").mockImplementation((table: string) => {
      const query = real(table);
      const insert = query.insert.bind(query);
      query.insert = ((values: unknown) => {
        inserts += 1;
        if (inserts === 3) throw new Error("network");
        return insert(values as never);
      }) as typeof query.insert;
      return query;
    });
    const r = await importItems(db.client, USER, [templateInput("p1"), input(), input(), input()]);
    expect(r).toEqual({ ok: true, data: { imported: 1, skipped: 1, limited: false, processed: 2, failed: true } });
  });

  it("빈 목록은 아무것도 안 한다", async () => {
    const db = makeFakeDb();
    expect(await importItems(db.client, USER, [])).toEqual({ ok: true, data: { imported: 0, skipped: 0, limited: false, processed: 0, failed: false } });
  });
});
