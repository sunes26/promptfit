import {
  importTemplateBookmarksAction,
  importVaultItemsAction,
  resolveTemplatesAction,
} from "@/app/me/prompts/actions";
import { reportError } from "@/lib/monitoring";
import { progressStore } from "@/lib/progress/store";
import { readLocalItems, removeLocalItems } from "./local-store";
import { toMergeInput } from "./merge-input";
import { templateSourceRef } from "./source";
import type { VaultCreateInput, VaultItem, VaultResult } from "./types";
import { vaultStore } from "./vault-store";

/*
 * 보관함 동기화(VaultSync가 부른다).
 * 1) 로그인하면 이 브라우저 항목을 계정으로 옮긴다.
 * 2) 예전 프롬프트 북마크(진도 기록)를 보관함 항목으로 옮기고 북마크는 뺀다.
 * 모두 다시 해도 결과가 같다: 같은 출처는 건너뛰므로 다시 돌아도 같은 결과다.
 */

export interface SyncOutcome {
  /** 새로 넣은 개수 */
  moved: number;
  /** 한도에 닿아 일부를 못 넣었다 */
  limited: boolean;
  /** 넣지 못한 채 남은 개수(비회원 합치기에서만 의미) */
  left: number;
  /** 한도가 아닌 오류로 일부 또는 전부를 못 옮겼다 */
  failed: boolean;
}

const NOTHING: SyncOutcome = { moved: 0, limited: false, left: 0, failed: false };
const MERGE_LOCK = "promptfit:vault:merge";
const RESOLVE_CHUNK = 50;
const IMPORT_CHUNK = 200;

async function guard<T>(run: () => Promise<VaultResult<T>>, scope: string): Promise<VaultResult<T> | null> {
  try {
    return await run();
  } catch (error) {
    reportError(error, { scope });
    return null;
  }
}

let merging = false;

/** 같은 계정으로 연 탭이 여럿이어도 한 번에 하나만 합친다(Web Locks). 지원하지 않으면 이 탭 안의 표시만 쓴다. */
function withMergeLock<T>(run: () => Promise<T>): Promise<T> {
  const locks = typeof navigator === "undefined" ? undefined : navigator.locks;
  return locks && typeof locks.request === "function" ? (locks.request(MERGE_LOCK, run) as Promise<T>) : run();
}

interface Sendable {
  readonly item: VaultItem;
  readonly input: VaultCreateInput;
}

/** 오래된 것부터 보낸다(서버가 넣는 시각이 원래 순서를 따르도록). 보낼 수 없는 항목은 로컬에 남는다. */
function sendableOldestFirst(items: readonly VaultItem[]): Sendable[] {
  const sorted = [...items].sort((a, b) => (a.updatedAt === b.updatedAt ? 0 : a.updatedAt < b.updatedAt ? -1 : 1));
  return sorted.flatMap((item) => {
    const input = toMergeInput(item);
    return input ? [{ item, input }] : [];
  });
}

async function mergeOnce(): Promise<SyncOutcome> {
  const sendable = sendableOldestFirst(readLocalItems());
  if (sendable.length === 0) return NOTHING;
  const res = await guard(() => importVaultItemsAction(sendable.map((s) => s.input)), "vault.sync.merge");
  if (!res || !res.ok) return { ...NOTHING, failed: true };
  const { imported, limited, failed, processed } = res.data;
  // 서버는 앞에서부터 차례로 처리하다 멈추므로, 처리한 만큼만 지운다.
  const done = sendable.slice(0, Math.min(processed, sendable.length));
  if (done.length > 0) removeLocalItems(done.map((s) => s.item.id));
  await vaultStore.refresh();
  return { moved: imported, limited, failed, left: limited || failed ? readLocalItems().length : 0 };
}

/** 이 브라우저 항목을 계정으로 보낸다. 서버가 처리했다고 알려 준 것만 로컬에서 지운다. */
export async function mergeLocalIntoAccount(): Promise<SyncOutcome> {
  if (merging) return NOTHING;
  merging = true;
  try {
    return await withMergeLock(mergeOnce);
  } finally {
    merging = false;
    vaultStore.refreshPending();
  }
}

function chunk<T>(list: readonly T[], size: number): T[][] {
  const out: T[][] = [];
  for (let i = 0; i < list.length; i += size) out.push(list.slice(i, i + size));
  return out;
}

/** 회원: 서버가 템플릿을 찾아 계정 보관함에 넣는다. 끝나면 그 북마크를 뺀다(한도에 닿으면 남긴다). */
export async function migrateBookmarksToAccount(promptIds: readonly string[]): Promise<SyncOutcome> {
  let moved = 0;
  let failed = false;
  for (const ids of chunk(promptIds, IMPORT_CHUNK)) {
    const res = await guard(() => importTemplateBookmarksAction(ids), "vault.sync.bookmarks");
    if (!res || !res.ok) {
      failed = true;
      break;
    }
    moved += res.data.imported;
    if (res.data.limited) {
      await vaultStore.refresh();
      return { ...NOTHING, moved, limited: true };
    }
    if (res.data.failed) {
      // 처리한 것은 이미 들어갔고 같은 출처는 다시 건너뛰므로, 북마크를 남겨 두면 다음에 이어서 한다.
      failed = true;
      break;
    }
    progressStore.removeBookmarks("prompt", ids);
  }
  if (moved > 0) await vaultStore.refresh();
  return { ...NOTHING, moved, failed };
}

/** 비회원: 서버에서 공개 템플릿을 받아 이 브라우저 보관함에 넣는다. 이 브라우저에 있는 것의 북마크만 뺀다. */
export async function migrateBookmarksToLocal(promptIds: readonly string[]): Promise<SyncOutcome> {
  let moved = 0;
  for (const ids of chunk(promptIds, RESOLVE_CHUNK)) {
    const res = await guard(() => resolveTemplatesAction(ids), "vault.sync.resolve");
    if (!res || !res.ok) return { ...NOTHING, moved, failed: true };
    const out = vaultStore.addLocalMany(res.data);
    moved += out.added;
    // 서버가 못 찾은 id(지운 템플릿)는 더 옮길 게 없으니 북마크를 뺀다. 찾은 것은 실제로 저장된 것만 뺀다.
    const found = new Set(res.data.map((input) => input.sourceRef));
    const stored = new Set(res.data.filter((_, i) => out.present[i]).map((input) => input.sourceRef));
    const removable = ids.filter((id) => {
      const ref = templateSourceRef(id);
      return !found.has(ref) || stored.has(ref);
    });
    if (removable.length > 0) progressStore.removeBookmarks("prompt", removable);
    if (out.limited) return { ...NOTHING, moved, limited: true };
    if (out.failed) return { ...NOTHING, moved, failed: true };
  }
  return { ...NOTHING, moved };
}
