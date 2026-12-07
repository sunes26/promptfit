import type { MDXComponents } from "mdx/types";
import { Callout } from "@/components/content/Callout";
import { Chat, ChatDemo } from "@/components/content/ChatDemo";
import { Fact } from "@/components/content/Fact";
import { Figure } from "@/components/content/Figure";
import { PromptBlock } from "@/components/content/PromptBlock";
import { Step, Steps } from "@/components/content/Steps";
import { Term } from "@/components/content/Term";
import { ToolChooser } from "@/components/content/ToolChooser";
import { ToolTab, ToolTabs } from "@/components/content/ToolTabs";
import { Concept, Example, Practice } from "@/components/learn/LessonSections";
import { Check, Today } from "@/components/learn/LessonSectionsV2";
import { More } from "@/components/learn/More";
import { SavePoint } from "@/components/learn/SavePoint";
import { SelfCheck } from "@/components/learn/SelfCheck";
import { Stuck, StuckLink } from "@/components/learn/Stuck";
import { Variant } from "@/components/learn/Variant";

/**
 * 원고 본문에서 쓸 수 있는 이름 붙은 부품(<Callout> 같은 JSX 태그) 등록부.
 * 새 부품은 import 한 줄과 아래 맵에 한 줄만 더한다(알파벳 순). 병렬 작업 때 충돌을 줄이려는 구조다.
 * 태그 이름 그대로가 키다. h2·p 같은 기본 요소의 스타일은 src/mdx-components.tsx에 있다.
 */
export const MDX_REGISTRY: MDXComponents = {
  Callout,
  Chat,
  ChatDemo,
  Check,
  Concept,
  Example,
  Fact,
  Figure,
  More,
  Practice,
  PromptBlock,
  SavePoint,
  SelfCheck,
  Step,
  Steps,
  Stuck,
  StuckLink,
  Term,
  Today,
  ToolChooser,
  ToolTab,
  ToolTabs,
  Variant,
};
