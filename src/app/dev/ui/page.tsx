import type { Metadata } from "next";
import { notFound } from "next/navigation";
import type { ReactNode } from "react";
import { Search } from "lucide-react";
import { Container } from "@/components/layout/Container";
import { Logo } from "@/components/layout/Logo";
import { NavLinksView } from "@/components/layout/NavLinks";
import { UserMenu } from "@/components/layout/UserMenu";
import { AdSlot } from "@/components/ui/AdSlot";
import { Badge } from "@/components/ui/Badge";
import { Breadcrumb } from "@/components/ui/Breadcrumb";
import { Button } from "@/components/ui/Button";
import { Card } from "@/components/ui/Card";
import { EmptyState } from "@/components/ui/EmptyState";
import { Input } from "@/components/ui/Input";
import { ProgressBar } from "@/components/ui/ProgressBar";
import { Select } from "@/components/ui/Select";
import { LevelTag, ToolTag } from "@/components/ui/Tag";
import { Textarea } from "@/components/ui/Textarea";
import { Callout } from "@/components/content/Callout";
import { CopyButton } from "@/components/content/CopyButton";
import { Figure } from "@/components/content/Figure";
import { PromptBlock } from "@/components/content/PromptBlock";
import { CourseRequestForm } from "@/components/learn/CourseRequestForm";
import { RoadmapStep } from "@/components/learn/RoadmapStep";
import { TocList } from "@/components/guide/TocList";
import {
  CheckboxDemo,
  ChipDemo,
  LessonTabsDemo,
  OverlayDemo,
  PaginationDemo,
  QuizDemo,
  SearchFieldDemo,
  ViewToggleDemo,
} from "./InteractiveDemos";

export const metadata: Metadata = {
  title: "컴포넌트 미리보기",
  robots: { index: false, follow: false },
};

interface Swatch {
  name: string;
  cls: string;
}

// Tailwind가 클래스를 찾을 수 있도록 bg-<토큰> 이름을 통째로 적는다.
const COLOR_GROUPS: readonly { title: string; swatches: readonly Swatch[] }[] = [
  {
    title: "배경",
    swatches: [
      { name: "bg-page", cls: "bg-bg-page" },
      { name: "bg-surface", cls: "bg-bg-surface" },
      { name: "bg-surface-2", cls: "bg-bg-surface-2" },
      { name: "bg-inverse", cls: "bg-bg-inverse" },
      { name: "bg-card", cls: "bg-bg-card" },
    ],
  },
  {
    title: "선·글자",
    swatches: [
      { name: "border-default", cls: "bg-border-default" },
      { name: "border-strong", cls: "bg-border-strong" },
      { name: "text-primary", cls: "bg-text-primary" },
      { name: "text-secondary", cls: "bg-text-secondary" },
      { name: "text-tertiary", cls: "bg-text-tertiary" },
      { name: "text-inverse", cls: "bg-text-inverse" },
    ],
  },
  {
    title: "펜 3색",
    swatches: [
      { name: "accent", cls: "bg-accent" },
      { name: "accent-strong", cls: "bg-accent-strong" },
      { name: "accent-weak", cls: "bg-accent-weak" },
      { name: "accent-border", cls: "bg-accent-border" },
      { name: "pen-red", cls: "bg-pen-red" },
      { name: "pen-red-weak", cls: "bg-pen-red-weak" },
      { name: "highlight", cls: "bg-highlight" },
      { name: "highlight-weak", cls: "bg-highlight-weak" },
      { name: "success", cls: "bg-success" },
    ],
  },
  {
    title: "도구",
    swatches: [
      { name: "tool-chatgpt", cls: "bg-tool-chatgpt" },
      { name: "tool-claude", cls: "bg-tool-claude" },
      { name: "tool-gemini", cls: "bg-tool-gemini" },
      { name: "tool-etc", cls: "bg-tool-etc" },
    ],
  },
];

const TYPE_SCALE: readonly { name: string; cls: string; size: string }[] = [
  { name: "display", cls: "text-display font-bold", size: "56 / 68" },
  { name: "h1", cls: "text-h1 font-bold", size: "44 / 56" },
  { name: "h2", cls: "text-h2 font-bold", size: "32 / 42" },
  { name: "h3", cls: "text-h3 font-semibold", size: "24 / 34" },
  { name: "h4", cls: "text-h4 font-semibold", size: "20 / 30" },
  { name: "body-lg", cls: "text-body-lg", size: "19 / 32" },
  { name: "body", cls: "text-body", size: "17 / 28" },
  { name: "body-sm", cls: "text-body-sm", size: "16 / 26" },
  { name: "caption", cls: "text-caption", size: "14 / 22" },
  { name: "label", cls: "text-label", size: "13 / 18" },
];

const NAV_ITEMS = [
  { href: "/courses", label: "학습 코스" },
  { href: "/guides", label: "AI 도구 가이드" },
  { href: "/prompts", label: "프롬프트" },
] as const;

const TOC_ITEMS = [
  { id: "why", text: "프롬프트가 왜 중요한가요", level: 2 },
  { id: "role", text: "역할 정해 주기", level: 3 },
  { id: "context", text: "상황 알려 주기", level: 3 },
  { id: "result", text: "원하는 결과 말하기", level: 2 },
] as const;

const PROMPT_TEXT =
  "너는 [직무] 경력 10년차 면접관이야.\n내가 지원한 [회사]의 면접 질문 5개를 만들고, 각 질문마다 좋은 답변의 기준을 한 줄로 알려 줘.";

const FIGURE_SRC =
  "data:image/svg+xml;utf8,%3Csvg xmlns='http://www.w3.org/2000/svg' width='640' height='200'%3E%3Crect width='640' height='200' fill='%23f4f5f7'/%3E%3C/svg%3E";

function Section({ id, title, children }: { id: string; title: string; children: ReactNode }) {
  return (
    <section aria-labelledby={id} className="border-t border-border-default py-12">
      <h2 id={id} className="mb-8 text-h2 font-bold text-text-primary">
        {title}
      </h2>
      <div className="flex flex-col gap-10">{children}</div>
    </section>
  );
}

function Demo({ title, children }: { title: string; children: ReactNode }) {
  return (
    <div className="flex flex-col gap-3">
      <h3 className="text-body font-semibold text-text-primary">{title}</h3>
      {children}
    </div>
  );
}

function TypeRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <li className="flex flex-col gap-1 md:flex-row md:items-baseline md:gap-6">
      <span className="w-36 shrink-0 text-caption text-text-tertiary">{label}</span>
      {children}
    </li>
  );
}

function ColorSection() {
  return (
    <Section id="tokens-color" title="색">
      {COLOR_GROUPS.map((group) => (
        <Demo key={group.title} title={group.title}>
          <ul className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-5">
            {group.swatches.map((swatch) => (
              <li key={swatch.name} className="flex flex-col gap-2">
                <span className={`block h-14 rounded-card border border-border-default ${swatch.cls}`} />
                <span className="text-caption text-text-secondary">{swatch.name}</span>
              </li>
            ))}
          </ul>
        </Demo>
      ))}
    </Section>
  );
}

function TypeSection() {
  return (
    <Section id="tokens-type" title="글자 크기">
      <ul className="flex flex-col gap-4">
        {TYPE_SCALE.map((row) => (
          <TypeRow key={row.name} label={`${row.name} · ${row.size}`}>
            <span className={row.cls}>프롬프트는 질문을 잘 쓰는 기술이에요</span>
          </TypeRow>
        ))}
        <TypeRow label=".pen · 26 / 28">
          <span className="pen">여기가 핵심!</span>
        </TypeRow>
        <TypeRow label=".hl">
          <span className="text-body">
            빈칸에는 <mark className="hl">[내 직무]</mark>를 넣어 주세요.
          </span>
        </TypeRow>
      </ul>
    </Section>
  );
}

function InputSection() {
  return (
    <Section id="inputs" title="입력">
      <div className="grid gap-6 md:grid-cols-2">
        <Input label="이메일" type="email" placeholder="name@example.com" hint="로그인과 소식 안내에만 써요." required />
        <Input label="닉네임" defaultValue="프롬프터" error="2자 이상 12자 이하로 적어 주세요." />
        <Input label="검색어" variant="search" placeholder="가이드, 프롬프트 검색" />
        <Input label="탈퇴한 계정" disabled defaultValue="사용할 수 없어요" />
        <Select label="난이도" defaultValue="beginner" hint="언제든 바꿀 수 있어요.">
          <option value="beginner">초급</option>
          <option value="intermediate">중급</option>
          <option value="advanced">고급</option>
        </Select>
        <Select label="사용하는 도구" error="도구를 하나 골라 주세요." defaultValue="">
          <option value="" disabled>
            선택해 주세요
          </option>
          <option value="chatgpt">ChatGPT</option>
          <option value="claude">Claude</option>
        </Select>
      </div>
      <Textarea label="문의 내용" placeholder="막힌 부분을 적어 주세요." hint="길게 쓰면 칸이 늘어나요." />
      <Demo title="검색창">
        <SearchFieldDemo />
      </Demo>
      <Demo title="체크박스">
        <CheckboxDemo />
      </Demo>
      <Demo title="보기 전환">
        <ViewToggleDemo />
      </Demo>
      <Demo title="페이지 이동">
        <PaginationDemo />
      </Demo>
    </Section>
  );
}

function LearnSection() {
  return (
    <Section id="learn" title="학습">
      <Demo title="로드맵">
        <ol className="max-w-prose">
          <RoadmapStep order={1} title="프롬프트 첫걸음" goal="질문을 구체적으로 쓰는 법" meta="12분 · 퀴즈 3문항" status="done" />
          <RoadmapStep
            order={2}
            title="역할 부여하기"
            goal="AI에게 맡을 일을 정해 주기"
            meta="15분 · 실습 2개"
            status="current"
            action={<Button>이어서 보기</Button>}
          />
          <RoadmapStep order={3} title="결과 다듬기" goal="답을 단계별로 고치기" meta="14분" status="todo" />
          <RoadmapStep order={4} title="나만의 템플릿" goal="자주 쓰는 질문 저장하기" meta="10분" status="locked" isLast />
        </ol>
      </Demo>
      <Demo title="강의 탭">
        <LessonTabsDemo />
      </Demo>
      <Demo title="퀴즈 보기 (고르는 중 · 채점 뒤)">
        <QuizDemo />
      </Demo>
      <Demo title="강의 요청">
        <CourseRequestForm />
      </Demo>
    </Section>
  );
}

export default function DevUiPage() {
  if (process.env.NODE_ENV === "production" && process.env.NEXT_PUBLIC_SHOW_DEV_UI !== "1") {
    notFound();
  }

  return (
    <Container as="main" className="pb-24 pt-12">
      <header className="mb-10">
        <h1 className="text-h1 font-bold text-text-primary">컴포넌트 미리보기</h1>
        <p className="mt-2 max-w-prose text-body text-text-secondary">
          프롬핏 화면을 이루는 부품을 종류별로 모아 둔 페이지예요. 개발할 때만 열립니다.
        </p>
      </header>

      <ColorSection />
      <TypeSection />

      <Section id="buttons" title="버튼">
        <Demo title="종류 · 크기">
          <div className="flex flex-wrap items-center gap-3">
            <Button>강의 보기</Button>
            <Button variant="secondary">가이드 찾기</Button>
            <Button variant="ghost">나중에 하기</Button>
            <Button size="lg">무료로 시작하기</Button>
            <Button size="lg" variant="secondary">
              코스 둘러보기
            </Button>
          </div>
        </Demo>
        <Demo title="아이콘 · 비활성 · 링크 · 복사">
          <div className="flex flex-wrap items-center gap-3">
            <Button leadingIcon={<Search size={18} strokeWidth={1.75} aria-hidden="true" />}>검색</Button>
            <Button variant="secondary" disabled>
              저장 중
            </Button>
            <Button href="/courses" variant="secondary">
              학습 코스로 이동
            </Button>
            <CopyButton text="복사할 문장입니다." />
          </div>
        </Demo>
      </Section>

      <Section id="tags" title="태그·칩">
        <Demo title="도구 태그 · 레벨 태그">
          <div className="flex flex-wrap gap-2">
            <ToolTag tool="chatgpt" />
            <ToolTag tool="claude" />
            <ToolTag tool="gemini" />
            <ToolTag tool="etc" />
            <LevelTag level="beginner" />
            <LevelTag level="intermediate" />
            <LevelTag level="advanced" />
          </div>
        </Demo>
        <Demo title="배지">
          <div className="flex flex-wrap gap-2">
            <Badge>새 글</Badge>
            <Badge variant="accent">추천</Badge>
            <Badge variant="success">완료</Badge>
            <Badge variant="danger">오답</Badge>
          </div>
        </Demo>
        <Demo title="필터 칩 (선택 전환)">
          <ChipDemo />
        </Demo>
      </Section>

      <InputSection />

      <Section id="overlays" title="오버레이">
        <Demo title="모달 · 서랍 · 바텀시트 · 토스트">
          <OverlayDemo />
        </Demo>
      </Section>

      <Section id="surfaces" title="카드·상태">
        <div className="grid gap-4 md:grid-cols-2">
          <Card>
            <h3 className="text-h4 font-semibold">처음 시작하는 프롬프트</h3>
            <p className="mt-2 text-body-sm text-text-secondary">질문 한 줄을 세 줄로 바꾸는 법부터 익혀요.</p>
          </Card>
          <Card href="/courses">
            <h3 className="text-h4 font-semibold">링크 카드</h3>
            <p className="mt-2 text-body-sm text-text-secondary">카드 전체를 눌러 학습 코스로 이동해요.</p>
          </Card>
        </div>
        <Demo title="진행 막대">
          <div className="flex max-w-prose flex-col gap-3">
            <ProgressBar value={0} label="코스 진행률 0%" />
            <ProgressBar value={40} label="코스 진행률 40%" />
            <ProgressBar value={100} label="코스 진행률 100%" />
          </div>
        </Demo>
        <Demo title="빈 화면">
          <EmptyState
            icon={Search}
            title="찾는 가이드가 없어요"
            text="검색어를 줄이거나 다른 도구 이름으로 다시 찾아 보세요."
            action={<Button variant="secondary">전체 가이드 보기</Button>}
          />
        </Demo>
        <Demo title="광고 자리 (기능 스위치가 켜져 있을 때만 보여요)">
          <AdSlot size="leaderboard" />
        </Demo>
      </Section>

      <Section id="navigation" title="탐색">
        <Demo title="경로">
          <Breadcrumb
            items={[
              { label: "홈", href: "/" },
              { label: "AI 도구 가이드", href: "/guides" },
              { label: "ChatGPT 시작하기" },
            ]}
          />
        </Demo>
        <Demo title="로고 · 주 메뉴 · 사용자 메뉴">
          <div className="flex flex-wrap items-center gap-6 rounded-card border border-border-default px-4">
            <Logo />
            <NavLinksView items={NAV_ITEMS} pathname="/guides" />
            <UserMenu nickname="프롬프터님" />
          </div>
        </Demo>
        <Demo title="세로 메뉴 (모바일)">
          <div className="max-w-xs rounded-card border border-border-default">
            <NavLinksView items={NAV_ITEMS} pathname="/courses" orientation="vertical" />
          </div>
        </Demo>
      </Section>

      <Section id="content" title="콘텐츠">
        <Demo title="프롬프트 블록">
          <PromptBlock tool="chatgpt" text={PROMPT_TEXT} />
          <PromptBlock tool="claude">
            <p>
              다음 글을 <mark className="hl">세 문장</mark>으로 요약해 줘.
            </p>
          </PromptBlock>
        </Demo>
        <Demo title="알림 상자">
          <Callout>답이 마음에 들지 않으면 처음부터 다시 쓰지 말고 고칠 부분만 말해 보세요.</Callout>
          <Callout type="warning">회사 기밀이나 개인정보는 입력하지 마세요.</Callout>
        </Demo>
        <Demo title="그림">
          <Figure
            src={FIGURE_SRC}
            alt="빈 입력창에 질문을 쓰는 화면"
            width={640}
            height={200}
            number={1}
            caption="질문은 역할, 상황, 원하는 결과 순서로 적어요."
          />
        </Demo>
      </Section>

      <LearnSection />

      <Section id="guide" title="가이드">
        <Demo title="목차">
          <div className="max-w-xs">
            <TocList items={TOC_ITEMS} activeId="role" percent={40} />
          </div>
        </Demo>
      </Section>
    </Container>
  );
}
