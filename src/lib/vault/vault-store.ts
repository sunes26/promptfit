import {
  createVaultItemAction,
  deleteVaultItemAction,
  listVaultAction,
  updateVaultItemAction,
} from "@/app/me/prompts/actions";
import { reportError } from "@/lib/monitoring";
import {
  LOCAL_VAULT_KEY,
  createLocalItem,
  readLocalItems,
  removeLocalItems,
  sortItems,
  updateLocalItem,
} from "./local-store";
import { hasSessionCookie } from "./session-cookie";
import { VAULT_MESSAGES, type VaultCreateInput, type VaultItem, type VaultResult, type VaultUpdateInput } from "./types";

/*
 * 보관함 모듈 저장소. 저장 버튼·목록·상세가 같은 상태를 본다(useSyncExternalStore).
 * userId가 있으면 회원(서버 액션), 없으면 비회원(이 브라우저 localStorage).
 * 로그인 상태는 VaultSync가 setUser로 알려 준다.
 * 세션 쿠키는 있는데 회원 id를 아직 모르면(로그인 확인 중) 비회원으로 오해하지 않도록 ready:false로 기다린다.
 */

/** 로그인 확인이 이만큼 지나도 회원이 안 나오면(만료된 쿠키 등) 비회원으로 본다. */
export const SESSION_WAIT_MS = 5000;

export interface VaultState {
  /** 처음 불러오기 끝남 */
  readonly ready: boolean;
  readonly userId: string | null;
  readonly items: readonly VaultItem[];
  readonly error: string | null;
  /** 회원일 때 이 브라우저 localStorage에 아직 남은 항목 수(계정으로 못 옮긴 것). 비회원은 0 */
  readonly pendingLocal: number;
}

const INITIAL: VaultState = Object.freeze({
  ready: false,
  userId: null,
  items: Object.freeze([]) as readonly VaultItem[],
  error: null,
  pendingLocal: 0,
});

let state: VaultState = INITIAL;
let started = false;
let epoch = 0;
let listening = false;
let waiting = false;
let waitTimer: ReturnType<typeof setTimeout> | null = null;
const listeners = new Set<() => void>();

const isBrowser = (): boolean => typeof window !== "undefined";

function set(next: VaultState): void {
  state = next;
  listeners.forEach((cb) => cb());
}

function patch(partial: Partial<VaultState>): void {
  set({ ...state, ...partial });
}

function getSnapshot(): VaultState {
  return state;
}

function getServerSnapshot(): VaultState {
  return INITIAL;
}

function onStorage(event: StorageEvent): void {
  if (event.key !== null && event.key !== LOCAL_VAULT_KEY) return;
  if (state.userId !== null) patch({ pendingLocal: readLocalItems().length });
  else if (state.ready) patch({ items: readLocalItems() });
}

function subscribe(cb: () => void): () => void {
  listeners.add(cb);
  if (isBrowser() && !listening) {
    window.addEventListener("storage", onStorage);
    listening = true;
  }
  return () => {
    listeners.delete(cb);
    if (listeners.size === 0 && listening) {
      window.removeEventListener("storage", onStorage);
      listening = false;
    }
  };
}

const failure = (message: string = VAULT_MESSAGES.failed): { ok: false; code: "failed"; message: string } => ({
  ok: false,
  code: "failed",
  message,
});

/** 서버 액션이 던져도 결과 모양으로 돌려준다. */
async function guard<T>(run: () => Promise<VaultResult<T>>, scope: string): Promise<VaultResult<T>> {
  try {
    return await run();
  } catch (error) {
    reportError(error, { scope });
    return failure();
  }
}

/** 같은 id는 바꾸고 없으면 넣은 새 목록(updatedAt 내림차순). */
export function upsertItem(items: readonly VaultItem[], item: VaultItem): VaultItem[] {
  return sortItems([item, ...items.filter((i) => i.id !== item.id)]);
}

async function loadMember(myEpoch: number): Promise<void> {
  const res = await guard(() => listVaultAction(), "vault.list");
  if (myEpoch !== epoch) return;
  if (res.ok) patch({ ready: true, items: sortItems(res.data), error: null });
  else patch({ ready: true, error: res.message });
}

function loadGuest(): void {
  patch({ ready: true, items: readLocalItems(), error: null });
}

function load(): Promise<void> {
  if (waiting) return Promise.resolve();
  if (state.userId === null) {
    loadGuest();
    return Promise.resolve();
  }
  return loadMember(epoch);
}

function clearWait(): void {
  waiting = false;
  if (waitTimer !== null) clearTimeout(waitTimer);
  waitTimer = null;
}

function applyUser(userId: string | null): void {
  started = true;
  epoch += 1;
  if (userId === null) {
    set({ ...INITIAL, ready: isBrowser(), items: isBrowser() ? readLocalItems() : [] });
    return;
  }
  // 합치기가 끝나면 refreshPending이 남은 수를 알린다(합치는 동안 안내가 깜빡이지 않게 0으로 시작).
  set({ ...INITIAL, userId });
  void loadMember(epoch);
}

/** 로그인 상태가 바뀌면 목록을 다시 받는다. 같은 사용자면 아무것도 하지 않는다. */
function setUser(userId: string | null): void {
  if (started && state.userId === userId && !waiting) return;
  clearWait();
  applyUser(userId);
}

/**
 * 세션 쿠키는 있는데 회원 id를 아직 모를 때: 비회원 목록을 보이지 않고 ready:false로 기다린다.
 * 회원이 나오면 setUser(id), 없으면(setUser(null)) 또는 SESSION_WAIT_MS 뒤에 비회원으로 연다.
 */
function awaitMember(): void {
  if (waiting || (started && state.userId !== null)) return;
  started = true;
  epoch += 1;
  waiting = true;
  set(INITIAL);
  const mine = epoch;
  waitTimer = setTimeout(() => {
    if (!waiting || mine !== epoch) return;
    clearWait();
    applyUser(null);
  }, SESSION_WAIT_MS);
}

/** 회원일 때 이 브라우저에 남은 항목 수를 다시 센다(합치기 뒤). */
function refreshPending(): void {
  if (state.userId === null) return;
  const count = readLocalItems().length;
  if (count !== state.pendingLocal) patch({ pendingLocal: count });
}

/** VaultSync가 없는 자리(테스트·미리보기)에서도 비회원으로 읽기 시작한다. */
function ensureStarted(): void {
  if (started) return;
  if (hasSessionCookie()) awaitMember();
  else setUser(null);
}

async function create(input: VaultCreateInput): Promise<VaultResult<{ item: VaultItem; created: boolean }>> {
  if (state.userId === null) {
    const res = createLocalItem(input);
    if (res.ok) patch({ items: readLocalItems() });
    return res;
  }
  const mine = epoch;
  const res = await guard(() => createVaultItemAction(input), "vault.create");
  if (res.ok && mine === epoch) patch({ items: upsertItem(state.items, res.data.item) });
  return res;
}

async function update(id: string, change: VaultUpdateInput): Promise<VaultResult<VaultItem>> {
  if (state.userId === null) {
    const res = updateLocalItem(id, change);
    if (res.ok) patch({ items: readLocalItems() });
    return res;
  }
  const mine = epoch;
  const res = await guard(() => updateVaultItemAction({ id, ...change }), "vault.update");
  if (res.ok && mine === epoch) patch({ items: upsertItem(state.items, res.data) });
  return res;
}

async function remove(id: string): Promise<VaultResult<null>> {
  if (state.userId === null) {
    const res = removeLocalItems([id]);
    if (res.ok) patch({ items: readLocalItems() });
    return res;
  }
  const mine = epoch;
  const res = await guard(() => deleteVaultItemAction(id), "vault.delete");
  if (res.ok && mine === epoch) patch({ items: state.items.filter((i) => i.id !== id) });
  return res;
}

export interface AddLocalResult {
  /** 새로 넣은 개수 */
  added: number;
  /** 한도에 닿아 멈췄다 */
  limited: boolean;
  /** 한도가 아닌 이유(저장소 쓰기 실패 등)로 멈췄다 */
  failed: boolean;
  /** inputs와 같은 순서: 지금 이 브라우저에 있는가(새로 넣었거나 이미 있었음) */
  present: readonly boolean[];
}

/** 비회원 브라우저에 여러 개를 넣는다(북마크 이전). 한도에 닿거나 저장에 실패하면 거기서 멈춘다. */
function addLocalMany(inputs: readonly VaultCreateInput[]): AddLocalResult {
  let added = 0;
  let limited = false;
  let failed = false;
  const present: boolean[] = inputs.map(() => false);
  for (const [index, input] of inputs.entries()) {
    const res = createLocalItem(input);
    if (res.ok) {
      present[index] = true;
      if (res.data.created) added += 1;
      continue;
    }
    limited = res.code === "limit";
    failed = !limited;
    break;
  }
  if (state.userId === null && state.ready) patch({ items: readLocalItems() });
  return { added, limited, failed, present };
}

function resetForTest(): void {
  clearWait();
  started = false;
  epoch += 1;
  state = INITIAL;
  listeners.clear();
}

export const vaultStore = {
  getSnapshot,
  getServerSnapshot,
  subscribe,
  setUser,
  awaitMember,
  refreshPending,
  ensureStarted,
  refresh: load,
  create,
  update,
  remove,
  addLocalMany,
  resetForTest,
};
