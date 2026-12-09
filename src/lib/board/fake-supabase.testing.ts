/**
 * 서버 액션 테스트용 가짜 Supabase 클라이언트. 실제 서비스 코드에서는 가져오지 않는다.
 * 쿼리 체인의 마지막(await·single·maybeSingle)에서 `테이블.동작` 키로 미리 정한 결과를 돌려주고,
 * 어떤 호출이 있었는지 calls에 남긴다. 동작은 체인에서 처음 부른 insert/delete/update/select다.
 */
export interface FakeError {
  readonly code?: string;
  readonly message?: string;
}
export interface FakeResult {
  readonly data?: unknown;
  readonly error?: FakeError | null;
}
export interface FakeStep {
  readonly method: string;
  readonly args: readonly unknown[];
}
export interface FakeCall {
  readonly table: string;
  readonly op: string;
  readonly steps: readonly FakeStep[];
}

export interface FakeSupabaseOptions {
  /** null이면 로그인 안 한 상태 */
  readonly user?: { readonly id: string } | null;
  readonly authThrows?: boolean;
  /** 키는 `board_posts.insert` 처럼 테이블.동작. 배열이면 부를 때마다 차례로 쓰고 마지막 값을 반복한다. */
  readonly results?: Readonly<Record<string, FakeResult | readonly FakeResult[]>>;
  readonly rpcResult?: FakeResult;
}

const OPS = new Set(["insert", "delete", "update", "select"]);

export function createFakeSupabase(options: FakeSupabaseOptions = {}) {
  const calls: FakeCall[] = [];
  const rpcCalls: { name: string; args: unknown }[] = [];
  const counters = new Map<string, number>();
  const user = options.user === undefined ? { id: "user-1" } : options.user;

  function resultFor(key: string): FakeResult {
    const configured = options.results?.[key];
    if (!configured) return { data: null, error: null };
    if (!Array.isArray(configured)) return configured as FakeResult;
    const list = configured as readonly FakeResult[];
    const index = counters.get(key) ?? 0;
    counters.set(key, index + 1);
    return list[Math.min(index, list.length - 1)];
  }

  function from(table: string) {
    const steps: FakeStep[] = [];
    let op = "select";
    let opChosen = false;
    const record = { table, get op() { return op; }, steps } as unknown as FakeCall;
    calls.push(record);
    const chain: unknown = new Proxy(
      {},
      {
        get(_target, prop: string) {
          if (prop === "then") {
            return (resolve: (value: FakeResult) => unknown, reject?: (reason: unknown) => unknown) =>
              Promise.resolve(resultFor(`${table}.${op}`)).then(resolve, reject);
          }
          return (...args: unknown[]) => {
            if (!opChosen && OPS.has(prop)) {
              op = prop;
              opChosen = true;
            }
            steps.push({ method: prop, args });
            return chain;
          };
        },
      },
    );
    return chain;
  }

  const client = {
    auth: {
      getUser: async () => {
        if (options.authThrows) throw new Error("network down");
        return user
          ? { data: { user }, error: null }
          : { data: { user: null }, error: { message: "Auth session missing!" } };
      },
    },
    from,
    rpc: async (name: string, args: unknown) => {
      rpcCalls.push({ name, args });
      return options.rpcResult ?? { data: null, error: null };
    },
  };

  return { client, calls, rpcCalls };
}

/** 체인에서 특정 메서드 호출의 첫 인자를 꺼낸다(검증용). */
export function stepArg(call: FakeCall | undefined, method: string): unknown {
  return call?.steps.find((step) => step.method === method)?.args[0];
}
