import type { SupabaseClient } from "@supabase/supabase-js";

/*
 * 테스트용 가짜 Supabase(saved_prompts 한 표). 0037처럼 본인 행만 보이고(RLS),
 * 넣을 때 200개 한도(P0001)와 같은 출처 중복(23505)을 흉내 낸다.
 */

export interface FakeRow {
  id: string;
  user_id: string;
  title: string;
  body: string;
  original_body: string | null;
  source_type: string;
  source_ref: string | null;
  source_href: string | null;
  blank_values: unknown;
  memo: string;
  created_at: string;
  updated_at: string;
}

type Op = "select" | "insert" | "update" | "delete";
interface DbError {
  code?: string;
  message: string;
}

export interface FakeOptions {
  userId?: string;
  rows?: FakeRow[];
  maxRows?: number;
  /** 해당 동작을 이 오류로 실패시킨다 */
  failOn?: Partial<Record<Op, DbError>>;
}

export interface FakeDb {
  client: SupabaseClient;
  rows: FakeRow[];
  calls: { op: Op; payload: unknown }[];
}

let seq = 0;

export function makeRow(over: Partial<FakeRow> = {}): FakeRow {
  seq += 1;
  return {
    id: `00000000-0000-4000-8000-${String(seq).padStart(12, "0")}`,
    user_id: "user-1",
    title: "제목",
    body: "본문 [주제]",
    original_body: null,
    source_type: "custom",
    source_ref: null,
    source_href: null,
    blank_values: {},
    memo: "",
    created_at: "2026-12-01T00:00:00.000Z",
    updated_at: "2026-12-01T00:00:00.000Z",
    ...over,
  };
}

export function makeFakeDb(options: FakeOptions = {}): FakeDb {
  const userId = options.userId ?? "user-1";
  const maxRows = options.maxRows ?? 200;
  const rows: FakeRow[] = [...(options.rows ?? [])];
  const calls: FakeDb["calls"] = [];

  function from() {
    let op: Op = "select";
    let payload: Record<string, unknown> = {};
    const filters: [string, unknown][] = [];
    let order: { col: string; asc: boolean } | null = null;
    let max: number | null = null;
    let mode: "many" | "single" | "maybe" = "many";

    const visible = () => rows.filter((r) => r.user_id === userId && filters.every(([k, v]) => (r as never)[k] === v));

    function run(): { data: unknown; error: DbError | null } {
      calls.push({ op, payload });
      const forced = options.failOn?.[op];
      if (forced) return { data: null, error: forced };
      let hit: FakeRow[];
      if (op === "insert") {
        const mine = rows.filter((r) => r.user_id === String(payload.user_id));
        if (String(payload.user_id) !== userId) return { data: null, error: { code: "42501", message: "rls" } };
        if (mine.length >= maxRows) return { data: null, error: { code: "P0001", message: "saved_prompts_limit" } };
        const dup = payload.source_ref != null && mine.some((r) => r.source_type === payload.source_type && r.source_ref === payload.source_ref);
        if (dup) return { data: null, error: { code: "23505", message: "duplicate key" } };
        const row = makeRow({ ...(payload as Partial<FakeRow>) });
        rows.push(row);
        hit = [row];
      } else if (op === "update") {
        hit = visible();
        hit.forEach((r) => Object.assign(r, payload, { updated_at: "2026-12-02T00:00:00.000Z" }));
      } else if (op === "delete") {
        hit = visible();
        hit.forEach((r) => rows.splice(rows.indexOf(r), 1));
      } else {
        hit = visible();
      }
      if (order) {
        const { col, asc } = order;
        hit = [...hit].sort((a, b) => (String((a as never)[col]) < String((b as never)[col]) ? -1 : 1) * (asc ? 1 : -1));
      }
      if (max !== null) hit = hit.slice(0, max);
      if (mode === "many") return { data: hit, error: null };
      if (hit.length === 0) {
        return mode === "maybe" ? { data: null, error: null } : { data: null, error: { code: "PGRST116", message: "no rows" } };
      }
      return { data: hit[0], error: null };
    }

    const builder: Record<string, unknown> = {
      select: () => builder,
      insert: (p: Record<string, unknown>) => ((op = "insert"), (payload = p), builder),
      update: (p: Record<string, unknown>) => ((op = "update"), (payload = p), builder),
      delete: () => ((op = "delete"), builder),
      eq: (k: string, v: unknown) => (filters.push([k, v]), builder),
      order: (col: string, o?: { ascending?: boolean }) => ((order = { col, asc: o?.ascending ?? true }), builder),
      limit: (n: number) => ((max = n), builder),
      single: () => ((mode = "single"), builder),
      maybeSingle: () => ((mode = "maybe"), builder),
      then: (resolve: (v: unknown) => unknown, reject: (e: unknown) => unknown) => Promise.resolve(run()).then(resolve, reject),
    };
    return builder;
  }

  return { client: { from } as unknown as SupabaseClient, rows, calls };
}
