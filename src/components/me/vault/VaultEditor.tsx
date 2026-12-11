"use client";

import { Trash2 } from "lucide-react";
import { useRouter } from "next/navigation";
import { useId, useState } from "react";
import { DeleteConfirmModal } from "@/components/board/detail/DeleteConfirmModal";
import { copyText } from "@/components/content/copy-text";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { CONTROL_BASE, controlBorder } from "@/components/ui/Field";
import { useToast } from "@/components/ui/Toast";
import { detectBlanks, emptyBlanks, fillBlanks } from "@/lib/vault/blanks";
import { vaultOpenTarget, type VaultTool } from "@/lib/vault/open-target";
import { VAULT_LIMITS, type VaultItem } from "@/lib/vault/types";
import { useVault } from "@/lib/vault/use-vault";
import { BlankPanel } from "./BlankPanel";
import { BodyField, type BodyView } from "./BodyField";
import { emptyBlankWarning, detailMeta } from "./format";
import { PreviewPanel } from "./PreviewPanel";
import { SaveStatusLine } from "./SaveStatusLine";
import { SourceCard } from "./SourceCard";
import { TitleField } from "./TitleField";
import { useNow } from "./use-now";
import { UNTITLED, useVaultEditor } from "./use-vault-editor";

const COPIED = "복사했어요";
const COPY_FAILED = "복사하지 못했어요. 직접 선택해서 복사해 주세요.";
const PASTE_HINT = "복사했어요. 열린 창에 붙여 넣으세요";
const DELETE_TITLE = "이 프롬프트를 지울까요?";
const DELETE_TEXT = "지우면 되돌릴 수 없어요. 원본 페이지에서 다시 저장할 수는 있지만 고친 내용과 메모는 사라져요.";

function MemoField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const id = useId();
  return (
    <div className="flex flex-col gap-1.5">
      <label htmlFor={id} className="text-label font-bold text-text-primary">
        메모<span className="ml-1.5 font-normal text-text-secondary">나만 보여요</span>
      </label>
      <textarea
        id={id}
        value={value}
        rows={3}
        maxLength={VAULT_LIMITS.memo}
        onChange={(e) => onChange(e.target.value)}
        className={`${CONTROL_BASE} ${controlBorder(false)} min-h-24 resize-y px-4 py-3`}
      />
      <p className="text-right text-label text-text-secondary">
        {value.length} / {VAULT_LIMITS.memo}
      </p>
    </div>
  );
}

export interface VaultEditorProps {
  /** 저장된 항목. 새 프롬프트는 null */
  item: VaultItem | null;
}

export function VaultEditor({ item }: VaultEditorProps) {
  const vault = useVault();
  const router = useRouter();
  const toast = useToast();
  const editor = useVaultEditor(item);
  const [view, setView] = useState<BodyView>("edited");
  const [confirming, setConfirming] = useState(false);
  const [deleting, setDeleting] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);
  const now = useNow();

  const { draft } = editor;
  const shown = editor.current ?? item;
  const original = shown?.originalBody ?? null;
  const labels = detectBlanks(draft.body);
  const missing = emptyBlanks(draft.body, draft.blankValues);
  const completed = fillBlanks(draft.body, draft.blankValues);
  const title = draft.title.trim() || UNTITLED;

  async function copyCompleted(): Promise<void> {
    toast.show((await copyText(completed)) ? COPIED : COPY_FAILED);
  }

  async function openIn(tool: VaultTool): Promise<void> {
    const target = vaultOpenTarget(tool, completed);
    if (target.copyFirst) {
      if (!(await copyText(completed))) {
        toast.show(COPY_FAILED);
        return;
      }
      toast.show(PASTE_HINT);
    }
    window.open(target.url, "_blank", "noopener,noreferrer");
  }

  async function confirmDelete(): Promise<void> {
    if (!editor.itemId) return;
    setDeleting(true);
    setDeleteError(null);
    // 진행 중인 저장이 끝난 뒤에 지워야 지운 항목을 다시 만들지 않는다.
    await editor.flush();
    editor.pause();
    const result = await vault.remove(editor.itemId);
    setDeleting(false);
    if (!result.ok) {
      editor.resume();
      setDeleteError(result.message);
      return;
    }
    toast.show("보관함에서 지웠어요");
    router.push("/me/prompts");
  }

  return (
    <div className="flex flex-col gap-5 md:gap-6">
      <Breadcrumb items={[{ label: "내 학습", href: "/me" }, { label: "내 프롬프트", href: "/me/prompts" }, { label: title }]} />
      <header className="flex items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <TitleField value={draft.title} onChange={(value) => editor.patch({ title: value })} placeholder={UNTITLED} startEditing={item === null} />
          <p className="mt-1 flex flex-wrap items-center gap-x-2 text-caption text-text-secondary">
            {shown ? <span>{detailMeta(shown, now)}</span> : null}
            <SaveStatusLine
              status={editor.status}
              mode={vault.mode}
              unsaved={editor.itemId === null}
              error={editor.error}
              blocker={editor.blocker}
              onRetry={() => void editor.retry()}
            />
          </p>
        </div>
        {editor.itemId ? (
          <button
            type="button"
            onClick={() => setConfirming(true)}
            className="inline-flex min-h-11 shrink-0 items-center gap-1.5 rounded-button border border-error px-4 text-body-sm font-bold text-error-strong hover:bg-error-weak"
          >
            <Trash2 aria-hidden="true" size={16} />
            삭제
          </button>
        ) : null}
      </header>

      <div className="flex flex-col gap-6 lg:grid lg:grid-cols-2 lg:items-start lg:gap-8">
        <div className="max-lg:contents lg:flex lg:flex-col lg:gap-6">
          <div className="max-lg:order-1">
            <BodyField
              value={draft.body}
              onChange={(value) => editor.patch({ body: value })}
              original={original}
              view={view}
              onViewChange={setView}
              onRevert={() => {
                if (original !== null) editor.patch({ body: original });
                setView("edited");
              }}
            />
          </div>
          <div className="max-lg:order-1">
            <BlankPanel labels={labels} values={draft.blankValues} onChange={editor.setBlank} />
          </div>
          <div className="max-lg:order-3">
            <MemoField value={draft.memo} onChange={(value) => editor.patch({ memo: value })} />
          </div>
        </div>
        <div className="max-lg:contents lg:flex lg:flex-col lg:gap-5">
          <div className="max-lg:order-2">
            <PreviewPanel body={draft.body} values={draft.blankValues} onCopy={() => void copyCompleted()} onOpen={(tool) => void openIn(tool)} />
          </div>
          {missing.length > 0 ? (
            <p role="status" className="max-lg:order-5 rounded-card bg-warning-weak p-4 text-caption text-warning-strong">
              {emptyBlankWarning(missing)}
            </p>
          ) : null}
          {shown ? (
            <div className="max-lg:order-4">
              <SourceCard item={shown} />
            </div>
          ) : null}
        </div>
      </div>

      <div className="sticky bottom-0 z-30 -mx-5 border-t border-border-default bg-bg-page px-5 pb-[calc(12px+env(safe-area-inset-bottom))] pt-3 md:hidden">
        <Button variant="primary" size="lg" disabled={completed.trim() === ""} onClick={() => void copyCompleted()} className="w-full">
          완성본 복사
        </Button>
      </div>

      <DeleteConfirmModal
        open={confirming}
        onClose={() => setConfirming(false)}
        onConfirm={() => void confirmDelete()}
        title={DELETE_TITLE}
        description={DELETE_TEXT}
        pending={deleting}
        error={deleteError}
      />
    </div>
  );
}
