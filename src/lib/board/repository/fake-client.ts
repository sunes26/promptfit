/**
 * 테스트용 가짜 Supabase 클라이언트. 체이너블 메서드 호출을 기록하고, await 하면 resolve가 정한 값을 돌려준다.
 * 프로덕션 코드에서는 쓰지 않는다.
 */
export type FakeOp = readonly [method: string, ...args: unknown[]];

export interface FakeCall {
  readonly kind: "from" | "rpc";
  readonly name: string;
  readonly ops: readonly FakeOp[];
}

export interface FakeResult {
  readonly data?: unknown;
  readonly error?: { message: string } | null;
  readonly count?: number | null;
}

export type FakeResolver = (call: FakeCall) => FakeResult;

const CHAIN_METHODS = [
  "select",
  "eq",
  "neq",
  "gte",
  "lte",
  "lt",
  "gt",
  "in",
  "or",
  "order",
  "range",
  "limit",
  "maybeSingle",
  "single",
] as const;

function createBuilder(
  kind: FakeCall["kind"],
  name: string,
  resolve: FakeResolver,
  args?: unknown,
  rpcOptions?: unknown,
) {
  const ops: FakeOp[] =
    kind === "rpc" ? [["rpc", args, ...(rpcOptions === undefined ? [] : [rpcOptions])]] : [];
  const builder: Record<string, unknown> = {
    then(onFulfilled: (value: FakeResult) => unknown, onRejected?: (reason: unknown) => unknown) {
      const result = resolve({ kind, name, ops });
      return Promise.resolve({ data: null, error: null, count: null, ...result }).then(
        onFulfilled,
        onRejected,
      );
    },
  };
  for (const method of CHAIN_METHODS) {
    builder[method] = (...methodArgs: unknown[]) => {
      ops.push([method, ...methodArgs]);
      return builder;
    };
  }
  return builder;
}

export interface FakeClientOptions {
  readonly resolve: FakeResolver;
  readonly user?: { id: string } | null;
  readonly authError?: { message: string } | null;
}

export function createFakeClient(options: FakeClientOptions) {
  const calls: FakeCall[] = [];
  const record: FakeResolver = (call) => {
    calls.push(call);
    return options.resolve(call);
  };
  const client = {
    from: (table: string) => createBuilder("from", table, record),
    rpc: (fn: string, args?: unknown, rpcOptions?: unknown) =>
      createBuilder("rpc", fn, record, args, rpcOptions),
    auth: {
      getUser: async () => ({
        data: { user: options.user ?? null },
        error: options.authError ?? null,
      }),
    },
  };
  return { client, calls };
}

/** 호출에 기록된 연산 중 이름이 같은 첫 번째 것의 인자 */
export function opArgs(call: FakeCall, method: string): unknown[] | undefined {
  return call.ops.find((op) => op[0] === method)?.slice(1);
}

export function opsNamed(call: FakeCall, method: string): unknown[][] {
  return call.ops.filter((op) => op[0] === method).map((op) => op.slice(1));
}
