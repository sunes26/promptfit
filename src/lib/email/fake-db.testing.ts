/**
 * 메일 테스트용 메모리 DB. 실제 서비스 코드에서는 가져오지 않는다.
 * 알림 코드가 쓰는 만큼만 흉내 낸다: select/eq/is/in/gte/like/order/range/limit/maybeSingle,
 * upsert(onConflict, ignoreDuplicates)+select, update+eq, count head, auth.admin.getUserById.
 */
import type { SupabaseClient } from "@supabase/supabase-js";

type Row = Record<string, unknown>;

export interface FakeAuthUser {
  readonly id: string;
  readonly email: string;
  readonly email_confirmed_at: string | null;
  readonly banned_until?: string | null;
}

export interface FakeDb {
  readonly client: SupabaseClient;
  readonly tables: Record<string, Row[]>;
  readonly authUsers: Map<string, FakeAuthUser>;
}

function likeToRegex(pattern: string): RegExp {
  let out = "";
  for (let i = 0; i < pattern.length; i += 1) {
    const c = pattern[i] as string;
    if (c === "\\" && i + 1 < pattern.length) {
      out += (pattern[i + 1] as string).replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
      i += 1;
    } else if (c === "%") out += ".*";
    else if (c === "_") out += ".";
    else out += c.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
  }
  return new RegExp(`^${out}$`);
}

class Query {
  private filters: ((r: Row) => boolean)[] = [];
  private op: "select" | "update" | "upsert" = "select";
  private patch: Row = {};
  private upsertRow: Row = {};
  private conflictKey = "";
  private headCount = false;
  private rangeFrom = 0;
  private rangeTo = Number.POSITIVE_INFINITY;
  private single = false;
  private returning = false;
  private sortCol = "";
  private sortAsc = true;

  constructor(
    private readonly db: FakeDb,
    private readonly table: string,
  ) {}

  private rows(): Row[] {
    this.db.tables[this.table] ??= [];
    return this.db.tables[this.table] as Row[];
  }

  select(_cols?: string, opts?: { count?: string; head?: boolean }): this {
    if (this.op === "upsert") this.returning = true;
    else if (opts?.head) this.headCount = true;
    return this;
  }
  update(patch: Row): this {
    this.op = "update";
    this.patch = patch;
    return this;
  }
  upsert(row: Row, opts: { onConflict: string; ignoreDuplicates?: boolean }): this {
    this.op = "upsert";
    this.upsertRow = row;
    this.conflictKey = opts.onConflict;
    return this;
  }
  eq(col: string, v: unknown): this {
    this.filters.push((r) => r[col] === v);
    return this;
  }
  is(col: string, v: unknown): this {
    this.filters.push((r) => (r[col] ?? null) === v);
    return this;
  }
  in(col: string, vs: readonly unknown[]): this {
    this.filters.push((r) => vs.includes(r[col]));
    return this;
  }
  gte(col: string, v: string): this {
    this.filters.push((r) => String(r[col]) >= v);
    return this;
  }
  like(col: string, pattern: string): this {
    const re = likeToRegex(pattern);
    this.filters.push((r) => re.test(String(r[col])));
    return this;
  }
  order(col: string, opts?: { ascending?: boolean }): this {
    this.sortCol = col;
    this.sortAsc = opts?.ascending ?? true;
    return this;
  }
  limit(n: number): this {
    this.rangeTo = this.rangeFrom + n - 1;
    return this;
  }
  range(from: number, to: number): this {
    this.rangeFrom = from;
    this.rangeTo = to;
    return this;
  }
  maybeSingle(): this {
    this.single = true;
    return this;
  }

  private run(): { data: unknown; error: null; count?: number } {
    const filtered = this.rows().filter((r) => this.filters.every((f) => f(r)));
    const dir = this.sortAsc ? 1 : -1;
    const matched = this.sortCol
      ? [...filtered].sort((a, b) => String(a[this.sortCol]).localeCompare(String(b[this.sortCol])) * dir)
      : filtered;
    if (this.op === "update") {
      for (const r of matched) Object.assign(r, this.patch);
      return { data: null, error: null };
    }
    if (this.op === "upsert") {
      const key = this.conflictKey;
      if (this.rows().some((r) => r[key] === this.upsertRow[key])) return { data: [], error: null };
      const row = { id: this.rows().length + 1, created_at: new Date().toISOString(), ...this.upsertRow };
      this.rows().push(row);
      return { data: this.returning ? [{ id: row.id }] : null, error: null };
    }
    if (this.headCount) return { data: null, error: null, count: matched.length };
    const page = matched.slice(this.rangeFrom, this.rangeTo + 1);
    return { data: this.single ? (page[0] ?? null) : page, error: null };
  }

  then<T>(resolve: (v: { data: unknown; error: null; count?: number }) => T): Promise<T> {
    return Promise.resolve(this.run()).then(resolve);
  }
}

export function createFakeDb(seed: Partial<Record<string, Row[]>> = {}, users: readonly FakeAuthUser[] = []): FakeDb {
  const db: FakeDb = {
    tables: Object.fromEntries(Object.entries(seed).map(([k, v]) => [k, [...(v ?? [])]])),
    authUsers: new Map(users.map((u) => [u.id, u])),
    client: undefined as unknown as SupabaseClient,
  };
  const client = {
    from: (table: string) => new Query(db, table),
    auth: {
      admin: {
        getUserById: async (id: string) => {
          const user = db.authUsers.get(id);
          return user ? { data: { user }, error: null } : { data: { user: null }, error: { message: "not found" } };
        },
      },
    },
  };
  return Object.assign(db, { client: client as unknown as SupabaseClient });
}
