import { StatusBadge } from "@/components/admin/primitives";
import type { MemberDetail } from "@/lib/admin/members";
import { RoleForm } from "./RoleForm";
import { SanctionForm } from "./SanctionForm";
import { isBanned, isPermanent, memberName, roleLabel, sanctionLabel, shortDate, shortDateTime } from "./members-model";

/** 선택한 회원의 상세와 제재 이력. 이메일은 표시하지 않는다. */
export function MemberDetailPanel({ member, nowMs }: { member: MemberDetail; nowMs: number }) {
  const banned = isBanned(member.banUntil, nowMs);
  const history = member.sanctions;
  return (
    <aside aria-label="회원 상세" className="rounded-card border border-border-default bg-bg-card">
      <div className="flex items-center justify-between gap-2 border-b border-border-default px-5 py-4">
        <h2 className="text-h4 font-bold text-text-primary">회원 상세</h2>
        {banned ? <StatusBadge tone="danger">글쓰기 정지</StatusBadge> : null}
      </div>
      <div className="flex flex-col gap-5 p-5">
        <section>
          <h3 className="mb-1 text-caption font-bold text-text-secondary">기본 정보</h3>
          <p className="text-body-sm text-text-secondary">
            {memberName(member.nickname)} · {roleLabel(member.role)} · 가입 {shortDate(member.joinedAt)}
          </p>
          <p className="text-body-sm text-text-secondary">
            글 {member.postCount} · 댓글 {member.commentCount} · 제재 이력 {member.sanctions.filter((s) => s.kind === "warn" || s.kind === "write_ban").length}건
          </p>
          {member.viewerIsAdmin ? (
            <p className="break-all text-body-sm text-text-secondary">{member.email ?? "이메일 없음"}</p>
          ) : (
            <p className="text-body-sm text-text-tertiary">이메일은 관리자만 볼 수 있어요.</p>
          )}
          {banned ? (
            <p className="text-body-sm text-text-secondary">
              {isPermanent(member.banUntil) ? "영구 정지 중이에요." : `정지 해제 예정 ${shortDateTime(member.banUntil)}`}
            </p>
          ) : null}
        </section>
        <section>
          <h3 className="mb-2 text-caption font-bold text-text-secondary">제재 이력</h3>
          {history.length === 0 ? (
            <p className="text-body-sm text-text-tertiary">제재 이력이 없어요.</p>
          ) : (
            <ul className="flex flex-col gap-3">
              {history.map((s) => (
                <li key={`${s.kind}-${s.createdAt}`} className="flex flex-col gap-1">
                  <span>
                    <StatusBadge tone={s.kind === "unban" ? "success" : s.kind === "role_change" ? "accent" : "danger"}>{sanctionLabel(s.kind, s.until)}</StatusBadge>
                  </span>
                  <p className="text-caption text-text-tertiary">
                    {shortDate(s.createdAt)} · {s.reason}
                  </p>
                </li>
              ))}
            </ul>
          )}
        </section>
        {member.protectedTarget ? (
          <p className="rounded-control bg-bg-surface p-3 text-body-sm text-text-secondary">
            본인·관리자·운영진 계정은 제재할 수 없어요.
          </p>
        ) : (
          <SanctionForm userId={member.id} banned={banned} />
        )}
        {member.viewerIsAdmin && !member.isSelf ? <RoleForm key={`${member.id}-${member.role}`} userId={member.id} role={member.role} /> : null}
      </div>
    </aside>
  );
}
