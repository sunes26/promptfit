import Image from "next/image";
import { Search } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { Card, type CardVariant } from "@/components/ui/Card";
import { Chip } from "@/components/ui/Chip";
import { CopyButton } from "@/components/content/CopyButton";
import { QuizOption, type QuizOptionState } from "@/components/learn/QuizOption";
import { IMAGES, type ImageKey } from "@/lib/images";
import { Demo, Section, TypeRow } from "./DevSection";

interface Swatch {
  readonly name: string;
  readonly hex: string;
  readonly cls: string;
}

// 4안 키트(29:5) 색. Tailwind가 클래스를 찾을 수 있도록 bg-<토큰> 이름을 통째로 적는다.
const KIT_COLORS: readonly Swatch[] = [
  { name: "Primary", hex: "#2F6BF2", cls: "bg-accent" },
  { name: "Accent", hex: "#0E9F8E", cls: "bg-teal" },
  { name: "Ink", hex: "#16203A", cls: "bg-bg-inverse" },
  { name: "Gray", hex: "#5B6478", cls: "bg-text-secondary" },
  { name: "Line", hex: "#E8ECF4", cls: "bg-border-default" },
  { name: "Surface", hex: "#F4F6FA", cls: "bg-bg-surface" },
  { name: "Mint", hex: "#EAF6F5", cls: "bg-bg-mint" },
  { name: "Lavender", hex: "#EEEAFD", cls: "bg-bg-lavender" },
  { name: "Warning", hex: "#FF6B3D", cls: "bg-warning" },
  { name: "Error", hex: "#E5484D", cls: "bg-error" },
];

const SUPPORT_COLORS: readonly Swatch[] = [
  { name: "accent-strong", hex: "#1F55D6", cls: "bg-accent-strong" },
  { name: "accent-weak", hex: "#EEF3FF", cls: "bg-accent-weak" },
  { name: "accent-badge", hex: "#E8F0FF", cls: "bg-accent-badge" },
  { name: "teal-strong", hex: "#0A7C6F", cls: "bg-teal-strong" },
  { name: "teal-weak", hex: "#E1F5F2", cls: "bg-teal-weak" },
  { name: "error-strong", hex: "#C9343A", cls: "bg-error-strong" },
  { name: "error-weak", hex: "#FDECEC", cls: "bg-error-weak" },
  { name: "border-strong", hex: "#D5DBE8", cls: "bg-border-strong" },
  { name: "bg-search", hex: "#F2F5FA", cls: "bg-bg-search" },
  { name: "text-tertiary", hex: "#6B7488", cls: "bg-text-tertiary" },
];

const TYPE_SCALE: readonly { label: string; cls: string; sample: string }[] = [
  { label: "Display / 60 Bold", cls: "text-display font-bold", sample: "Explore your prompt journey" },
  { label: "H1 / 40 Bold", cls: "text-h1 font-bold", sample: "처음 쓰는 AI, 코스 3편이 열렸어요" },
  { label: "H2 / 32 Bold", cls: "text-h2 font-bold", sample: "이런 상황에서 바로 쓰는 프롬프트" },
  { label: "H3 / 21 Bold", cls: "text-h3 font-bold", sample: "빈칸만 채우면 되는 프롬프트 4개" },
  { label: "Body / 16", cls: "text-body", sample: "복사해서 바로 쓰는 템플릿이에요. 빈칸에 내 상황을 적으면 완성돼요." },
  { label: "Caption / 13", cls: "text-caption text-text-secondary", sample: "템플릿 · 사무직 · 2분" },
  { label: "Label / 12", cls: "text-label text-text-secondary", sample: "레슨 3 · 5분" },
];

const QUIZ_STATES: readonly { state: QuizOptionState; label: string }[] = [
  { state: "default", label: "기본" },
  { state: "selected", label: "선택" },
  { state: "correct", label: "정답" },
  { state: "wrong", label: "오답" },
];

const CARD_VARIANTS: readonly { variant: CardVariant; title: string; note: string }[] = [
  { variant: "flat", title: "Radius 10 / 입력", note: "variant=flat · 그림자 없음" },
  { variant: "raised", title: "Radius 14 / 카드", note: "variant=raised(기본) · 그림자 0.05" },
  { variant: "image", title: "Radius 26 / 이미지 카드", note: "variant=image · 그림자 0.1" },
];

const ASSET_KEYS: readonly ImageKey[] = ["trophy", "questionBubble", "chatBubbles", "mascotRobot", "checklist", "guideCharacter"];

function SwatchGrid({ swatches }: { swatches: readonly Swatch[] }) {
  return (
    <ul className="grid grid-cols-2 gap-[14px] sm:grid-cols-5">
      {swatches.map((swatch) => (
        <li key={swatch.name} className="flex flex-col gap-2">
          <span className={`block h-[76px] rounded-card border border-border-default ${swatch.cls}`} />
          <span className="text-label font-bold text-text-primary">{swatch.name}</span>
          <span className="text-label text-text-secondary">{swatch.hex}</span>
        </li>
      ))}
    </ul>
  );
}

export function ColorSection() {
  return (
    <Section id="tokens-color" title="색">
      <Demo title="4안 키트">
        <SwatchGrid swatches={KIT_COLORS} />
      </Demo>
      <Demo title="보조 토큰 (상태 바탕·작은 글자용 진한 색)">
        <SwatchGrid swatches={SUPPORT_COLORS} />
      </Demo>
    </Section>
  );
}

export function TypeSection() {
  return (
    <Section id="tokens-type" title="타이포그래피 (Pretendard Variable)">
      <ul className="flex flex-col gap-[14px] overflow-x-auto">
        {TYPE_SCALE.map((row) => (
          <TypeRow key={row.label} label={row.label}>
            <span className={row.cls}>{row.sample}</span>
          </TypeRow>
        ))}
        <TypeRow label=".hl / mark">
          <span className="text-body">
            빈칸에는 <mark className="hl">[내 직무]</mark>를 넣어 주세요.
          </span>
        </TypeRow>
        <TypeRow label=".pen · .pen-underline">
          <span className="text-body">
            <span className="pen-underline">회의록 정리해 줘</span> <span className="pen">누가 볼 거예요?</span>
          </span>
        </TypeRow>
        <TypeRow label=".link">
          <a href="#tokens-type" className="link text-body">
            가이드 전체 보기
          </a>
        </TypeRow>
      </ul>
    </Section>
  );
}

export function ControlsSection() {
  return (
    <Section id="buttons" title="버튼 · 칩 · 배지">
      <Demo title="버튼 (primary · dark · secondary=Outline · disabled · ghost)">
        <div className="flex flex-wrap items-center gap-[14px]">
          <Button>Primary</Button>
          <Button variant="dark">Dark</Button>
          <Button variant="secondary">Outline</Button>
          <Button disabled>Disabled</Button>
          <Button variant="ghost">Ghost</Button>
          <Button size="lg">첫 레슨 시작하기</Button>
          <Button leadingIcon={<Search size={18} strokeWidth={2} aria-hidden="true" />} variant="secondary">
            검색
          </Button>
          <Button href="/courses" variant="dark">
            링크 버튼
          </Button>
          <CopyButton text="복사할 문장입니다." />
        </div>
      </Demo>
      <Demo title="칩 · 배지">
        <div className="flex flex-wrap items-center gap-[14px]">
          <Chip selected>칩 선택</Chip>
          <Chip selected={false}>칩 기본</Chip>
          <Badge variant="new">NEW</Badge>
          <Badge variant="free">무료</Badge>
          <Badge>새 글</Badge>
          <Badge variant="accent">추천</Badge>
          <Badge variant="success">완료</Badge>
          <Badge variant="danger">오답</Badge>
        </div>
      </Demo>
    </Section>
  );
}

export function QuizStatesDemo() {
  return (
    <div role="radiogroup" aria-label="퀴즈 선택지 상태" className="flex max-w-[300px] flex-col gap-2">
      {QUIZ_STATES.map(({ state, label }) => (
        <QuizOption key={state} label={label} state={state} />
      ))}
    </div>
  );
}

export function CardsSection() {
  return (
    <Demo title="카드 · 모서리 · 그림자">
      <div className="grid gap-5 md:grid-cols-3">
        {CARD_VARIANTS.map((card) => (
          <Card key={card.variant} variant={card.variant} className="min-h-[120px]">
            <h3 className="text-body-sm font-bold text-text-primary">{card.title}</h3>
            <p className="mt-1.5 text-label text-text-secondary">{card.note}</p>
          </Card>
        ))}
      </div>
    </Demo>
  );
}

export function AssetSection() {
  return (
    <Section id="assets" title="3D 일러스트 에셋">
      <ul className="flex flex-wrap gap-4">
        {ASSET_KEYS.map((key) => {
          const image = IMAGES[key];
          return (
            <li key={key} className="flex flex-col gap-2">
              <Image
                src={image.src}
                width={image.width}
                height={image.height}
                alt=""
                sizes="140px"
                className="size-[140px] rounded-panel bg-bg-surface object-cover"
              />
              <code className="text-label text-text-secondary">IMAGES.{key}</code>
            </li>
          );
        })}
      </ul>
      <Image
        src={IMAGES.iconStripA.src}
        width={IMAGES.iconStripA.width}
        height={IMAGES.iconStripA.height}
        alt=""
        sizes="(min-width: 768px) 520px, 100vw"
        className="h-auto w-full max-w-[520px] rounded-card"
      />
    </Section>
  );
}
