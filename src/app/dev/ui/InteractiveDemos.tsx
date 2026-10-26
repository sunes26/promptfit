"use client";

import { useState } from "react";
import { Button } from "@/components/ui/Button";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Checkbox } from "@/components/ui/Checkbox";
import { Chip } from "@/components/ui/Chip";
import { Drawer } from "@/components/ui/Drawer";
import { Modal } from "@/components/ui/Modal";
import { Pagination } from "@/components/ui/Pagination";
import { SearchField } from "@/components/ui/SearchField";
import { useToast } from "@/components/ui/Toast";
import { ViewToggle, type ViewMode } from "@/components/ui/ViewToggle";
import { LessonTabs, type LessonTab } from "@/components/learn/LessonTabs";
import { QuizOption, QuizOptionGroup } from "@/components/learn/QuizOption";

const FILTERS = ["전체", "ChatGPT", "Claude", "Gemini"] as const;

export function ChipDemo() {
  const [selected, setSelected] = useState<string>("전체");
  return (
    <div className="flex flex-wrap gap-2">
      {FILTERS.map((name) => (
        <Chip key={name} selected={selected === name} onClick={() => setSelected(name)}>
          {name}
        </Chip>
      ))}
    </div>
  );
}

export function CheckboxDemo() {
  const [agreed, setAgreed] = useState(true);
  return (
    <div className="flex flex-col gap-1">
      <Checkbox label="이용약관에 동의합니다" checked={agreed} onChange={(e) => setAgreed(e.target.checked)} />
      <Checkbox label="새 강의 소식을 이메일로 받기" defaultChecked={false} />
      <Checkbox label="탈퇴한 계정은 선택할 수 없어요" disabled />
    </div>
  );
}

export function SearchFieldDemo() {
  const [query, setQuery] = useState("");
  return <SearchField value={query} onChange={setQuery} />;
}

export function ViewToggleDemo() {
  const [mode, setMode] = useState<ViewMode>("card");
  return (
    <div className="flex items-center gap-4">
      <ViewToggle value={mode} onChange={setMode} />
      <p className="text-body-sm text-text-secondary">
        지금은 {mode === "card" ? "카드" : "목록"} 보기예요.
      </p>
    </div>
  );
}

export function PaginationDemo() {
  const [page, setPage] = useState(5);
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-3">
        <Button variant="secondary" disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>
          이전 페이지로
        </Button>
        <Button variant="secondary" disabled={page >= 12} onClick={() => setPage((p) => p + 1)}>
          다음 페이지로
        </Button>
        <span className="text-body-sm text-text-secondary">{page} / 12</span>
      </div>
      <Pagination page={page} totalPages={12} hrefFor={(p) => `#page-${p}`} ariaLabel="프롬프트 목록 페이지" />
      <Pagination page={1} totalPages={5} hrefFor={(p) => `#page-${p}`} ariaLabel="가이드 목록 페이지" />
    </div>
  );
}

type OverlayKind = "modal" | "drawer" | "sheet" | null;

export function OverlayDemo() {
  const [open, setOpen] = useState<OverlayKind>(null);
  const toast = useToast();
  const close = () => setOpen(null);
  return (
    <>
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" onClick={() => setOpen("modal")}>
          모달 열기
        </Button>
        <Button variant="secondary" onClick={() => setOpen("drawer")}>
          서랍 열기
        </Button>
        <Button variant="secondary" onClick={() => setOpen("sheet")}>
          바텀시트 열기
        </Button>
        <Button variant="secondary" onClick={() => toast.show("프롬프트를 복사했어요")}>
          토스트 띄우기
        </Button>
      </div>
      <Modal open={open === "modal"} onClose={close} eyebrow="3강 · 확인 퀴즈" title="퀴즈를 마치고 나갈까요?">
        <p className="text-body text-text-secondary">지금 나가면 이번 풀이는 저장되지 않아요.</p>
        <div className="mt-6 flex justify-end gap-2">
          <Button variant="ghost" onClick={close}>
            계속 풀기
          </Button>
          <Button onClick={close}>나가기</Button>
        </div>
      </Modal>
      <Drawer open={open === "drawer"} onClose={close} title="필터">
        <div className="flex flex-col gap-2">
          <Checkbox label="초급" defaultChecked />
          <Checkbox label="중급" />
          <Checkbox label="고급" />
        </div>
      </Drawer>
      <BottomSheet open={open === "sheet"} onClose={close} title="이 글의 목차" meta="40% 읽음">
        <ol className="flex flex-col text-body-sm text-text-secondary">
          <li className="min-h-11 py-2">프롬프트가 무엇인가요</li>
          <li className="min-h-11 py-2">역할과 맥락 알려 주기</li>
          <li className="min-h-11 py-2">결과 다듬는 순서</li>
        </ol>
      </BottomSheet>
    </>
  );
}

const TABS: readonly LessonTab[] = [
  { id: "read", label: "읽기", detail: "5분", done: true },
  { id: "try", label: "따라 해보기", detail: "실습 2개" },
  { id: "quiz", label: "퀴즈", detail: "3문항" },
];

export function LessonTabsDemo() {
  const [active, setActive] = useState("try");
  return (
    <LessonTabs
      tabs={TABS}
      activeId={active}
      onChange={setActive}
      idPrefix="demo"
      panels={{
        read: <p className="text-body">역할, 상황, 원하는 결과 순서로 적으면 답이 훨씬 또렷해져요.</p>,
        try: <p className="text-body">아래 문장의 빈칸을 채워 ChatGPT에 붙여 넣어 보세요.</p>,
        quiz: <p className="text-body">세 문제를 풀고 이해한 정도를 확인해요.</p>,
      }}
    />
  );
}

const CHOICES = ["역할을 먼저 알려 준다", "한 번에 모든 걸 묻는다", "대답을 보고 질문을 바꾼다"] as const;

export function QuizDemo() {
  const [picked, setPicked] = useState<number | null>(0);
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <QuizOptionGroup label="좋은 프롬프트를 쓰는 방법 고르기">
        {CHOICES.map((choice, index) => (
          <QuizOption
            key={choice}
            label={choice}
            state={picked === index ? "selected" : "default"}
            onSelect={() => setPicked(index)}
          />
        ))}
      </QuizOptionGroup>
      <div role="group" aria-label="채점 결과 보기" className="flex flex-col gap-3">
        <QuizOption label="역할을 먼저 알려 준다" state="correct" checked={false} disabled />
        <QuizOption label="한 번에 모든 걸 묻는다" state="wrong" checked disabled />
        <QuizOption label="대답을 보고 질문을 바꾼다" state="default" disabled />
      </div>
    </div>
  );
}

